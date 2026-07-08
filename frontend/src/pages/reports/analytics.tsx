import { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  RefreshCw, Download, Maximize2 
} from 'lucide-react';
import { 
  IDSButton, IDSPageHeader, IDSSelect, MetricCard 
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

export default function Analytics() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [dateRange, setDateRange] = useState('monthly'); // monthly, quarterly, yearly
  const [selectedMetric, setSelectedMetric] = useState<string>('revenue');
  const [chartType, setChartType] = useState<'line' | 'bar' | 'area' | 'pie'>('area');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const chartContainerRef = useRef<HTMLDivElement>(null);

  // Fetch live stats
  const { data: statsRes } = useQuery({
    queryKey: ['analytics-stats'],
    queryFn: async () => {
      const res = await fetch('/api/v1/dashboard', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // Fetch live trend data based on filters
  const { data: trendRes, isLoading: isTrendLoading, refetch } = useQuery({
    queryKey: ['analytics-trend', selectedMetric, dateRange],
    queryFn: async () => {
      const res = await fetch(`/api/v1/dashboard/analytics?metric=${selectedMetric}&timeframe=${dateRange}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const trendData = trendRes?.data || [];
  const stats = statsRes?.data;

  // Process data for charts
  const getChartData = () => {
    return trendData.map((d: any) => ({
      name: d.name,
      value: d.value,
    }));
  };

  const currentChartData = getChartData();

  // Helper to format values
  const formatVal = (val: number) => {
    if (selectedMetric === 'invoices' || selectedMetric === 'customers') {
      return val.toLocaleString();
    }
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const handleExportCSV = () => {
    if (!trendData.length) {
      toast.error('No data available to export');
      return;
    }
    let csv = "Period,Value\n";
    trendData.forEach((d: any) => {
      csv += `"${d.name}",${d.value}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `Invoxa_Analytics_${selectedMetric}_${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('CSV exported successfully');
  };

  const handleExportJSON = () => {
    if (!trendData.length) {
      toast.error('No data available to export');
      return;
    }
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(trendData, null, 2)
    )}`;
    const link = document.createElement("a");
    link.href = jsonString;
    link.setAttribute("download", `Invoxa_Analytics_${selectedMetric}_${dateRange}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('JSON exported successfully');
  };

  const handlePrintPDF = () => {
    window.print();
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      chartContainerRef.current?.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const colors = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <IDSPageHeader 
        title="Interactive Business Intelligence" 
        breadcrumbs={['Studio', 'Analytics']}
        actions={
          <div className="flex space-x-2">
            <IDSButton variant="outline" onClick={() => refetch()} className="text-xs py-1.5 px-3">
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" style={{ animationDuration: isTrendLoading ? '2s' : '0s' }} />
              Refresh
            </IDSButton>
            <IDSButton variant="outline" onClick={handleExportCSV} className="text-xs py-1.5 px-3">
              <Download className="h-4 w-4 mr-2" />
              CSV
            </IDSButton>
            <IDSButton variant="outline" onClick={handleExportJSON} className="text-xs py-1.5 px-3">
              <Download className="h-4 w-4 mr-2" />
              JSON
            </IDSButton>
            <IDSButton variant="primary" onClick={handlePrintPDF} className="text-xs py-1.5 px-3">
              <Download className="h-4 w-4 mr-2" />
              Print PDF
            </IDSButton>
          </div>
        }
      />

      {/* Filter ribbon */}
      <div className="flex flex-wrap gap-4 items-center bg-white border border-slate-200 p-4 rounded-2xl shadow-sm justify-between">
        <div className="flex flex-wrap gap-4 items-center">
          <IDSSelect
            label="Reporting Period"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            options={[
              { label: 'Monthly (Last 6 Months)', value: 'monthly' },
              { label: 'Quarterly (Current Year)', value: 'quarterly' },
              { label: 'Yearly (Historical)', value: 'yearly' }
            ]}
          />

          <IDSSelect
            label="Analyzed Metric"
            value={selectedMetric}
            onChange={(e) => setSelectedMetric(e.target.value)}
            options={[
              { label: 'Revenue', value: 'revenue' },
              { label: 'Expenses', value: 'expenses' },
              { label: 'Invoices Count', value: 'invoices' },
              { label: 'Purchases (Vendor PO)', value: 'purchases' },
              { label: 'Inventory Stock Assets', value: 'inventoryValue' },
              { label: 'New Registered Customers', value: 'customers' },
              { label: 'Net Profit Margin', value: 'profit' }
            ]}
          />

          <IDSSelect
            label="Visualization Style"
            value={chartType}
            onChange={(e) => setChartType(e.target.value as any)}
            options={[
              { label: 'Smooth Area Chart', value: 'area' },
              { label: 'Line Graph', value: 'line' },
              { label: 'Bar Columns', value: 'bar' },
              { label: 'Pie Chart', value: 'pie' }
            ]}
          />
        </div>

        <button 
          onClick={toggleFullscreen}
          className="p-2 text-slate-500 hover:bg-slate-50 rounded-xl border border-slate-200 transition-all"
          title="Fullscreen Mode"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Outward Revenue"
          value={stats?.revenue.formatted || '₹0'}
          change={stats?.revenue.change}
          changeType={stats?.revenue.changeType === 'positive' ? 'increase' : 'decrease'}
        />
        <MetricCard
          label="Net Profit"
          value={stats?.profit.formatted || '₹0'}
          change={stats?.profit.change}
          changeType={stats?.profit.changeType === 'positive' ? 'increase' : 'decrease'}
        />
        <MetricCard
          label="Operational Expenses"
          value={stats?.expenses.formatted || '₹0'}
          change={stats?.expenses.change}
          changeType={stats?.expenses.changeType === 'positive' ? 'increase' : 'decrease'}
        />
        <MetricCard
          label="Cash Flow Margin"
          value={stats?.cashFlow.formatted || '₹0'}
          change={stats?.cashFlow.change}
          changeType={stats?.cashFlow.changeType === 'positive' ? 'increase' : 'decrease'}
        />
      </div>

      {/* Main Interactive Chart Card */}
      <div ref={chartContainerRef} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              {selectedMetric.replace(/([A-Z])/g, ' $1').trim()} Analysis
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Visualizing ledger logs for the selected timeframe.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-xs font-semibold border border-blue-200">
            Live Database
          </span>
        </div>

        <div className="h-96 w-full">
          {isTrendLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 font-semibold text-xs space-y-2">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span>Querying database...</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={currentChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValAnalytics" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => typeof v === 'number' && v > 100 ? `₹${(v/1000).toFixed(0)}k` : v} />
                  <Tooltip formatter={(v) => [formatVal(Number(v)), selectedMetric.toUpperCase()]} />
                  <Area type="monotone" dataKey="value" stroke="#2563EB" fillOpacity={1} fill="url(#colorValAnalytics)" name={selectedMetric} />
                </AreaChart>
              ) : chartType === 'line' ? (
                <LineChart data={currentChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => typeof v === 'number' && v > 100 ? `₹${(v/1000).toFixed(0)}k` : v} />
                  <Tooltip formatter={(v) => [formatVal(Number(v)), selectedMetric.toUpperCase()]} />
                  <Line type="monotone" dataKey="value" stroke="#2563EB" strokeWidth={3} name={selectedMetric} activeDot={{ r: 8 }} />
                </LineChart>
              ) : chartType === 'bar' ? (
                <BarChart data={currentChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => typeof v === 'number' && v > 100 ? `₹${(v/1000).toFixed(0)}k` : v} />
                  <Tooltip formatter={(v) => [formatVal(Number(v)), selectedMetric.toUpperCase()]} />
                  <Bar dataKey="value" fill="#2563EB" radius={[4, 4, 0, 0]} name={selectedMetric} />
                </BarChart>
              ) : (
                <PieChart>
                  <Pie data={currentChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={(e) => `${e.name}: ${formatVal(e.value)}`}>
                    {currentChartData.map((_entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [formatVal(Number(v)), selectedMetric.toUpperCase()]} />
                  <Legend />
                </PieChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
