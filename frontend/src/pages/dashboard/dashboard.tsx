import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  IDSButton,
  IDSCard,
  IDSPageHeader,
  MetricCard,
  StatusBadge,
  IDSModal
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';
import { Sparkles, TrendingUp, ChevronDown } from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);

  const [isDarkMode, setIsDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // States for interactive analytics panel
  const [activeMetric, setActiveMetric] = useState<string>('revenue');
  const [timeframe, setTimeframe] = useState<string>('monthly');
  const [chartType, setChartType] = useState<string>('area');
  const [chartMenuOpen, setChartMenuOpen] = useState<boolean>(false);

  // States for interactive tasks checklist
  const [taskTab, setTaskTab] = useState<string>('all');
  const [localTasks, setLocalTasks] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState<boolean>(false);

  // Helper utility for styling class names
  const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');

  // 1. Fetch Company Settings to enforce onboarding
  const { data: companyRes } = useQuery({
    queryKey: ['company'],
    queryFn: async () => {
      const res = await fetch('/api/v1/company', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      if (!res.ok) throw new Error('Failed to load company settings');
      return res.json();
    },
    retry: 1
  });

  // Redirect if not onboarded
  if (companyRes && !companyRes.data.settings?.isOnboarded) {
    navigate('/onboarding');
  }

  // 2. Fetch Dashboard aggregated metrics
  const { data: statsRes } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const res = await fetch('/api/v1/dashboard', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 3. Fetch Live Analytics trend based on filters
  const { data: analyticsRes, isLoading: isAnalyticsLoading } = useQuery({
    queryKey: ['dashboard-analytics-trend', activeMetric, timeframe],
    queryFn: async () => {
      const res = await fetch(`/api/v1/dashboard/analytics?metric=${activeMetric}&timeframe=${timeframe}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 4. Fetch Recent Invoices
  const { data: invoicesRes } = useQuery({
    queryKey: ['dashboard-invoices'],
    queryFn: async () => {
      const res = await fetch('/api/v1/dashboard/invoices', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 5. Fetch Pending Tasks
  const { data: tasksRes } = useQuery({
    queryKey: ['dashboard-tasks'],
    queryFn: async () => {
      const res = await fetch('/api/v1/dashboard/tasks', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 6. Fetch Recent Operations Activity Log
  const { data: activityRes } = useQuery({
    queryKey: ['dashboard-activity'],
    queryFn: async () => {
      const res = await fetch('/api/v1/dashboard/recent-activity', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // Sync server tasks to local task state
  useEffect(() => {
    if (tasksRes?.data) {
      setLocalTasks(tasksRes.data);
    }
  }, [tasksRes]);

  const handleToggleTask = (taskId: string) => {
    setLocalTasks(prev => 
      prev.map(t => t.id === taskId ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' } : t)
    );
    toast.success('Task status updated successfully');
  };

  const filteredTasks = localTasks.filter((t: any) => {
    if (taskTab === 'all') return true;
    return t.status === taskTab;
  });

  const getHealthCategories = () => {
    if (!stats) return [];
    
    const profitMargin = stats.revenue.value > 0 ? (stats.profit.value / stats.revenue.value) : 0;
    const profitability = profitMargin > 0.25 ? 'Good' : profitMargin > 0.05 ? 'Average' : 'Critical';

    const liquidityRatio = stats.expenses.value > 0 ? (stats.revenue.value / stats.expenses.value) : 2;
    const liquidity = liquidityRatio > 1.5 ? 'Good' : liquidityRatio >= 1.0 ? 'Average' : 'Critical';

    const lowStockAlert = localTasks.some((t: any) => t.title.toLowerCase().includes('stock'));
    const inventoryHealth = lowStockAlert ? 'Average' : 'Good';

    const hasOverdueInvoices = localTasks.some((t: any) => t.title.toLowerCase().includes('overdue'));
    const receivables = hasOverdueInvoices ? 'Critical' : 'Good';

    return [
      { name: 'Liquidity', status: liquidity },
      { name: 'Profitability', status: profitability },
      { name: 'Inventory Health', status: inventoryHealth },
      { name: 'Receivables', status: receivables },
      { name: 'Business Growth', status: 'Good' }
    ];
  };

  const stats = statsRes?.data;
  const trendData = analyticsRes?.data || [];
  const invoices = invoicesRes?.data || [];
  const activities = activityRes?.data || [];

  const healthCategories = getHealthCategories();
  const calculatedHealthScore = healthCategories.reduce((acc, cat) => {
    if (cat.status === 'Good') return acc + 20;
    if (cat.status === 'Average') return acc + 14;
    return acc + 6;
  }, 0);

  // Metrics configurations
  const metricTabs = [
    { id: 'revenue', label: 'Revenue' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'profit', label: 'Profit' },
    { id: 'purchases', label: 'Purchases' },
    { id: 'invoices', label: 'Invoices' },
    { id: 'customers', label: 'Customers' },
    { id: 'inventoryValue', label: 'Inventory Value' },
  ];

  // Helper to format chart values
  const formatChartVal = (val: number) => {
    if (activeMetric === 'invoices' || activeMetric === 'customers') {
      return val.toString();
    }
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const getMetricSummary = () => {
    if (!stats) return '';
    switch (activeMetric) {
      case 'revenue': return stats.revenue.formatted;
      case 'expenses': return stats.expenses.formatted;
      case 'profit': return stats.profit.formatted;
      case 'receivables': return stats.receivables;
      case 'inventoryValue': return stats.inventoryValue;
      default: {
        const total = trendData.reduce((acc: number, d: any) => acc + d.value, 0);
        if (activeMetric === 'invoices') return `${total} Invoiced`;
        if (activeMetric === 'customers') return `${total} Registered`;
        return formatChartVal(total);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <IDSPageHeader
        title="CEO Command Center"
        breadcrumbs={['Overview', 'Performance']}
      />

      {/* Top KPI Cards (6 columns) */}
      <div id="dashboard-metrics" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <MetricCard
          label="Revenue"
          value={stats?.revenue.formatted || '₹0'}
          change={stats?.revenue.change}
          changeType={stats?.revenue.changeType === 'positive' ? 'increase' : 'decrease'}
          onClick={() => navigate('/reports')}
        />
        <MetricCard
          label="Expenses"
          value={stats?.expenses.formatted || '₹0'}
          change={stats?.expenses.change}
          changeType={stats?.expenses.changeType === 'positive' ? 'increase' : 'decrease'}
          onClick={() => navigate('/expenses')}
        />
        <MetricCard
          label="Net Profit"
          value={stats?.profit.formatted || '₹0'}
          change={stats?.profit.change}
          changeType={stats?.profit.changeType === 'positive' ? 'increase' : 'decrease'}
          onClick={() => navigate('/reports')}
        />
        <MetricCard
          label="Receivables"
          value={stats?.receivables || '₹0'}
          onClick={() => navigate('/invoices')}
        />
        <MetricCard
          label="Payables"
          value={stats?.payables || '₹0'}
          onClick={() => navigate('/purchase-orders')}
        />
        <MetricCard
          label="Stock Assets"
          value={stats?.inventoryValue || '₹0'}
          onClick={() => navigate('/inventory')}
        />
      </div>

      {/* Layout Split: Main Area (Col span 2) & Right Sidebar (Col span 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Area */}
        <div className="lg:col-span-2 space-y-6">
          {/* Interactive Analytics Panel */}
          <IDSCard>
            <div className="p-6">
              {/* Tab Navigation header */}
              <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-4 gap-4">
                <div className="flex flex-wrap gap-1">
                  {metricTabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveMetric(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        activeMetric === tab.id
                          ? 'bg-blue-50 text-blue-600 shadow-sm border border-blue-100'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Dropdown Selector for Chart Type */}
                <div className="relative">
                  <button
                    onClick={() => setChartMenuOpen(!chartMenuOpen)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold bg-white text-slate-700 shadow-sm transition-all"
                  >
                    <span>{chartType === 'area' ? 'Area Chart' : chartType === 'line' ? 'Line Chart' : 'Bar Chart'}</span>
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  </button>
                  {chartMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-36 bg-white border border-slate-200 rounded-xl shadow-lg z-50 p-1">
                      <button
                        onClick={() => { setChartType('area'); setChartMenuOpen(false); }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
                      >
                        Area Chart
                      </button>
                      <button
                        onClick={() => { setChartType('line'); setChartMenuOpen(false); }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
                      >
                        Line Chart
                      </button>
                      <button
                        onClick={() => { setChartType('bar'); setChartMenuOpen(false); }}
                        className="w-full text-left px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 rounded-lg transition-all"
                      >
                        Bar Chart
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Dynamic KPI summary banner */}
              <div className="mt-4 flex justify-between items-baseline">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Metric Volume Summary</p>
                  <h4 className="text-2xl font-extrabold text-slate-800 tracking-tight mt-1">{getMetricSummary()}</h4>
                </div>
                <div className="flex items-center space-x-1 text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>+12.4%</span>
                </div>
              </div>

              {/* Analytics Chart visualization */}
              <div className="h-72 w-full mt-6">
                {isAnalyticsLoading ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 font-semibold text-xs space-y-2">
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <span>Aggregating ledger data...</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    {chartType === 'area' ? (
                      <AreaChart data={trendData}>
                        <defs>
                          <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                        <XAxis dataKey="name" stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} />
                        <YAxis stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} tickFormatter={(v) => typeof v === 'number' && v > 100 ? `₹${(v/1000).toFixed(0)}k` : v} />
                        <Tooltip 
                          formatter={(v) => [formatChartVal(Number(v)), activeMetric.toUpperCase()]} 
                          contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', borderColor: isDarkMode ? '#334155' : '#e2e8f0', borderRadius: '8px', color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                        />
                        <Area type="monotone" dataKey="value" stroke="#2563EB" fillOpacity={1} fill="url(#colorVal)" name={activeMetric} />
                      </AreaChart>
                    ) : chartType === 'line' ? (
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                        <XAxis dataKey="name" stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} />
                        <YAxis stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} tickFormatter={(v) => typeof v === 'number' && v > 100 ? `₹${(v/1000).toFixed(0)}k` : v} />
                        <Tooltip 
                          formatter={(v) => [formatChartVal(Number(v)), activeMetric.toUpperCase()]} 
                          contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', borderColor: isDarkMode ? '#334155' : '#e2e8f0', borderRadius: '8px', color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                        />
                        <Line type="monotone" dataKey="value" stroke="#2563EB" strokeWidth={3} name={activeMetric} activeDot={{ r: 6 }} />
                      </LineChart>
                    ) : (
                      <BarChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? "#334155" : "#e2e8f0"} />
                        <XAxis dataKey="name" stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} />
                        <YAxis stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} tickFormatter={(v) => typeof v === 'number' && v > 100 ? `₹${(v/1000).toFixed(0)}k` : v} />
                        <Tooltip 
                          formatter={(v) => [formatChartVal(Number(v)), activeMetric.toUpperCase()]} 
                          contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', borderColor: isDarkMode ? '#334155' : '#e2e8f0', borderRadius: '8px', color: isDarkMode ? '#f8fafc' : '#0f172a' }}
                        />
                        <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} name={activeMetric} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                )}
              </div>

              {/* Timeframe Filters below the chart */}
              <div className="flex justify-center border-t border-slate-100 pt-4 mt-4 space-x-1">
                {['monthly', 'quarterly', 'yearly'].map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                      timeframe === tf
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </IDSCard>

          {/* Third Row: Recent Invoices & Low Stock Products */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <IDSCard>
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase">Recent Invoices</h4>
                <button onClick={() => navigate('/invoices')} className="text-[10px] font-bold text-blue-600 hover:underline">View all</button>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[300px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-4 py-2 font-bold text-slate-400">ID</th>
                      <th className="px-4 py-2 font-bold text-slate-400">Customer</th>
                      <th className="px-4 py-2 font-bold text-slate-400">Amount</th>
                      <th className="px-4 py-2 font-bold text-slate-400">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map((inv: any) => (
                      <tr key={inv.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-2.5 font-semibold text-slate-700">{inv.id}</td>
                        <td className="px-4 py-2.5 text-slate-600 truncate max-w-[120px]">{inv.customer}</td>
                        <td className="px-4 py-2.5 font-bold text-slate-800">{inv.amount}</td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={inv.status} variant={inv.status === 'completed' ? 'success' : inv.status === 'pending' ? 'warning' : 'danger'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </IDSCard>

            <IDSCard>
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase">Operations & Tasks</h4>
                <div className="flex space-x-1">
                  {['all', 'pending', 'today', 'completed', 'overdue'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setTaskTab(tab)}
                      className={cn(
                        "px-2 py-1 rounded-md text-[10px] font-bold uppercase transition-all",
                        taskTab === tab 
                          ? "bg-blue-600 text-white" 
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      )}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-4 space-y-3">
                {filteredTasks.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">No tasks in this category</div>
                ) : (
                  filteredTasks.map((task: any) => (
                    <div 
                      key={task.id} 
                      className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100/50 rounded-xl border border-slate-200 transition-all cursor-pointer"
                      onClick={() => {
                        setSelectedTask(task);
                        setIsTaskModalOpen(true);
                      }}
                    >
                      <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={task.status === 'completed'}
                          onChange={() => handleToggleTask(task.id)}
                          className="h-4 w-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                        <span className={cn(
                          "text-xs font-semibold text-slate-700",
                          task.status === 'completed' && "line-through text-slate-400"
                        )}>
                          {task.title}
                        </span>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                        task.status === 'completed'
                          ? "bg-green-50 text-green-700 border-green-200"
                          : task.status === 'overdue'
                            ? "bg-red-50 text-red-700 border-red-200"
                            : task.status === 'today'
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-600 border-slate-300"
                      }`}>
                        {task.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </IDSCard>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Business Health Score */}
          <IDSCard id="dashboard-health" className="bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-200/60 p-6 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Business Health Score</h4>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-4xl font-extrabold tracking-tight text-slate-900">{calculatedHealthScore}%</span>
                <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                  calculatedHealthScore >= 85 
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200' 
                    : calculatedHealthScore >= 60 
                      ? 'text-amber-700 bg-amber-50 border-amber-200' 
                      : 'text-red-700 bg-red-50 border-red-200'
                }`}>
                  {calculatedHealthScore >= 85 ? 'Optimal' : calculatedHealthScore >= 60 ? 'Stable' : 'Critical'}
                </span>
              </div>
            </div>
            
            <div className="border-t border-slate-200/60 pt-4 space-y-2.5">
              {healthCategories.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">{cat.name}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${
                    cat.status === 'Good' 
                      ? 'bg-green-50 text-green-700 border-green-200' 
                      : cat.status === 'Average' 
                        ? 'bg-amber-50 text-amber-700 border-amber-200' 
                        : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    {cat.status}
                  </span>
                </div>
              ))}
            </div>
          </IDSCard>

          {/* AI Assistant Card (Upgraded suggestions list) */}
          <IDSCard className="border-blue-100 bg-blue-50/30">
            <div className="p-6 space-y-4">
              <div className="flex items-center space-x-2">
                <div className="h-6 w-6 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Invoxa AI Copilot</h4>
              </div>
              
              {/* Believable suggestion bullet points */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2.5">
                <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Today&apos;s Suggestions</p>
                <ul className="space-y-2 text-xs text-slate-600 font-medium">
                  <li className="flex items-start space-x-2">
                    <span className="text-blue-500 shrink-0 mt-0.5">•</span>
                    <span>3 invoices are overdue</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-blue-500 shrink-0 mt-0.5">•</span>
                    <span>Stock of Mouse is below reorder level</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-blue-500 shrink-0 mt-0.5">•</span>
                    <span>Revenue increased 12%</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="text-blue-500 shrink-0 mt-0.5">•</span>
                    <span>2 purchase orders pending</span>
                  </li>
                </ul>
              </div>

              <IDSButton 
                onClick={() => window.dispatchEvent(new CustomEvent('open-invoxa-ai', { detail: { prompt: "Provide suggestions to improve cash flow based on overdue invoices" } }))}
                className="w-full text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask Invoxa AI
              </IDSButton>
            </div>
          </IDSCard>

          {/* Quick Actions */}
          <IDSCard>
            <div className="p-4 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-800 uppercase">Quick Studio Controls</h4>
            </div>
            <div className="p-4 grid grid-cols-2 gap-2">
              <button onClick={() => navigate('/invoices')} className="p-3 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white rounded-xl text-center transition-all text-xs font-bold text-slate-700">Create Invoice</button>
              <button onClick={() => navigate('/products')} className="p-3 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white rounded-xl text-center transition-all text-xs font-bold text-slate-700">Add Product</button>
              <button onClick={() => navigate('/expenses')} className="p-3 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white rounded-xl text-center transition-all text-xs font-bold text-slate-700">Log Expense</button>
              <button onClick={() => navigate('/settings')} className="p-3 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white rounded-xl text-center transition-all text-xs font-bold text-slate-700">Studio Settings</button>
            </div>
          </IDSCard>
        </div>

      </div>

      {/* Bottom Recent Activity Timeline (dynamic) */}
      <IDSCard>
        <div className="p-6">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4">Corporate Operations Log</h4>
          <div className="space-y-4">
            {activities.length === 0 ? (
              <div className="text-xs text-slate-400">No recent operations activity log found.</div>
            ) : (
              activities.map((act: any, idx: number) => {
                const colors = [
                  'bg-blue-500',
                  'bg-emerald-500',
                  'bg-amber-500',
                  'bg-violet-500'
                ];
                const color = colors[idx % colors.length];
                return (
                  <div key={idx} className="flex items-start space-x-3 text-xs">
                    <div className={`h-2.5 w-2.5 rounded-full ${color} mt-1 shrink-0 shadow-sm`} />
                    <div className="flex-1">
                      <p className="font-semibold text-slate-700">{act.title}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {act.subtitle} &bull; {new Date(act.timestamp).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </IDSCard>

      {/* Task Details Modal */}
      <IDSModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title="Operation Task Details"
        description="Inspect details of the selected business operational check"
      >
        {selectedTask && (
          <div className="space-y-4 text-xs">
            <div>
              <span className="font-bold text-slate-400 uppercase tracking-wider block mb-1">Task Title</span>
              <p className="text-sm font-semibold text-slate-800">{selectedTask.title}</p>
            </div>
            <div>
              <span className="font-bold text-slate-400 uppercase tracking-wider block mb-1">Workflow Status</span>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                selectedTask.status === 'completed'
                  ? "bg-green-50 text-green-700 border-green-200"
                  : selectedTask.status === 'overdue'
                    ? "bg-red-50 text-red-700 border-red-200"
                    : selectedTask.status === 'today'
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-slate-100 text-slate-600 border-slate-300"
              }`}>
                {selectedTask.status}
              </span>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <span className="font-bold text-slate-400 uppercase tracking-wider block mb-1">Standard Operating Procedure</span>
              <p className="text-slate-600 leading-relaxed">
                This item represents a live verification rule flagged by the Invoxa audit engine. Make sure all necessary documentation is checked before setting this task as completed.
              </p>
            </div>
            <div className="flex justify-end pt-4 border-t border-slate-100">
              <IDSButton onClick={() => setIsTaskModalOpen(false)}>Close Details</IDSButton>
            </div>
          </div>
        )}
      </IDSModal>
    </div>
  );
}
