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
  IDSDataTable
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

const adjustStockSchema = z.object({
  productId: z.string().min(1, 'Product selection is required'),
  adjustmentType: z.enum(['ADD', 'SUBTRACT', 'SET']),
  quantity: z.preprocess((val) => Number(val), z.number().min(0.001, 'Quantity must be greater than zero')),
  reason: z.string().optional().or(z.literal('')),
});

type AdjustStockFormValues = z.infer<typeof adjustStockSchema>;

export default function InventoryList() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 1. Fetch Inventory List
  const { data: inventoryRes, isLoading: isInvLoading } = useQuery({
    queryKey: ['inventory'],
    queryFn: async () => {
      const res = await fetch('/api/v1/inventory', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  // 2. Fetch Products List for select options
  const { data: productsRes } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const res = await fetch('/api/v1/products', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const inventoryList = inventoryRes?.data || [];
  const products = productsRes?.data || [];

  // 3. Adjust Stock Mutation
  const adjustMutation = useMutation({
    mutationFn: async (values: AdjustStockFormValues) => {
      const res = await fetch('/api/v1/inventory/adjustment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to adjust stock');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Stock adjusted successfully');
      setIsModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<AdjustStockFormValues>({
    resolver: zodResolver(adjustStockSchema),
    defaultValues: {
      adjustmentType: 'ADD',
      quantity: 0,
    }
  });

  const onSubmit = (values: AdjustStockFormValues) => {
    adjustMutation.mutate(values);
  };

  const columns = [
    {
      key: 'sku',
      label: 'Product SKU',
      sortable: true,
      render: (item: any) => <span className="font-semibold text-slate-900 dark:text-slate-100">{item.product.sku}</span>
    },
    {
      key: 'name',
      label: 'Product Name',
      sortable: true,
      render: (item: any) => item.product.name
    },
    {
      key: 'productType',
      label: 'Product Type',
      sortable: true,
      render: (item: any) => <IDSBadge variant="draft">{item.product.productType}</IDSBadge>
    },
    {
      key: 'quantity',
      label: 'Current Stock',
      sortable: true,
      render: (item: any) => <span className="font-bold text-slate-800 dark:text-slate-200">{Number(item.quantity).toLocaleString()} units</span>
    },
    {
      key: 'minLevel',
      label: 'Min Threshold',
      sortable: true,
      render: (item: any) => `${Number(item.minLevel).toLocaleString()} units`
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: any) => {
        const isLow = Number(item.quantity) <= Number(item.minLevel);
        return (
          <IDSBadge variant={isLow ? 'rejected' : 'completed'}>
            {isLow ? 'Low Stock Alert' : 'Stock OK'}
          </IDSBadge>
        );
      }
    }
  ];

  return (
    <div className="space-y-8 p-6">
      
      {/* Page Header */}
      <IDSPageHeader
        title="Stock & Inventory Management"
        breadcrumbs={['Inventory', 'Stock Balance']}
        actions={
          <IDSButton onClick={() => setIsModalOpen(true)}>
            Adjust Stock
          </IDSButton>
        }
      />

      {/* Stock List Card */}
      <IDSCard>
        <IDSCardContent className="p-0">
          <IDSDataTable
            columns={columns}
            data={inventoryList}
            isLoading={isInvLoading}
            emptyMessage="No inventory records found. Initialize stock through adjustments."
          />
        </IDSCardContent>
      </IDSCard>

      {/* Adjust Stock Dialog Modal */}
      <IDSModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Inventory Stock Correction"
        description="Select product and specify quantity modifications to adjust stock count"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <IDSSelect
            label="Select Product / Item"
            options={[
              { label: 'Choose item from catalog...', value: '' },
              ...products.map((p: any) => ({ label: `[${p.sku}] ${p.name}`, value: p.id }))
            ]}
            error={errors.productId?.message}
            {...register('productId')}
          />
          
          <div className="grid grid-cols-2 gap-4">
            <IDSSelect
              label="Correction Type"
              options={[
                { label: 'Add Stock (IN)', value: 'ADD' },
                { label: 'Subtract Stock (OUT)', value: 'SUBTRACT' },
                { label: 'Set Balance absolute (SET)', value: 'SET' },
              ]}
              {...register('adjustmentType')}
            />
            <IDSInput
              label="Quantity"
              type="number"
              placeholder="10"
              error={errors.quantity?.message}
              {...register('quantity')}
            />
          </div>

          <IDSInput
            label="Adjustment Reason / Note"
            placeholder="Damaged replacement, sales void, manual check..."
            error={errors.reason?.message}
            {...register('reason')}
          />

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
            <IDSButton type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={adjustMutation.isPending}>
              Apply Correction
            </IDSButton>
          </div>
        </form>
      </IDSModal>

    </div>
  );
}
