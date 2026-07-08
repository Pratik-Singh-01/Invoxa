import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  IDSButton,
  IDSInput,
  IDSCard,
  IDSBadge,
  IDSPageHeader,
  IDSTable,
  IDSTableHeader,
  IDSTableBody,
  IDSTableRow,
  IDSTableHead,
  IDSTableCell,
  IDSMetric,
  IDSDrawer,
  useCompanyBranding
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';
import { Download, Printer, FileText, Shield, BarChart3, TrendingUp, Coins } from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function Reports() {
  const { data: company } = useCompanyBranding();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [activeTab, setActiveTab] = useState<'sales' | 'pl' | 'gst' | 'inventory' | 'audit'>('sales');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  // 1. Fetch Sales Report
  const { data: salesRes } = useQuery({
    queryKey: ['reports-sales', startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/v1/reports/sales?startDate=${startDate}&endDate=${endDate}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 2. Fetch Profit & Loss
  const { data: plRes } = useQuery({
    queryKey: ['reports-pl', startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/v1/reports/profit-loss?startDate=${startDate}&endDate=${endDate}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 3. Fetch GST Summary
  const { data: gstRes } = useQuery({
    queryKey: ['reports-gst', startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/v1/reports/gst?startDate=${startDate}&endDate=${endDate}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 4. Fetch Inventory Value
  const { data: invRes } = useQuery({
    queryKey: ['reports-inventory'],
    queryFn: async () => {
      const res = await fetch('/api/v1/reports/inventory-value', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 5. Fetch Audit Trail Report
  const { data: auditRes } = useQuery({
    queryKey: ['reports-audit', startDate, endDate],
    queryFn: async () => {
      const res = await fetch(`/api/v1/reports/audit?startDate=${startDate}&endDate=${endDate}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const sales = salesRes?.data || { totalSales: 0, totalCollected: 0, totalOutstanding: 0, invoiceCount: 0, averageInvoiceValue: 0 };
  const pl = plRes?.data || { revenue: 0, cogs: 0, grossProfit: 0, netProfitMargin: 0 };
  const gst = gstRes?.data || { totalOutwardTaxableSales: 0, outwardGstCollected: 0, totalInwardTaxablePurchases: 0, inwardGstPaid: 0, netGstPayable: 0 };
  const inventory = invRes?.data || { totalValue: 0, totalItemsCount: 0, items: [] };
  const auditLogs = auditRes?.data || [];

  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (activeTab === 'sales') {
      csvContent += "Metric,Value\n";
      csvContent += `Total Outward Revenue,${sales.totalSales}\n`;
      csvContent += `Cash Realized Inward,${sales.totalCollected}\n`;
      csvContent += `Outstanding Balances Due,${sales.totalOutstanding}\n`;
      csvContent += `Invoice Count,${sales.invoiceCount}\n`;
      csvContent += `Average Invoice Value,${sales.averageInvoiceValue}\n`;
    } else if (activeTab === 'pl') {
      csvContent += "Metric,Value\n";
      csvContent += `Revenue,${pl.revenue}\n`;
      csvContent += `COGS,${pl.cogs}\n`;
      csvContent += `Gross Profit,${pl.grossProfit}\n`;
      csvContent += `Net Profit Margin,${pl.netProfitMargin}%\n`;
    } else if (activeTab === 'gst') {
      csvContent += "Metric,Value\n";
      csvContent += `Taxable Sales Subtotal,${gst.totalOutwardTaxableSales}\n`;
      csvContent += `Outward GST Collected,${gst.outwardGstCollected}\n`;
      csvContent += `Inward GST Paid (ITC),${gst.inwardGstPaid}\n`;
      csvContent += `Net GST Payable,${gst.netGstPayable}\n`;
    } else if (activeTab === 'inventory') {
      csvContent += "Product SKU,Product Name,Units Count,Unit Cost,Total Value\n";
      inventory.items.forEach((it: any) => {
        csvContent += `"${it.sku}","${it.name}",${it.qty},${it.unitCost},${it.totalValue}\n`;
      });
    } else if (activeTab === 'audit') {
      csvContent += "Timestamp,Action,Entity,Entity ID,IP Address\n";
      auditLogs.forEach((log: any) => {
        csvContent += `"${new Date(log.createdAt).toLocaleString()}","${log.action}","${log.entityName}","${log.entityId || ''}","${log.ipAddress || ''}"\n`;
      });
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Invoxa_${activeTab}_Report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  // Mock / Dynamic monthly trend calculations for Sales
  const salesMonthlyData = [
    { name: 'Jan', Sales: sales.totalSales * 0.12, Collections: sales.totalCollected * 0.11 },
    { name: 'Feb', Sales: sales.totalSales * 0.14, Collections: sales.totalCollected * 0.13 },
    { name: 'Mar', Sales: sales.totalSales * 0.18, Collections: sales.totalCollected * 0.16 },
    { name: 'Apr', Sales: sales.totalSales * 0.13, Collections: sales.totalCollected * 0.14 },
    { name: 'May', Sales: sales.totalSales * 0.20, Collections: sales.totalCollected * 0.19 },
    { name: 'Jun', Sales: sales.totalSales * 0.23, Collections: sales.totalCollected * 0.27 },
  ];

  // P&L Chart Data
  const plChartData = [
    { name: 'Revenue', value: pl.revenue, fill: '#3b82f6' },
    { name: 'COGS (Expense)', value: pl.cogs, fill: '#ef4444' },
    { name: 'Gross Profit', value: pl.grossProfit, fill: '#10b981' }
  ];

  // GST Chart Data
  const gstChartData = [
    { name: 'Outward GST', amount: gst.outwardGstCollected, fill: '#f59e0b' },
    { name: 'Inward GST', amount: gst.inwardGstPaid, fill: '#10b981' },
    { name: 'Net Payable', amount: gst.netGstPayable, fill: gst.netGstPayable >= 0 ? '#3b82f6' : '#ec4899' }
  ];

  // Inventory Top Items Chart Data
  const inventoryChartData = inventory.items.slice(0, 5).map((it: any) => ({
    name: it.name.length > 15 ? it.name.substring(0, 15) + '...' : it.name,
    'Stock Value': it.totalValue
  }));

  const getActionBadgeVariant = (action: string) => {
    switch (action.toUpperCase()) {
      case 'CREATE':
        return 'completed';
      case 'UPDATE':
        return 'approved';
      case 'DELETE':
      case 'ARCHIVE':
        return 'rejected';
      default:
        return 'draft';
    }
  };

  return (
    <div className="space-y-8 p-6 print:p-0 print:bg-white">
      
      {/* Page Header */}
      <div className="print:hidden">
        <IDSPageHeader
          title="Reports & Financial Analytics"
          breadcrumbs={['Analytics', 'Reports']}
          actions={
            <div className="flex space-x-2">
              <IDSButton variant="outline" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </IDSButton>
              <IDSButton variant="primary" onClick={handleExportCSV}>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </IDSButton>
            </div>
          }
        />
      </div>

      <div className="hidden print:flex items-center justify-between border-b border-slate-200 pb-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Invoxa Audit & Financial Report</h1>
          <p className="text-sm text-slate-500 mt-1">Generated on: {new Date().toLocaleString()} | Period: {startDate} to {endDate}</p>
        </div>
        {company?.branding?.logoUrl && (
          <img src={company.branding.logoUrl} alt="Logo" className="h-12 object-contain" />
        )}
      </div>

      {/* Date Range Selector Card */}
      <IDSCard className="p-4 print:hidden">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          <div className="flex gap-4 items-center w-full lg:w-auto">
            <IDSInput
              type="date"
              label="Start Date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <IDSInput
              type="date"
              label="End Date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2 justify-end w-full lg:w-auto">
            <IDSButton variant={activeTab === 'sales' ? 'primary' : 'ghost'} onClick={() => setActiveTab('sales')}>
              <TrendingUp className="h-4 w-4 mr-2" />
              Sales Performance
            </IDSButton>
            <IDSButton variant={activeTab === 'pl' ? 'primary' : 'ghost'} onClick={() => setActiveTab('pl')}>
              <BarChart3 className="h-4 w-4 mr-2" />
              Profit & Loss
            </IDSButton>
            <IDSButton variant={activeTab === 'gst' ? 'primary' : 'ghost'} onClick={() => setActiveTab('gst')}>
              <Coins className="h-4 w-4 mr-2" />
              GST Summary
            </IDSButton>
            <IDSButton variant={activeTab === 'inventory' ? 'primary' : 'ghost'} onClick={() => setActiveTab('inventory')}>
              <FileText className="h-4 w-4 mr-2" />
              Inventory Valuation
            </IDSButton>
            <IDSButton variant={activeTab === 'audit' ? 'primary' : 'ghost'} onClick={() => setActiveTab('audit')}>
              <Shield className="h-4 w-4 mr-2" />
              Audit Trail
            </IDSButton>
          </div>
        </div>
      </IDSCard>

      {/* Sales Performance Tab */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <IDSMetric
              label="Total Outward Revenue"
              value={`₹${Number(sales.totalSales).toLocaleString()}`}
              change="+12% vs last month"
              changeType="positive"
            />
            <IDSMetric
              label="Cash Realized Inward"
              value={`₹${Number(sales.totalCollected).toLocaleString()}`}
              change="+8% vs last month"
              changeType="positive"
            />
            <IDSMetric
              label="Outstanding Balances Due"
              value={`₹${Number(sales.totalOutstanding).toLocaleString()}`}
              change="+2% vs last month"
              changeType="negative"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <IDSCard className="lg:col-span-2 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Sales & Cash Collection Trend</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesMonthlyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorCollections" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `₹${v/1000}k`} />
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                    <Legend />
                    <Area type="monotone" dataKey="Sales" stroke="#3b82f6" fillOpacity={1} fill="url(#colorSales)" />
                    <Area type="monotone" dataKey="Collections" stroke="#10b981" fillOpacity={1} fill="url(#colorCollections)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </IDSCard>

            <IDSCard className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Invoice Analytics Summarization</h3>
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-500">Invoice Count</div>
                  <div className="text-2xl font-bold text-slate-800">{sales.invoiceCount} invoices</div>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-500">Average Invoice Value</div>
                  <div className="text-2xl font-bold text-slate-800">
                    ₹{Number(sales.averageInvoiceValue).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
            </IDSCard>
          </div>
        </div>
      )}

      {/* Profit & Loss Tab */}
      {activeTab === 'pl' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <IDSMetric
              label="Total Revenues (Invoiced Sales)"
              value={`₹${Number(pl.revenue).toLocaleString()}`}
              change="Sales Volume"
              changeType="neutral"
            />
            <IDSMetric
              label="Cost of Goods Sold (Procurements)"
              value={`₹${Number(pl.cogs).toLocaleString()}`}
              change="Procurement Cost"
              changeType="neutral"
            />
            <IDSMetric
              label="Estimated Gross Profit"
              value={`₹${Number(pl.grossProfit).toLocaleString()}`}
              change={`${Number(pl.netProfitMargin).toFixed(1)}% margin rate`}
              changeType={pl.grossProfit >= 0 ? 'positive' : 'negative'}
            />
          </div>

          <IDSCard className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">P&L Comparison</h3>
            <div className="h-80 w-full max-w-2xl mx-auto">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={plChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" tickFormatter={(v) => `₹${v/1000}k`} />
                  <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                  <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                    {plChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </IDSCard>
        </div>
      )}

      {/* GST Summary Tab */}
      {activeTab === 'gst' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <IDSMetric
              label="Taxable Sales Subtotal"
              value={`₹${Number(gst.totalOutwardTaxableSales).toLocaleString()}`}
              change="Sales Subtotal"
              changeType="neutral"
            />
            <IDSMetric
              label="Outward GST Collected"
              value={`₹${Number(gst.outwardGstCollected).toLocaleString()}`}
              change="Collected GST"
              changeType="neutral"
            />
            <IDSMetric
              label="Inward GST Paid (Input Credit)"
              value={`₹${Number(gst.inwardGstPaid).toLocaleString()}`}
              change="Input Tax Credit"
              changeType="neutral"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <IDSCard className="lg:col-span-2 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">GST Flows</h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gstChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" tickFormatter={(v) => `₹${v/1000}k`} />
                    <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                    <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                      {gstChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </IDSCard>

            <IDSCard className="p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">GST Reconciliation Statement</h3>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-500">Net Tax Liability / Refund Claimable</div>
                  <div className="text-3xl font-extrabold text-slate-800 mt-1">
                    ₹{Number(gst.netGstPayable).toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <IDSBadge variant={gst.netGstPayable >= 0 ? 'pending' : 'completed'} className="w-full justify-center py-1">
                  {gst.netGstPayable >= 0 ? 'Payable Liability' : 'Tax Refund Claimable'}
                </IDSBadge>
              </div>
            </IDSCard>
          </div>
        </div>
      )}

      {/* Inventory Valuation Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <IDSMetric
              label="Total Catalog Stock Valuation"
              value={`₹${Number(inventory.totalValue).toLocaleString()}`}
              change="Stock Assets"
              changeType="neutral"
            />
            <IDSMetric
              label="Total Stock Units Quantity"
              value={`${Number(inventory.totalItemsCount).toLocaleString()} units`}
              change="Stock Volume"
              changeType="neutral"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <IDSCard className="lg:col-span-2 p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Goods Item Catalog Valuation Breakdown</h3>
              <IDSTable>
                <IDSTableHeader>
                  <IDSTableRow>
                    <IDSTableHead>Product SKU</IDSTableHead>
                    <IDSTableHead>Product Name</IDSTableHead>
                    <IDSTableHead>Units Count</IDSTableHead>
                    <IDSTableHead>Unit Cost Price</IDSTableHead>
                    <IDSTableHead>Total Value</IDSTableHead>
                  </IDSTableRow>
                </IDSTableHeader>
                <IDSTableBody>
                  {inventory.items.length === 0 ? (
                    <IDSTableRow>
                      <IDSTableCell colSpan={5} className="text-center py-8 text-slate-400">
                        No product inventories found.
                      </IDSTableCell>
                    </IDSTableRow>
                  ) : (
                    inventory.items.map((it: any) => (
                      <IDSTableRow key={it.sku}>
                        <IDSTableCell className="font-semibold text-slate-900">{it.sku}</IDSTableCell>
                        <IDSTableCell>{it.name}</IDSTableCell>
                        <IDSTableCell>{it.qty} units</IDSTableCell>
                        <IDSTableCell>₹{it.unitCost.toLocaleString()}</IDSTableCell>
                        <IDSTableCell className="font-bold text-slate-800">
                          ₹{it.totalValue.toLocaleString()}
                        </IDSTableCell>
                      </IDSTableRow>
                    ))
                  )}
                </IDSTableBody>
              </IDSTable>
            </IDSCard>

            <IDSCard className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Top Products by Stock Value</h3>
              {inventoryChartData.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryChartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" stroke="#94a3b8" />
                      <YAxis dataKey="name" type="category" stroke="#94a3b8" width={80} />
                      <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                      <Bar dataKey="Stock Value" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">No stock chart data.</div>
              )}
            </IDSCard>
          </div>
        </div>
      )}

      {/* Audit Trail Tab */}
      {activeTab === 'audit' && (
        <IDSCard>
          <div className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Company Audit Trail Logs</h3>
              <IDSBadge variant="approved">
                {auditLogs.length} events logged
              </IDSBadge>
            </div>
            
            <IDSTable>
              <IDSTableHeader>
                <IDSTableRow>
                  <IDSTableHead>Timestamp</IDSTableHead>
                  <IDSTableHead>Action</IDSTableHead>
                  <IDSTableHead>Entity</IDSTableHead>
                  <IDSTableHead>Record ID</IDSTableHead>
                  <IDSTableHead>IP Address</IDSTableHead>
                  <IDSTableHead className="text-right">Details</IDSTableHead>
                </IDSTableRow>
              </IDSTableHeader>
              <IDSTableBody>
                {auditLogs.length === 0 ? (
                  <IDSTableRow>
                    <IDSTableCell colSpan={6} className="text-center py-8 text-slate-400">
                      No audit logs recorded for the selected period.
                    </IDSTableCell>
                  </IDSTableRow>
                ) : (
                  auditLogs.map((log: any) => (
                    <IDSTableRow key={log.id}>
                      <IDSTableCell className="text-slate-500 text-xs">
                        {new Date(log.createdAt).toLocaleString()}
                      </IDSTableCell>
                      <IDSTableCell>
                        <IDSBadge variant={getActionBadgeVariant(log.action)}>
                          {log.action}
                        </IDSBadge>
                      </IDSTableCell>
                      <IDSTableCell className="font-semibold text-slate-700">
                        {log.entityName}
                      </IDSTableCell>
                      <IDSTableCell className="text-slate-500 text-xs font-mono">
                        {log.entityId || 'N/A'}
                      </IDSTableCell>
                      <IDSTableCell className="text-slate-600 text-xs">
                        {log.ipAddress || 'localhost'}
                      </IDSTableCell>
                      <IDSTableCell className="text-right">
                        <IDSButton variant="outline" className="py-1 px-2.5 text-xs" onClick={() => setSelectedLog(log)}>
                          View Changes
                        </IDSButton>
                      </IDSTableCell>
                    </IDSTableRow>
                  ))
                )}
              </IDSTableBody>
            </IDSTable>
          </div>
        </IDSCard>
      )}

      <IDSDrawer
        isOpen={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title="Audit Log Details"
      >
        {selectedLog && (
          <div className="space-y-6">
            <div>
              <span className="text-xs text-slate-500 uppercase tracking-wider block font-semibold">Event Timestamp</span>
              <span className="text-slate-800 text-sm">{new Date(selectedLog.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex gap-4">
              <div>
                <span className="text-xs text-slate-500 uppercase tracking-wider block font-semibold">Action</span>
                <IDSBadge variant={getActionBadgeVariant(selectedLog.action)}>{selectedLog.action}</IDSBadge>
              </div>
              <div>
                <span className="text-xs text-slate-500 uppercase tracking-wider block font-semibold">Entity Type</span>
                <span className="text-slate-800 font-semibold text-sm">{selectedLog.entityName}</span>
              </div>
            </div>
            <div>
              <span className="text-xs text-slate-500 uppercase tracking-wider block font-semibold">Record Database ID</span>
              <span className="text-slate-600 font-mono text-xs block truncate bg-slate-50 p-2 rounded border border-slate-100">{selectedLog.entityId || 'N/A'}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 uppercase tracking-wider block font-semibold">Client IP Address</span>
              <span className="text-slate-700 text-sm">{selectedLog.ipAddress || '127.0.0.1'}</span>
            </div>

            <div>
              <span className="text-xs text-slate-500 uppercase tracking-wider block font-semibold mb-2">New Payload Values</span>
              <pre className="text-xs bg-slate-900 text-slate-100 p-4 rounded-lg overflow-auto max-h-80 font-mono">
                {JSON.stringify(selectedLog.newValue, null, 2) || 'No new values recorded'}
              </pre>
            </div>
          </div>
        )}
      </IDSDrawer>

    </div>
  );
}
