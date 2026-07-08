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

const productFormSchema = z.object({
  sku: z.string().min(2, 'SKU must be at least 2 characters'),
  name: z.string().min(2, 'Product Name is required'),
  description: z.string().optional().or(z.literal('')),
  productType: z.enum(['GOODS', 'SERVICE']),
  hsnCode: z.string().optional().or(z.literal('')),
  price: z.preprocess((val) => Number(val), z.number().min(0, 'Price must be non-negative')),
  barcode: z.string().optional().or(z.literal('')),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function ProductList() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);

  // 1. Fetch Products List
  const { data: productRes, isLoading } = useQuery({
    queryKey: ['products', search, statusFilter],
    queryFn: async () => {
      const url = new URL('/api/v1/products', window.location.origin);
      if (search) url.searchParams.append('search', search);
      if (statusFilter) url.searchParams.append('status', statusFilter);

      const res = await fetch(url.toString(), {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const productsList = productRes?.data || [];

  // 2. Create Product Mutation
  const createMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const res = await fetch('/api/v1/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to create product');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product added successfully');
      setIsModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 3. Archive Product Mutation
  const archiveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to archive product');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Product archived successfully');
    }
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      productType: 'GOODS',
      price: 0,
    }
  });

  const onSubmit = (values: ProductFormValues) => {
    createMutation.mutate(values);
  };

  const columns = [
    { key: 'sku', label: 'SKU', sortable: true },
    { key: 'name', label: 'Product / Service Name', sortable: true },
    { key: 'productType', label: 'Type', render: (prod: any) => <IDSBadge variant="draft">{prod.productType}</IDSBadge> },
    { key: 'hsnCode', label: 'HSN Code' },
    { key: 'price', label: 'Default Price', render: (prod: any) => `₹${Number(prod.prices?.[0]?.amount || 0).toLocaleString()}` },
    { 
      key: 'status', 
      label: 'Status', 
      render: (prod: any) => (
        <IDSBadge variant={prod.status === 'ACTIVE' ? 'completed' : 'pending'}>
          {prod.status}
        </IDSBadge>
      )
    }
  ];

  const tableActions = [
    {
      label: 'Archive',
      onClick: (prod: any) => {
        if (confirm('Are you sure you want to archive this product?')) {
          archiveMutation.mutate(prod.id);
        }
      },
      variant: 'danger' as const
    }
  ];

  const bulkActions = [
    {
      label: 'Archive Selected',
      onClick: (items: any[]) => {
        if (confirm(`Are you sure you want to archive ${items.length} products?`)) {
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
        title="Products & Services Catalog"
        breadcrumbs={['Inventory', 'Products']}
        actions={
          <IDSButton onClick={() => setIsModalOpen(true)}>
            Add Product / Service
          </IDSButton>
        }
      />

      {/* Filter and Search Card */}
      <IDSCard className="p-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="w-full md:w-1/3">
            <IDSInput
              placeholder="Search by SKU, name..."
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

      {/* Products List Table */}
      <IDSCard>
        <IDSCardContent className="p-4">
          <IDSDataTable
            columns={columns}
            data={productsList}
            isLoading={isLoading}
            emptyMessage="No items found matching search filters."
            onRowClick={(prod) => setSelectedProduct(prod)}
            actions={tableActions}
            bulkActions={bulkActions}
          />
        </IDSCardContent>
      </IDSCard>

      {/* Create Product Dialog Modal */}
      <IDSModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Product / Service"
        description="Enter product details, pricing, and barcode identifiers to add to company catalog"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <IDSSelect
            label="Product Type"
            options={[
              { label: 'GOODS (Physical Stock Inventory)', value: 'GOODS' },
              { label: 'SERVICE (Labor, Digital, Non-physical)', value: 'SERVICE' },
            ]}
            {...register('productType')}
          />
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="SKU / Item Identifier"
              placeholder="SKU-LAP-001"
              error={errors.sku?.message}
              {...register('sku')}
            />
            <IDSInput
              label="Product / Service Name"
              placeholder="Business Laptop Latitude"
              error={errors.name?.message}
              {...register('name')}
            />
          </div>
          <IDSInput
            label="Description (Optional)"
            placeholder="Technical details, models, or service description..."
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="grid grid-cols-2 gap-4">
            <IDSInput
              label="Default Selling Price (INR)"
              type="number"
              placeholder="45000"
              error={errors.price?.message}
              {...register('price')}
            />
            <IDSInput
              label="HSN / SAC Code (Optional)"
              placeholder="84713010"
              error={errors.hsnCode?.message}
              {...register('hsnCode')}
            />
          </div>
          <IDSInput
            label="Barcode Identifier (Optional)"
            placeholder="8901234567890"
            error={errors.barcode?.message}
            {...register('barcode')}
          />
          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <IDSButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={createMutation.isPending}>
              Create Product
            </IDSButton>
          </div>
        </form>
      </IDSModal>

      <IDSDrawer
        isOpen={selectedProduct !== null}
        onClose={() => setSelectedProduct(null)}
        title="Product / Service Specs"
      >
        {selectedProduct && (
          <div className="space-y-6">
            <div className="flex items-center space-x-4 border-b border-slate-100 pb-4">
              <div className="h-12 w-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-blue-700 text-sm">
                {selectedProduct.sku?.charAt(0) || 'P'}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">{selectedProduct.name}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">{selectedProduct.sku} | {selectedProduct.productType}</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Description</span>
                <span className="text-slate-700 font-medium block mt-1">{selectedProduct.description || 'No description provided'}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Selling Price</span>
                  <span className="text-slate-800 font-extrabold text-sm block mt-0.5">₹{Number(selectedProduct.prices?.[0]?.amount || 0).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">HSN / SAC Code</span>
                  <span className="text-slate-700 font-medium font-mono block mt-1">{selectedProduct.hsnCode || '-'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Barcode Identifier</span>
                  <span className="text-slate-700 font-medium font-mono block mt-1">{selectedProduct.barcode || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Catalog Status</span>
                  <span className="mt-1 block">
                    <IDSBadge variant={selectedProduct.status === 'ACTIVE' ? 'completed' : 'pending'}>
                      {selectedProduct.status}
                    </IDSBadge>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </IDSDrawer>

    </div>
  );
}
