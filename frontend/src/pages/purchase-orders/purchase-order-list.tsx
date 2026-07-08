import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import {
  IDSButton,
  IDSInput,
  IDSCard,
  IDSCardContent,
  IDSBadge,
  IDSPageHeader,
  IDSModal,
  IDSSelect,
  IDSDrawer,
  useCompanyBranding,
  IDSDataTable,
  IDSDataTableColumn
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

const poItemSchema = z.object({
  productId: z.string().min(1, 'Product selection is required'),
  quantity: z.preprocess((val) => Number(val), z.number().min(0.001, 'Quantity must be > 0')),
  unitPrice: z.preprocess((val) => Number(val), z.number().min(0, 'Cost price must be non-negative')),
  taxRate: z.preprocess((val) => Number(val), z.number().default(18)),
});

const poFormSchema = z.object({
  supplierId: z.string().min(1, 'Supplier selection is required'),
  date: z.string().min(1, 'Issuance date is required'),
  deliveryDate: z.string().min(1, 'Expected delivery date is required'),
  items: z.array(poItemSchema).min(1, 'At least one line item is required'),
});

type PurchaseOrderFormValues = z.infer<typeof poFormSchema>;

export default function PurchaseOrderList() {
  const { data: company } = useCompanyBranding();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPo, setSelectedPo] = useState<any | null>(null);

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // 1. Fetch Purchase Orders List
  const { data: poRes, isLoading } = useQuery({
    queryKey: ['purchase-orders'],
    queryFn: async () => {
      const res = await fetch('/api/v1/purchase-orders', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 2. Fetch Suppliers for select option
  const { data: supplierRes } = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const res = await fetch('/api/v1/suppliers', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 3. Fetch Products for line items
  const { data: productRes } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await fetch('/api/v1/products', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const purchaseOrders = poRes?.data || [];
  const suppliers = supplierRes?.data || [];
  const products = productRes?.data || [];

  const filteredAndSortedPurchaseOrders = useMemo(() => {
    let result = [...purchaseOrders];

    // 1. Search Filter (by PO number or Supplier name)
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter((po) =>
        po.poNumber.toLowerCase().includes(q) ||
        po.supplier?.businessName?.toLowerCase().includes(q)
      );
    }

    // 2. Status Filter
    if (statusFilter) {
      result = result.filter((po) => po.status === statusFilter);
    }

    // 3. Date Filter
    if (dateFilter) {
      const now = new Date();
      result = result.filter((po) => {
        const poDate = new Date(po.date);
        if (dateFilter === 'today') {
          return poDate.toDateString() === now.toDateString();
        } else if (dateFilter === 'this_month') {
          return poDate.getMonth() === now.getMonth() && poDate.getFullYear() === now.getFullYear();
        } else if (dateFilter === 'past_30') {
          const diffTime = Math.abs(now.getTime() - poDate.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          return diffDays <= 30;
        }
        return true;
      });
    }

    // 4. Sorting
    result.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      } else if (sortBy === 'oldest') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortBy === 'name_asc') {
        return (a.supplier?.businessName || '').localeCompare(b.supplier?.businessName || '');
      } else if (sortBy === 'name_desc') {
        return (b.supplier?.businessName || '').localeCompare(a.supplier?.businessName || '');
      } else if (sortBy === 'amount_desc') {
        return Number(b.grandTotal) - Number(a.grandTotal);
      } else if (sortBy === 'amount_asc') {
        return Number(a.grandTotal) - Number(b.grandTotal);
      }
      return 0;
    });

    return result;
  }, [purchaseOrders, searchTerm, statusFilter, dateFilter, sortBy]);

  // 4. Create PO Mutation
  const createMutation = useMutation({
    mutationFn: async (values: PurchaseOrderFormValues) => {
      const res = await fetch('/api/v1/purchase-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to create purchase order');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Purchase order created successfully');
      setIsModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 5. Approve PO Mutation
  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/purchase-orders/${id}/approve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to approve purchase order');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Purchase order set to APPROVED');
    }
  });

  // 6. Receive PO Mutation (Inflow stock)
  const receiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/purchase-orders/${id}/receive`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to receive stock');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Stock inventory counts successfully updated');
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 7. Delete Purchase Order Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/purchase-orders/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to delete purchase order');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Purchase order deleted successfully');
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(poFormSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      deliveryDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      items: [{ productId: '', quantity: 1, unitPrice: 0, taxRate: 18 }],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const onSubmit = (values: PurchaseOrderFormValues) => {
    createMutation.mutate(values);
  };

  const handleProductChange = (index: number, productId: string) => {
    const selectedProd = products.find((p: any) => p.id === productId);
    if (selectedProd) {
      setValue(`items.${index}.unitPrice`, Number(selectedProd.prices?.[0]?.amount || 0));
    }
  };

  const columns: IDSDataTableColumn<any>[] = [
    {
      key: 'poNumber',
      label: 'PO Number',
      sortable: true,
      render: (po) => <span className="font-semibold text-slate-900">{po.poNumber}</span>
    },
    {
      key: 'supplier',
      label: 'Supplier Name',
      sortable: true,
      render: (po) => po.supplier?.businessName || '-'
    },
    {
      key: 'deliveryDate',
      label: 'Expected Date',
      sortable: true,
      render: (po) => new Date(po.deliveryDate).toLocaleDateString()
    },
    {
      key: 'grandTotal',
      label: 'Total Value',
      sortable: true,
      render: (po) => `₹${Number(po.grandTotal).toLocaleString()}`
    },
    {
      key: 'status',
      label: 'Status',
      render: (po) => {
        let variant: 'draft' | 'completed' | 'rejected' | 'pending' = 'draft';
        if (po.status === 'RECEIVED') variant = 'completed';
        else if (po.status === 'APPROVED') variant = 'completed';
        return (
          <IDSBadge variant={variant}>
            {po.status}
          </IDSBadge>
        );
      }
    }
  ];

  const tableActions = [
    {
      label: 'View Details',
      onClick: (po: any) => setSelectedPo(po)
    },
    {
      label: 'Approve PO',
      onClick: (po: any) => {
        if (confirm('Approve this purchase order?')) {
          approveMutation.mutate(po.id);
        }
      }
    },
    {
      label: 'Receive Stock',
      onClick: (po: any) => {
        if (confirm('Receive inventory stock against this PO?')) {
          receiveMutation.mutate(po.id);
        }
      }
    },
    {
      label: 'Duplicate PO',
      onClick: (po: any) => {
        reset({
          supplierId: po.supplierId,
          date: new Date().toISOString().split('T')[0],
          deliveryDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          items: po.items.map((it: any) => ({
            productId: it.productId,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unitPrice),
            taxRate: Number(it.taxRate)
          }))
        });
        setIsModalOpen(true);
        toast.success('Prefilled purchase order creation form to duplicate');
      }
    },
    {
      label: 'Delete Order',
      variant: 'danger' as const,
      onClick: (po: any) => {
        if (confirm('Are you sure you want to delete this purchase order?')) {
          deleteMutation.mutate(po.id);
        }
      }
    }
  ];

  return (
    <div className="space-y-8 p-6">
      
      {/* Page Header */}
      <IDSPageHeader
        title="Purchase Orders"
        breadcrumbs={['Purchasing', 'Purchase Orders']}
        actions={
          <IDSButton onClick={() => setIsModalOpen(true)}>
            New Purchase Order
          </IDSButton>
        }
      />

      {/* Table Filter Controls */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <IDSInput
          label="Search PO or Supplier"
          placeholder="Search number, name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <IDSSelect
          label="Status Filter"
          options={[
            { label: 'All Statuses', value: '' },
            { label: 'Draft', value: 'DRAFT' },
            { label: 'Approved', value: 'APPROVED' },
            { label: 'Received', value: 'RECEIVED' },
            { label: 'Cancelled', value: 'CANCELLED' },
          ]}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        />
        <IDSSelect
          label="Date Filter"
          options={[
            { label: 'All Time', value: '' },
            { label: 'Today', value: 'today' },
            { label: 'This Month', value: 'this_month' },
            { label: 'Past 30 Days', value: 'past_30' },
          ]}
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        <IDSSelect
          label="Sort Order"
          options={[
            { label: 'Newest First', value: 'newest' },
            { label: 'Oldest First', value: 'oldest' },
            { label: 'Supplier Name A-Z', value: 'name_asc' },
            { label: 'Supplier Name Z-A', value: 'name_desc' },
            { label: 'Amount: High-Low', value: 'amount_desc' },
            { label: 'Amount: Low-High', value: 'amount_asc' },
          ]}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        />
        <div className="pb-1">
          <IDSButton
            variant="outline"
            className="w-full text-xs font-semibold py-2"
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('');
              setDateFilter('');
              setSortBy('newest');
            }}
          >
            Reset Filters
          </IDSButton>
        </div>
      </div>

      {/* PO List Table */}
      <IDSCard>
        <IDSCardContent className="p-0">
          <IDSDataTable
            columns={columns}
            data={filteredAndSortedPurchaseOrders}
            actions={tableActions}
            isLoading={isLoading}
          />
        </IDSCardContent>
      </IDSCard>

      {/* Create PO Dialog Modal */}
      <IDSModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Purchase Order"
        description="Select vendor supplier and item specifications to generate procurement order"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
          
          <IDSSelect
            label="Vendor / Supplier"
            options={[
              { label: 'Select vendor...', value: '' },
              ...suppliers.map((s: any) => ({ label: s.businessName, value: s.id }))
            ]}
            error={errors.supplierId?.message}
            {...register('supplierId')}
          />

          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Order Date"
              type="date"
              error={errors.date?.message}
              {...register('date')}
            />
            <IDSInput
              label="Delivery Date"
              type="date"
              error={errors.deliveryDate?.message}
              {...register('deliveryDate')}
            />
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-semibold text-slate-800">Line Items</label>
              <IDSButton 
                type="button" 
                variant="outline" 
                className="text-xs px-2.5 py-1.5"
                onClick={() => append({ productId: '', quantity: 1, unitPrice: 0, taxRate: 18 })}
              >
                Add Item Line
              </IDSButton>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-end border border-slate-100 p-3 rounded-lg bg-slate-50">
                  <div className="flex-1">
                    <IDSSelect
                      label="Product / SKU"
                      options={[
                        { label: 'Select catalog item...', value: '' },
                        ...products.map((p: any) => ({ label: p.name, value: p.id }))
                      ]}
                      error={errors.items?.[index]?.productId?.message}
                      {...register(`items.${index}.productId` as const)}
                      onChange={(e) => handleProductChange(index, e.target.value)}
                    />
                  </div>
                  <div className="w-20">
                    <IDSInput
                      label="Qty"
                      type="number"
                      error={errors.items?.[index]?.quantity?.message}
                      {...register(`items.${index}.quantity` as const)}
                    />
                  </div>
                  <div className="w-28">
                    <IDSInput
                      label="Cost (₹)"
                      type="number"
                      error={errors.items?.[index]?.unitPrice?.message}
                      {...register(`items.${index}.unitPrice` as const)}
                    />
                  </div>
                  <div className="w-24">
                    <IDSInput
                      label="Tax %"
                      type="number"
                      error={errors.items?.[index]?.taxRate?.message}
                      {...register(`items.${index}.taxRate` as const)}
                    />
                  </div>
                  <IDSButton 
                    type="button" 
                    variant="ghost" 
                    className="text-red-500 hover:bg-red-50 mb-1"
                    onClick={() => remove(index)}
                  >
                    ×
                  </IDSButton>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <IDSButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={createMutation.isPending}>
              Create Purchase Order
            </IDSButton>
          </div>
        </form>
      </IDSModal>

      <IDSDrawer
        isOpen={selectedPo !== null}
        onClose={() => setSelectedPo(null)}
        title="Purchase Order Details"
      >
        {selectedPo && (
          <div className="space-y-6">
            <div className="flex justify-end gap-2 border-b border-slate-100 pb-4">
              <IDSButton 
                variant="outline" 
                onClick={() => {
                  const printContent = document.getElementById('printable-po-area')?.innerHTML;
                  if (printContent) {
                    const win = window.open('', '_blank');
                    if (win) {
                      win.document.write(`
                        <html>
                          <head>
                            <title>Purchase Order ${selectedPo.poNumber}</title>
                            <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
                            <style>
                              body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
                            </style>
                          </head>
                          <body class="p-8 bg-white" onload="window.print();">
                            <div class="max-w-3xl mx-auto border border-gray-200 p-8 rounded-2xl shadow-sm">
                              ${printContent}
                            </div>
                          </body>
                        </html>
                      `);
                      win.document.close();
                    }
                  }
                }}
                className="text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print / PDF Export
              </IDSButton>
            </div>

            <div id="printable-po-area" className="p-4 border border-slate-100 rounded-2xl bg-white space-y-6">
              {/* Logo & Header */}
              <div className="flex justify-between items-start">
                <div>
                  {company?.branding?.logoUrl ? (
                    <img src={company.branding.logoUrl} alt="Logo" className="h-12 max-w-[150px] object-contain mb-3" />
                  ) : (
                    <div className="text-xl font-extrabold text-blue-600 mb-2">{company?.businessName || 'INVOXA'}</div>
                  )}
                  <p className="text-[10px] text-slate-500 font-medium">{company?.address}</p>
                  <p className="text-[10px] text-slate-500 font-medium">GSTIN: {company?.gstin || '-'}</p>
                </div>
                <div className="text-right">
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Purchase Order</h2>
                  <p className="text-[10px] text-slate-700 font-bold mt-1">PO #: {selectedPo.poNumber}</p>
                  <p className="text-[9px] text-slate-500 mt-0.5">Date: {new Date(selectedPo.createdAt).toLocaleDateString()}</p>
                  <p className="text-[9px] text-slate-500">Delivery Date: {new Date(selectedPo.deliveryDate).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Supplier Info */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <span className="text-[8px] uppercase font-bold text-slate-400 block mb-0.5">Procured From (Vendor)</span>
                  <span className="text-slate-800 font-bold block text-xs">{selectedPo.supplier?.businessName}</span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">{selectedPo.supplier?.address}</span>
                  {selectedPo.supplier?.gstin && (
                    <span className="text-[10px] text-slate-500 block mt-0.5">GSTIN: {selectedPo.supplier.gstin}</span>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-3 py-2 font-bold text-slate-600">Product/Service</th>
                    <th className="px-3 py-2 font-bold text-slate-600 text-right">Qty</th>
                    <th className="px-3 py-2 font-bold text-slate-600 text-right">Rate</th>
                    <th className="px-3 py-2 font-bold text-slate-600 text-right">Tax Rate</th>
                    <th className="px-3 py-2 font-bold text-slate-600 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPo.items?.map((item: any) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2 text-slate-800 font-semibold">{item.product?.name}</td>
                      <td className="px-3 py-2 text-slate-600 text-right">{item.quantity}</td>
                      <td className="px-3 py-2 text-slate-600 text-right">₹{Number(item.unitPrice).toLocaleString()}</td>
                      <td className="px-3 py-2 text-slate-600 text-right">{item.taxRate}%</td>
                      <td className="px-3 py-2 text-slate-800 font-bold text-right">₹{Number(item.subTotal).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Bottom Stamp and Totals */}
              <div className="flex justify-between items-end border-t border-slate-100 pt-4">
                <div className="w-1/2">
                  {company?.branding?.stampUrl ? (
                    <div className="space-y-1">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block">Authorized Stamp & Signatory</span>
                      <img src={company.branding.stampUrl} alt="Company Stamp" className="h-16 object-contain" />
                    </div>
                  ) : (
                    <div className="h-16 flex items-center text-[10px] text-slate-300 italic">No stamp configured</div>
                  )}
                </div>
                <div className="w-1/2 bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1.5 max-w-[240px] ml-auto">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-500 font-medium">Subtotal</span>
                    <span className="text-slate-700 font-semibold">₹{Number(selectedPo.subTotal).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-500 font-medium">Tax Total (GST)</span>
                    <span className="text-slate-700 font-semibold">₹{Number(selectedPo.taxTotal).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-xs">
                    <span className="text-slate-800">Grand Total</span>
                    <span className="text-slate-950">₹{Number(selectedPo.grandTotal).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </IDSDrawer>

    </div>
  );
}
