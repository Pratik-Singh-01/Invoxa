import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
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
  IDSDataTable
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

const customerFormSchema = z.object({
  customerType: z.enum(['COMPANY', 'INDIVIDUAL']),
  businessName: z.string().min(2, 'Name is required'),
  displayName: z.string().min(2, 'Display Name is required'),
  email: z.string().email('Valid email is required').optional().or(z.literal('')),
  phone: z.string().min(10, 'Phone must be at least 10 digits').optional().or(z.literal('')),
  gstin: z.string().optional().or(z.literal('')),
  pan: z.string().optional().or(z.literal('')),
});

type CustomerFormValues = z.infer<typeof customerFormSchema>;

export default function CustomerList() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);

  // 1. Fetch Customers List
  const { data: customerRes, isLoading } = useQuery({
    queryKey: ['customers', search, statusFilter],
    queryFn: async () => {
      const url = new URL('/api/v1/customers', window.location.origin);
      if (search) url.searchParams.append('search', search);
      if (statusFilter) url.searchParams.append('status', statusFilter);

      const res = await fetch(url.toString(), {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const customersList = customerRes?.data || [];

  // 2. Create Customer Mutation
  const createMutation = useMutation({
    mutationFn: async (values: CustomerFormValues) => {
      const res = await fetch('/api/v1/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to create customer');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer created successfully');
      setIsModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 3. Archive Customer Mutation
  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/customers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to archive customer');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Customer archived successfully');
    }
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      customerType: 'COMPANY',
    }
  });

  const onSubmit = (values: CustomerFormValues) => {
    createMutation.mutate(values);
  };

  const columns = [
    { key: 'customerCode', label: 'Customer Code', sortable: true },
    { key: 'businessName', label: 'Business Name', sortable: true },
    { key: 'customerType', label: 'Type', render: (cust: any) => <IDSBadge variant="draft">{cust.customerType}</IDSBadge> },
    { 
      key: 'email', 
      label: 'Email / Phone', 
      render: (cust: any) => (
        <div className="text-xs space-y-0.5">
          <div className="text-slate-800">{cust.email || '-'}</div>
          <div className="text-slate-400">{cust.phone || '-'}</div>
        </div>
      )
    },
    { 
      key: 'status', 
      label: 'Status', 
      render: (cust: any) => (
        <IDSBadge variant={cust.status === 'ACTIVE' ? 'completed' : 'pending'}>
          {cust.status}
        </IDSBadge>
      )
    }
  ];

  const tableActions = [
    {
      label: 'Archive',
      onClick: (cust: any) => {
        if (confirm('Are you sure you want to archive this customer?')) {
          archiveMutation.mutate(cust.id);
        }
      },
      variant: 'danger' as const
    }
  ];

  const bulkActions = [
    {
      label: 'Archive Selected',
      onClick: (items: any[]) => {
        if (confirm(`Are you sure you want to archive ${items.length} customers?`)) {
          items.forEach(item => archiveMutation.mutate(item.id));
        }
      },
      variant: 'danger' as const
    }
  ];

  return (
    <div className="space-y-8 p-6">
      
      {/* Page Header */}
      <IDSPageHeader
        title="Customers Master"
        breadcrumbs={['Sales', 'Customers']}
        actions={
          <IDSButton onClick={() => setIsModalOpen(true)}>
            Add Customer
          </IDSButton>
        }
      />

      {/* Filter and Search Card */}
      <IDSCard className="p-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="w-full md:w-1/3">
            <IDSInput
              placeholder="Search by code, business name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full md:w-1/4">
            <IDSSelect
              options={[
                { label: 'All Statuses', value: '' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
              ]}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            />
          </div>
        </div>
      </IDSCard>

      {/* Customers List Table */}
      <IDSCard>
        <IDSCardContent className="p-4">
          <IDSDataTable
            columns={columns}
            data={customersList}
            isLoading={isLoading}
            emptyMessage="No customers found matching search filters."
            onRowClick={(cust) => setSelectedCustomer(cust)}
            actions={tableActions}
            bulkActions={bulkActions}
          />
        </IDSCardContent>
      </IDSCard>

      {/* Create Customer Dialog Modal */}
      <IDSModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Customer Account"
        description="Fill in organizational registry information to setup new customer account"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <IDSSelect
            label="Customer Type"
            options={[
              { label: 'Corporate Entity / Company', value: 'COMPANY' },
              { label: 'Individual / Retail Customer', value: 'INDIVIDUAL' },
            ]}
            {...register('customerType')}
          />
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Business Name"
              placeholder="Sigma Trading Ltd"
              error={errors.businessName?.message}
              {...register('businessName')}
            />
            <IDSInput
              label="Trade / Display Name"
              placeholder="Sigma Trading"
              error={errors.displayName?.message}
              {...register('displayName')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Email"
              type="email"
              placeholder="billing@sigmatrade.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <IDSInput
              label="Phone"
              placeholder="9876543210"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="GSTIN (Optional)"
              placeholder="27AAAAA0000A1Z5"
              error={errors.gstin?.message}
              {...register('gstin')}
            />
            <IDSInput
              label="PAN (Optional)"
              placeholder="ABCDE1234F"
              error={errors.pan?.message}
              {...register('pan')}
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <IDSButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={createMutation.isPending}>
              Create Customer
            </IDSButton>
          </div>
        </form>
      </IDSModal>

      <IDSDrawer
        isOpen={selectedCustomer !== null}
        onClose={() => setSelectedCustomer(null)}
        title="Customer Profile Registry"
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="flex items-center space-x-4 border-b border-slate-100 pb-4">
              <div className="h-12 w-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-blue-700 text-sm">
                {selectedCustomer.displayName?.charAt(0) || 'C'}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">{selectedCustomer.businessName}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">{selectedCustomer.customerCode} | {selectedCustomer.customerType}</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Contact Email</span>
                  <span className="text-slate-700 font-medium">{selectedCustomer.email || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Contact Phone</span>
                  <span className="text-slate-700 font-medium">{selectedCustomer.phone || '-'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">GSTIN Identification</span>
                  <span className="text-slate-700 font-medium font-mono">{selectedCustomer.gstin || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Permanent Account Number (PAN)</span>
                  <span className="text-slate-700 font-medium font-mono">{selectedCustomer.pan || '-'}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Billing Status</span>
                <span className="mt-1 block">
                  <IDSBadge variant={selectedCustomer.status === 'ACTIVE' ? 'completed' : 'pending'}>
                    {selectedCustomer.status}
                  </IDSBadge>
                </span>
              </div>
            </div>
          </div>
        )}
      </IDSDrawer>

    </div>
  );
}
