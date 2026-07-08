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
  IDSDataTable,
  IDSDataTableColumn
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

const supplierFormSchema = z.object({
  supplierType: z.enum(['COMPANY', 'INDIVIDUAL']),
  businessName: z.string().min(2, 'Name is required'),
  displayName: z.string().min(2, 'Display Name is required'),
  email: z.string().email('Valid email is required').optional().or(z.literal('')),
  phone: z.string().min(10, 'Phone must be at least 10 digits').optional().or(z.literal('')),
  gstin: z.string().optional().or(z.literal('')),
  pan: z.string().optional().or(z.literal('')),
  paymentTerms: z.string().optional().or(z.literal('')),
});

type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export default function SupplierList() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 1. Fetch Suppliers List
  const { data: supplierRes, isLoading } = useQuery({
    queryKey: ['suppliers', search, statusFilter],
    queryFn: async () => {
      const url = new URL('/api/v1/suppliers', window.location.origin);
      if (search) url.searchParams.append('search', search);
      if (statusFilter) url.searchParams.append('status', statusFilter);

      const res = await fetch(url.toString(), {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const suppliersList = supplierRes?.data || [];

  // 2. Create Supplier Mutation
  const createMutation = useMutation({
    mutationFn: async (values: SupplierFormValues) => {
      const res = await fetch('/api/v1/suppliers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to create supplier');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Supplier created successfully');
      setIsModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 3. Archive Supplier Mutation
  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/suppliers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to archive supplier');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Supplier archived successfully');
    }
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: {
      supplierType: 'COMPANY',
    }
  });

  const columns: IDSDataTableColumn<any>[] = [
    {
      key: 'supplierCode',
      label: 'Supplier Code',
      sortable: true,
      render: (sup) => <span className="font-semibold text-slate-900">{sup.supplierCode}</span>
    },
    {
      key: 'businessName',
      label: 'Business Name',
      sortable: true,
      render: (sup) => sup.businessName
    },
    {
      key: 'supplierType',
      label: 'Type',
      sortable: true,
      render: (sup) => <IDSBadge variant="draft">{sup.supplierType}</IDSBadge>
    },
    {
      key: 'contact',
      label: 'Email / Phone',
      render: (sup) => (
        <div className="text-xs">
          <div>{sup.email || '-'}</div>
          <div className="text-slate-405">{sup.phone || '-'}</div>
        </div>
      )
    },
    {
      key: 'paymentTerms',
      label: 'Payment Terms',
      sortable: true,
      render: (sup) => sup.paymentTerms || 'Not Set'
    },
    {
      key: 'status',
      label: 'Status',
      render: (sup) => (
        <IDSBadge variant={sup.status === 'ACTIVE' ? 'completed' : 'pending'}>
          {sup.status}
        </IDSBadge>
      )
    }
  ];

  const tableActions = [
    {
      label: 'Archive Supplier',
      variant: 'danger' as const,
      onClick: (sup: any) => {
        if (confirm('Are you sure you want to archive this supplier?')) {
          archiveMutation.mutate(sup.id);
        }
      }
    }
  ];

  const onSubmit = (values: SupplierFormValues) => {
    createMutation.mutate(values);
  };

  return (
    <div className="space-y-8 p-6">
      
      {/* Page Header */}
      <IDSPageHeader
        title="Suppliers Master"
        breadcrumbs={['Purchasing', 'Suppliers']}
        actions={
          <IDSButton onClick={() => setIsModalOpen(true)}>
            Add Supplier
          </IDSButton>
        }
      />

      {/* Filter and Search Card */}
      <IDSCard className="p-4">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="w-full md:w-3/4">
            <IDSInput
              placeholder="Search by supplier code, name, email..."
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

      {/* Suppliers List Table */}
      <IDSCard>
        <IDSCardContent className="p-0">
          <IDSDataTable
            columns={columns}
            data={suppliersList}
            actions={tableActions}
            isLoading={isLoading}
          />
        </IDSCardContent>
      </IDSCard>

      {/* Create Supplier Dialog Modal */}
      <IDSModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Supplier Account"
        description="Fill in organizational registry information to setup new supplier account"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <IDSSelect
            label="Supplier Type"
            options={[
              { label: 'Corporate Entity / Company', value: 'COMPANY' },
              { label: 'Individual / Retail Vendor', value: 'INDIVIDUAL' },
            ]}
            {...register('supplierType')}
          />
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Business Name"
              placeholder="Zenith Logistics Services"
              error={errors.businessName?.message}
              {...register('businessName')}
            />
            <IDSInput
              label="Trade / Display Name"
              placeholder="Zenith Logistics"
              error={errors.displayName?.message}
              {...register('displayName')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Email"
              type="email"
              placeholder="info@zenithlogistics.com"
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
          <IDSInput
            label="Payment Terms (Optional)"
            placeholder="Net 30 Days"
            error={errors.paymentTerms?.message}
            {...register('paymentTerms')}
          />
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <IDSButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={createMutation.isPending}>
              Create Supplier
            </IDSButton>
          </div>
        </form>
      </IDSModal>

    </div>
  );
}
