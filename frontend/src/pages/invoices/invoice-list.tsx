import React, { useState, useMemo } from 'react';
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

const invoiceItemSchema = z.object({
  productId: z.string().min(1, 'Product selection is required'),
  quantity: z.preprocess((val) => Number(val), z.number().min(0.001, 'Quantity must be > 0')),
  unitPrice: z.preprocess((val) => Number(val), z.number().min(0, 'Price must be non-negative')),
  taxRate: z.preprocess((val) => Number(val), z.number().default(18)),
});

const invoiceFormSchema = z.object({
  customerId: z.string().min(1, 'Customer selection is required'),
  date: z.string().min(1, 'Invoice date is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  items: z.array(invoiceItemSchema).min(1, 'At least one line item is required'),
});

type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

export default function InvoiceList() {
  const { data: company } = useCompanyBranding();
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [isSendEmailOpen, setIsSendEmailOpen] = useState(false);
  const [isEInvoiceDetailsOpen, setIsEInvoiceDetailsOpen] = useState(false);

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // default: Newest First

  // 1. Fetch Invoices List
  const { data: invoiceRes, isLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      const res = await fetch('/api/v1/invoices', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 2. Fetch Customers for select option
  const { data: customerRes } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await fetch('/api/v1/customers', {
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

  const invoices = invoiceRes?.data || [];
  const customers = customerRes?.data || [];
  const products = productRes?.data || [];

  const filteredAndSortedInvoices = useMemo(() => {
    let result = [...invoices];

    // 1. Search Filter (by Invoice number or Customer name)
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter((inv) =>
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customer?.businessName?.toLowerCase().includes(q)
      );
    }

    // 2. Status Filter (matches Invoice status OR Payment status)
    if (statusFilter) {
      result = result.filter((inv) => inv.status === statusFilter || inv.paymentStatus === statusFilter);
    }

    // 3. Date Filter
    if (dateFilter) {
      const now = new Date();
      result = result.filter((inv) => {
        const invDate = new Date(inv.date);
        if (dateFilter === 'today') {
          return invDate.toDateString() === now.toDateString();
        } else if (dateFilter === 'this_month') {
          return invDate.getMonth() === now.getMonth() && invDate.getFullYear() === now.getFullYear();
        } else if (dateFilter === 'past_30') {
          const diffTime = Math.abs(now.getTime() - invDate.getTime());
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
        return (a.customer?.businessName || '').localeCompare(b.customer?.businessName || '');
      } else if (sortBy === 'name_desc') {
        return (b.customer?.businessName || '').localeCompare(a.customer?.businessName || '');
      } else if (sortBy === 'amount_desc') {
        return Number(b.grandTotal) - Number(a.grandTotal);
      } else if (sortBy === 'amount_asc') {
        return Number(a.grandTotal) - Number(b.grandTotal);
      }
      return 0;
    });

    return result;
  }, [invoices, searchTerm, statusFilter, dateFilter, sortBy]);

  // 4. Create Invoice Mutation
  const createMutation = useMutation({
    mutationFn: async (values: InvoiceFormValues) => {
      const res = await fetch('/api/v1/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to create invoice');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Invoice created successfully');
      setIsCreateOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 5. Record Payment Mutation
  const paymentMutation = useMutation({
    mutationFn: async (payload: { amount: number; paymentMode: string; referenceNumber?: string }) => {
      const res = await fetch(`/api/v1/invoices/${selectedInvoiceId}/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to record payment');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Payment logged successfully');
      setIsPaymentOpen(false);
      setSelectedInvoiceId(null);
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 6. E-Invoice Register Mutation
  const einvoiceMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/invoices/${id}/einvoice`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'E-Invoice generation failed');
      return body;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('IRN Registered and QR Code Associated');
      if (selectedInvoice && data?.data) {
        setSelectedInvoice(data.data);
      }
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 7. Void Invoice Mutation
  const voidMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/invoices/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to void');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Invoice voided successfully, inventory stock restored');
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 8. Fetch Email History
  const { data: emailHistoryRes, refetch: refetchEmailHistory } = useQuery({
    queryKey: ['email-history', selectedInvoice?.id],
    queryFn: async () => {
      if (!selectedInvoice?.id) return { data: [] };
      const res = await fetch(`/api/v1/invoices/${selectedInvoice.id}/email-history`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    },
    enabled: !!selectedInvoice?.id,
  });
  const emailHistory = emailHistoryRes?.data || [];

  // 9. Send Invoice Email Mutation
  const sendEmailMutation = useMutation({
    mutationFn: async (payload: { recipient: string; subject: string; message: string }) => {
      const res = await fetch(`/api/v1/invoices/${selectedInvoice?.id}/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to send email');
      return body;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast.success('Invoice email sent successfully');
      setIsSendEmailOpen(false);
      if (selectedInvoice && data?.data) {
        setSelectedInvoice(data.data);
      }
      refetchEmailHistory();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  const { register, control, handleSubmit, reset, setValue, formState: { errors } } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      items: [{ productId: '', quantity: 1, unitPrice: 0, taxRate: 18 }],
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const onSubmit = (values: InvoiceFormValues) => {
    createMutation.mutate(values);
  };

  const handleProductChange = (index: number, productId: string) => {
    const selectedProd = products.find((p: any) => p.id === productId);
    if (selectedProd) {
      setValue(`items.${index}.unitPrice`, Number(selectedProd.prices?.[0]?.amount || 0));
    }
  };

  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('BANK_TRANSFER');
  const [refNumber, setRefNumber] = useState('');

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    paymentMutation.mutate({
      amount: Number(paymentAmount),
      paymentMode,
      referenceNumber: refNumber,
    });
  };
  const columns: IDSDataTableColumn<any>[] = [
    {
      key: 'invoiceNumber',
      label: 'Invoice Number',
      sortable: true,
      render: (inv) => (
        <div className="font-semibold text-slate-900">
          {inv.invoiceNumber}
          {inv.irn && (
            <div className="text-[9px] text-green-600 font-mono mt-0.5">e-Invoice: Active</div>
          )}
        </div>
      )
    },
    {
      key: 'customer',
      label: 'Customer Name',
      sortable: true,
      render: (inv) => inv.customer?.businessName || '-'
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (inv) => new Date(inv.dueDate).toLocaleDateString()
    },
    {
      key: 'grandTotal',
      label: 'Total Value',
      sortable: true,
      render: (inv) => `₹${Number(inv.grandTotal).toLocaleString()}`
    },
    {
      key: 'amountDue',
      label: 'Amount Due',
      sortable: true,
      render: (inv) => (
        <span className={Number(inv.amountDue) > 0 ? "text-slate-800 font-bold" : "text-slate-400 font-medium"}>
          ₹{Number(inv.amountDue).toLocaleString()}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Status / Badges',
      render: (inv) => {
        const getDisplayStatus = (s: string) => {
          if (s === 'VOID') return 'Cancelled';
          return s.charAt(0) + s.slice(1).toLowerCase();
        };
        const getDisplayPayment = (p: string) => {
          return p.charAt(0) + p.slice(1).toLowerCase();
        };
        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[8px] text-slate-400 font-semibold uppercase w-10">Doc:</span>
              <IDSBadge variant={inv.status === 'VOID' ? 'rejected' : 'draft'}>
                {getDisplayStatus(inv.status)}
              </IDSBadge>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[8px] text-slate-400 font-semibold uppercase w-10">Pay:</span>
              <IDSBadge variant={inv.paymentStatus === 'PAID' ? 'completed' : 'pending'}>
                {getDisplayPayment(inv.paymentStatus)}
              </IDSBadge>
            </div>
          </div>
        );
      }
    }
  ];

  const tableActions = [
    {
      label: 'View Details',
      onClick: (inv: any) => setSelectedInvoice(inv)
    },
    {
      label: 'Print Document',
      onClick: (inv: any) => {
        setSelectedInvoice(inv);
        setTimeout(() => {
          const printContent = document.getElementById('printable-invoice-area')?.innerHTML;
          if (printContent) {
            const win = window.open('', '_blank');
            if (win) {
              win.document.write(`
                <html>
                  <head>
                    <title>Invoice ${inv.invoiceNumber}</title>
                    <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
                  </head>
                  <body class="p-8" onload="window.print();">
                    ${printContent}
                  </body>
                </html>
              `);
              win.document.close();
            }
          }
        }, 300);
      }
    },
    {
      label: 'Send Email',
      onClick: (inv: any) => {
        setSelectedInvoice(inv);
        setIsSendEmailOpen(true);
      }
    },
    {
      label: 'e-Invoice / GST',
      onClick: (inv: any) => {
        setSelectedInvoice(inv);
        setIsEInvoiceDetailsOpen(true);
      }
    },
    {
      label: 'Record Payment',
      onClick: (inv: any) => {
        setSelectedInvoiceId(inv.id);
        setPaymentAmount(Number(inv.amountDue));
        setIsPaymentOpen(true);
      }
    },
    {
      label: 'Duplicate',
      onClick: (inv: any) => {
        reset({
          customerId: inv.customerId,
          date: new Date().toISOString().split('T')[0],
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          items: inv.items.map((it: any) => ({
            productId: it.productId,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unitPrice),
            taxRate: Number(it.taxRate)
          }))
        });
        setIsCreateOpen(true);
        toast.success('Prefilled invoice creation form to duplicate');
      }
    },
    {
      label: 'Void Invoice',
      variant: 'danger' as const,
      onClick: (inv: any) => {
        if (confirm('Are you sure you want to void this invoice? Stock will be restored.')) {
          voidMutation.mutate(inv.id);
        }
      }
    }
  ];

  return (
    <div className="space-y-8 p-6">
      
      {/* Page Header */}
      <IDSPageHeader
        title="Sales Invoices"
        breadcrumbs={['Sales', 'Invoices']}
        actions={
          <IDSButton onClick={() => setIsCreateOpen(true)}>
            New Invoice
          </IDSButton>
        }
      />

      {/* Table Filter Controls */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <IDSInput
          label="Search Invoice or Customer"
          placeholder="Search number, name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <IDSSelect
          label="Status Filter"
          options={[
            { label: 'All Statuses', value: '' },
            { label: 'Unpaid (Payment)', value: 'UNPAID' },
            { label: 'Partially Paid (Payment)', value: 'PARTIAL' },
            { label: 'Paid (Payment)', value: 'PAID' },
            { label: 'Draft (Doc)', value: 'DRAFT' },
            { label: 'Sent (Doc)', value: 'SENT' },
            { label: 'Overdue (Doc)', value: 'OVERDUE' },
            { label: 'Voided/Cancelled (Doc)', value: 'VOID' },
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
            { label: 'Customer Name A-Z', value: 'name_asc' },
            { label: 'Customer Name Z-A', value: 'name_desc' },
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

      {/* Invoices List */}
      <IDSCard>
        <IDSCardContent className="p-0">
          <IDSDataTable
            columns={columns}
            data={filteredAndSortedInvoices}
            actions={tableActions}
            isLoading={isLoading}
          />
        </IDSCardContent>
      </IDSCard>

      {/* Create Invoice Dialog Modal */}
      <IDSModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Sales Invoice"
        description="Select customer and item lines to finalize billing and log transaction"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
          
          <IDSSelect
            label="Customer Entity"
            options={[
              { label: 'Select corporate entity...', value: '' },
              ...customers.map((c: any) => ({ label: c.businessName, value: c.id }))
            ]}
            error={errors.customerId?.message}
            {...register('customerId')}
          />

          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Billing Date"
              type="date"
              error={errors.date?.message}
              {...register('date')}
            />
            <IDSInput
              label="Payment Due Date"
              type="date"
              error={errors.dueDate?.message}
              {...register('dueDate')}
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
                      label="Rate (₹)"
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
            <IDSButton type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={createMutation.isPending}>
              Create Invoice
            </IDSButton>
          </div>
        </form>
      </IDSModal>

      {/* Record Payment Dialog Modal */}
      <IDSModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        title="Record Invoice Payment"
        description="Verify transaction amounts and details to record invoice receipt credit"
      >
        <form onSubmit={submitPayment} className="space-y-4">
          <IDSInput
            label="Payment Amount (INR)"
            type="number"
            value={paymentAmount}
            onChange={(e) => setPaymentAmount(Number(e.target.value))}
          />
          <div className="grid grid-cols-2 gap-4">
            <IDSSelect
              label="Payment Mode"
              options={[
                { label: 'Bank Electronic Transfer', value: 'BANK_TRANSFER' },
                { label: 'UPI / Direct Bank', value: 'UPI' },
                { label: 'Cash Payment', value: 'CASH' },
                { label: 'Paper Cheque Receipt', value: 'CHEQUE' },
              ]}
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
            />
            <IDSInput
              label="Transaction Ref / Chq No"
              placeholder="TXN987654321"
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <IDSButton type="button" variant="secondary" onClick={() => setIsPaymentOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={paymentMutation.isPending}>
              Record Receipt
            </IDSButton>
          </div>
        </form>
      </IDSModal>

      {/* E-Invoice Registration & Details Modal */}
      <IDSModal
        isOpen={isEInvoiceDetailsOpen}
        onClose={() => setIsEInvoiceDetailsOpen(false)}
        title="e-Invoice Registration Details"
        description="GST Registry Integration Confirmation"
      >
        {selectedInvoice && (
          <div className="space-y-4">
            {!selectedInvoice.irn ? (
              <div className="text-center py-6 space-y-4">
                <div className="text-slate-400 text-3xl">🛃</div>
                <div className="text-sm font-semibold text-slate-800">
                  Invoice has not yet been registered with GST.
                </div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Click below to generate a secure Invoice Reference Number (IRN) and register this document on the NIC Portal.
                </p>
                <IDSButton
                  onClick={() => einvoiceMutation.mutate(selectedInvoice.id)}
                  isLoading={einvoiceMutation.isPending}
                  className="font-semibold text-xs py-2 px-5"
                >
                  Register with GST
                </IDSButton>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">GST Registration Status</h3>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-xs font-semibold text-green-700">Active / Registered</span>
                    </div>
                  </div>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(selectedInvoice.irn)}`}
                    alt="e-Invoice QR"
                    className="h-20 w-20 border border-slate-200 p-1 bg-white rounded-lg"
                  />
                </div>

                <div className="space-y-2.5 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Invoice Number</span>
                    <span className="font-semibold text-slate-800">{selectedInvoice.invoiceNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Invoice Reference Number (IRN)</span>
                    <div className="flex gap-2 items-center">
                      <span className="font-mono text-slate-700 bg-slate-50 p-1.5 rounded border border-slate-100 block truncate flex-1">{selectedInvoice.irn}</span>
                      <IDSButton
                        variant="outline"
                        className="py-1 px-2.5 text-xs shrink-0"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedInvoice.irn);
                          toast.success('IRN copied to clipboard');
                        }}
                      >
                        Copy
                      </IDSButton>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Ack Number</span>
                      <span className="font-semibold text-slate-800">12260{selectedInvoice.invoiceNumber.replace(/[^0-9]/g, '') || '98734'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Ack Date</span>
                      <span className="font-semibold text-slate-800">{new Date(selectedInvoice.updatedAt || selectedInvoice.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Seller GSTIN</span>
                      <span className="font-semibold text-slate-800">{company?.gstin || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Buyer GSTIN</span>
                      <span className="font-semibold text-slate-800">{selectedInvoice.customer?.gstin || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <IDSButton
                    variant="outline"
                    className="text-xs"
                    onClick={() => {
                      const printContent = document.getElementById('printable-invoice-area')?.innerHTML;
                      if (printContent) {
                        const win = window.open('', '_blank');
                        if (win) {
                          win.document.write(`
                            <html>
                              <head>
                                <title>Invoice ${selectedInvoice.invoiceNumber}</title>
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
                  >
                    Print
                  </IDSButton>
                  <IDSButton
                    variant="outline"
                    className="text-xs"
                    onClick={() => {
                      toast.info('Downloading PDF receipt...');
                    }}
                  >
                    Download PDF
                  </IDSButton>
                  <IDSButton
                    variant="secondary"
                    className="text-xs"
                    onClick={() => setIsEInvoiceDetailsOpen(false)}
                  >
                    Close
                  </IDSButton>
                </div>
              </div>
            )}
          </div>
        )}
      </IDSModal>

      {/* Send Invoice Email Modal */}
      <IDSModal
        isOpen={isSendEmailOpen}
        onClose={() => setIsSendEmailOpen(false)}
        title="Send Invoice Document"
        description="Dispatch generated PDF invoice to corporate email recipient"
      >
        {selectedInvoice && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              sendEmailMutation.mutate({
                recipient: formData.get('recipient') as string,
                subject: formData.get('subject') as string,
                message: formData.get('message') as string,
              });
            }}
            className="space-y-4"
          >
            <IDSInput
              name="recipient"
              label="Recipient Email Address"
              type="email"
              defaultValue={selectedInvoice.customer?.email || ''}
              required
            />
            <IDSInput
              name="subject"
              label="Subject Line"
              defaultValue={`Invoice ${selectedInvoice.invoiceNumber} from ${company?.businessName || 'INVOXA'}`}
              required
            />
            <div>
              <label className="text-xs font-semibold text-slate-800 mb-1 block">Message Body</label>
              <textarea
                name="message"
                className="w-full bg-slate-50 border border-[#E5E7EB] rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white min-h-[100px]"
                defaultValue={`Dear Team,\n\nPlease find attached invoice ${selectedInvoice.invoiceNumber} for an amount of ₹${Number(selectedInvoice.grandTotal).toLocaleString()} due on ${new Date(selectedInvoice.dueDate).toLocaleDateString()}.\n\nRegards,\n${company?.businessName || 'Accounting'}`}
                required
              />
            </div>
            
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs text-slate-600">
              <svg className="h-5 w-5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <div className="flex-1 truncate">
                <span className="font-semibold text-slate-800 block text-[10px]">Attachment: invoice_${selectedInvoice.invoiceNumber}.pdf</span>
                <span className="text-[8px] text-slate-400 block">System Auto-Generated PDF</span>
              </div>
            </div>

            {emailHistory.length > 0 && (
              <div className="border-t border-slate-100 pt-3 space-y-2">
                <span className="text-[8px] uppercase font-bold text-slate-400 block">Dispatch History Log</span>
                <div className="space-y-1.5 max-h-[100px] overflow-y-auto pr-1">
                  {emailHistory.map((hist: any) => (
                    <div key={hist.id} className="flex justify-between items-center text-[9px] text-slate-500 border-b border-slate-50 pb-1">
                      <span>Sent to: <strong className="text-slate-700">{hist.recipient}</strong></span>
                      <span>{new Date(hist.sentAt).toLocaleDateString()} {new Date(hist.sentAt).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
              <IDSButton type="button" variant="secondary" onClick={() => setIsSendEmailOpen(false)}>
                Cancel
              </IDSButton>
              <IDSButton type="submit" isLoading={sendEmailMutation.isPending}>
                Send Email
              </IDSButton>
            </div>
          </form>
        )}
      </IDSModal>

      <IDSDrawer
        isOpen={selectedInvoice !== null}
        onClose={() => setSelectedInvoice(null)}
        title="Invoice Details"
      >
        {selectedInvoice && (
          <div className="space-y-6">
            <div className="flex justify-end gap-2 border-b border-slate-100 pb-4">
              <IDSButton 
                variant="outline" 
                onClick={() => {
                  const printContent = document.getElementById('printable-invoice-area')?.innerHTML;
                  if (printContent) {
                    const win = window.open('', '_blank');
                    if (win) {
                      win.document.write(`
                        <html>
                          <head>
                            <title>Invoice ${selectedInvoice.invoiceNumber}</title>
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

            <div id="printable-invoice-area" className="p-6 border border-slate-300 rounded-lg bg-white space-y-6 text-slate-800 text-[11px] leading-relaxed font-sans">
              <div className="text-center border-b-2 border-slate-800 pb-2">
                <h1 className="text-lg font-bold uppercase tracking-wide text-slate-900">Tax Invoice</h1>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  {company?.branding?.logoUrl ? (
                    <img src={company.branding.logoUrl} alt="Logo" className="h-10 max-w-[140px] object-contain mb-2" />
                  ) : (
                    <div className="text-base font-extrabold text-blue-700 tracking-tight">{company?.businessName || 'INVOXA'}</div>
                  )}
                  <div className="font-bold text-slate-900 text-xs">{company?.businessName}</div>
                  <p className="text-slate-650 leading-tight">{company?.address}</p>
                  <div className="pt-1 text-[10px] text-slate-500 space-y-0.5">
                    <div><strong>GSTIN/UIN:</strong> {company?.gstin || 'N/A'}</div>
                    <div><strong>PAN:</strong> {company?.pan || 'N/A'}</div>
                    <div><strong>Phone:</strong> {company?.phone}</div>
                    <div><strong>Email:</strong> {company?.email}</div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/50 grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10px]">
                  <div>
                    <span className="text-slate-400 font-medium block">Invoice No.</span>
                    <strong className="text-slate-800 text-xs">{selectedInvoice.invoiceNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Dated</span>
                    <strong className="text-slate-800">{new Date(selectedInvoice.date).toLocaleDateString()}</strong>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <span className="text-slate-400 font-medium block">Due Date</span>
                    <strong className="text-slate-800">{new Date(selectedInvoice.dueDate).toLocaleDateString()}</strong>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <span className="text-slate-400 font-medium block">State</span>
                    <strong className="text-slate-800">{company?.address?.split(',').pop()?.trim() || 'N/A'}</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-b border-slate-200 py-3 text-[10px]">
                <div className="space-y-1 pr-4 border-r border-slate-100">
                  <span className="text-slate-400 font-bold uppercase tracking-wider block text-[8px]">Buyer (Bill to)</span>
                  <div className="font-bold text-slate-900 text-xs">{selectedInvoice.customer?.businessName}</div>
                  <p className="text-slate-600 leading-snug">{selectedInvoice.customer?.address}</p>
                  {selectedInvoice.customer?.gstin && (
                    <div><strong>GSTIN/UIN:</strong> {selectedInvoice.customer.gstin}</div>
                  )}
                  {selectedInvoice.customer?.pan && (
                    <div><strong>PAN:</strong> {selectedInvoice.customer.pan}</div>
                  )}
                  {selectedInvoice.customer?.phone && (
                    <div><strong>Contact:</strong> {selectedInvoice.customer.phone}</div>
                  )}
                </div>

                <div className="space-y-1 pl-2">
                  <span className="text-slate-400 font-bold uppercase tracking-wider block text-[8px]">Consignee (Ship to)</span>
                  <div className="font-bold text-slate-900 text-xs">{selectedInvoice.customer?.businessName}</div>
                  <p className="text-slate-600 leading-snug">{selectedInvoice.customer?.address}</p>
                  {selectedInvoice.customer?.gstin && (
                    <div><strong>GSTIN/UIN:</strong> {selectedInvoice.customer.gstin}</div>
                  )}
                  {selectedInvoice.customer?.phone && (
                    <div><strong>Contact:</strong> {selectedInvoice.customer.phone}</div>
                  )}
                </div>
              </div>

              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white font-bold uppercase tracking-wider border-b border-slate-300">
                    <th className="px-3 py-2 text-center w-8">#</th>
                    <th className="px-3 py-2">Description of Goods</th>
                    <th className="px-3 py-2 text-center w-20">HSN/SAC</th>
                    <th className="px-3 py-2 text-right w-16">Quantity</th>
                    <th className="px-3 py-2 text-right w-20">Rate</th>
                    <th className="px-3 py-2 text-right w-16">Discount</th>
                    <th className="px-3 py-2 text-right w-16">GST %</th>
                    <th className="px-3 py-2 text-right w-24">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedInvoice.items?.map((item: any, idx: number) => {
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="px-3 py-2 text-center text-slate-500 font-medium">{idx + 1}</td>
                        <td className="px-3 py-2 text-slate-900 font-bold">
                          {item.product?.name}
                          {item.product?.description && (
                            <span className="block text-[8px] font-normal text-slate-400 mt-0.5">{item.product.description}</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center text-slate-600 font-mono">{item.product?.hsnCode || 'N/A'}</td>
                        <td className="px-3 py-2 text-right text-slate-700">{Number(item.quantity).toLocaleString()}</td>
                        <td className="px-3 py-2 text-right text-slate-700">₹{Number(item.unitPrice).toLocaleString()}</td>
                        <td className="px-3 py-2 text-right text-slate-500">0%</td>
                        <td className="px-3 py-2 text-right text-slate-600">{Number(item.taxRate || 0)}%</td>
                        <td className="px-3 py-2 text-right text-slate-900 font-bold">₹{Number(item.totalAmount).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-4 text-[10px]">
                <div className="space-y-4">
                  {company?.bankAccounts && company.bankAccounts.length > 0 ? (
                    <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/30">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block mb-1">Company Bank Details</span>
                      <div className="font-bold text-slate-800">{company.bankAccounts[0].bankName}</div>
                      <div className="text-slate-655">A/C Name: {company.bankAccounts[0].accountName}</div>
                      <div className="text-slate-655">A/C No: {company.bankAccounts[0].accountNumber}</div>
                      <div className="text-slate-655 font-mono">IFSC: {company.bankAccounts[0].ifscCode}</div>
                    </div>
                  ) : (
                    <div className="text-[8px] uppercase font-bold text-slate-350 italic">No Bank Account Details Configured</div>
                  )}
                  <div className="space-y-1">
                    <span className="text-[8px] uppercase font-bold text-slate-400 block">Terms & Conditions</span>
                    <p className="text-[8px] text-slate-500 leading-tight">
                      1. Goods once sold will not be taken back.<br />
                      2. Interest at 18% per annum will be charged if payment is not received within due date.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg space-y-1.5 ml-auto w-full max-w-[280px]">
                    <div className="flex justify-between text-slate-500 font-medium">
                      <span>Subtotal</span>
                      <span>₹{Number(selectedInvoice.subTotal).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 font-medium">
                      <span>CGST (9.0%)</span>
                      <span>₹{Number(selectedInvoice.taxTotal / 2).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 font-medium">
                      <span>SGST (9.0%)</span>
                      <span>₹{Number(selectedInvoice.taxTotal / 2).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-xs">
                      <span className="text-slate-800">Grand Total</span>
                      <span className="text-slate-950">₹{Number(selectedInvoice.grandTotal).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-green-700 font-medium border-t border-slate-100 pt-1.5">
                      <span>Amount Paid</span>
                      <span>₹{Number(selectedInvoice.amountPaid).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-rose-700 font-bold border-t border-slate-200 pt-1.5">
                      <span>Balance Due</span>
                      <span>₹{Number(selectedInvoice.amountDue).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="text-right pt-2 pr-2">
                    <div className="inline-block text-center space-y-1">
                      {company?.branding?.stampUrl ? (
                        <>
                          <span className="text-[8px] uppercase font-bold text-slate-400 block">Authorized Signatory</span>
                          <img src={company.branding.stampUrl} alt="Company Stamp" className="h-14 mx-auto object-contain" />
                        </>
                      ) : (
                        <div className="h-14 flex items-center text-[10px] text-slate-300 italic justify-end">No stamp configured</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center text-[8px] text-slate-400 pt-4 border-t border-dashed border-slate-200">
                Generated using Invoxa Cloud ERP
              </div>
            </div>
          </div>
        )}
      </IDSDrawer>

    </div>
  );
}
