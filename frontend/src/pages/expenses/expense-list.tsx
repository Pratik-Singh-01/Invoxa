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
  IDSPageHeader,
  IDSModal,
  IDSSelect,
  IDSDataTable
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

const expenseFormSchema = z.object({
  description: z.string().min(2, 'Description is required'),
  amount: z.preprocess((val) => Number(val), z.number().min(0.01, 'Amount must be greater than zero')),
  category: z.string().min(2, 'Category is required'),
  date: z.string().min(10, 'Date is required'),
});

type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

const EXPENSE_CATEGORIES = [
  { label: 'Rent', value: 'Rent' },
  { label: 'Utilities', value: 'Utilities' },
  { label: 'Salaries', value: 'Salaries' },
  { label: 'Marketing', value: 'Marketing' },
  { label: 'Travel', value: 'Travel' },
  { label: 'Office Supplies', value: 'Office Supplies' },
  { label: 'Inventory Procurement', value: 'Inventory Procurement' },
  { label: 'Others', value: 'Others' },
];

export default function ExpenseList() {
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // 1. Fetch Expenses List
  const { data: expenseRes, isLoading } = useQuery({
    queryKey: ['expenses', search, categoryFilter],
    queryFn: async () => {
      const url = new URL('/api/v1/expenses', window.location.origin);
      if (search) url.searchParams.append('search', search);
      if (categoryFilter) url.searchParams.append('category', categoryFilter);

      const res = await fetch(url.toString(), {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      return res.json();
    }
  });

  const expensesList = expenseRes?.data || [];

  // 2. Create Expense Mutation
  const createMutation = useMutation({
    mutationFn: async (values: ExpenseFormValues) => {
      const res = await fetch('/api/v1/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Failed to record expense');
      return body;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense recorded successfully');
      setIsModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      toast.error(err.message);
    }
  });

  // 3. Delete Expense Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/expenses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Failed to delete expense');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      toast.success('Expense deleted successfully');
    }
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      category: 'Rent',
    }
  });

  const onSubmit = (values: ExpenseFormValues) => {
    createMutation.mutate(values);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const columns = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (exp: any) => new Date(exp.date).toLocaleDateString('en-IN')
    },
    {
      key: 'description',
      label: 'Description',
      sortable: true,
      render: (exp: any) => <span className="font-semibold text-slate-800 dark:text-slate-200">{exp.description}</span>
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
      render: (exp: any) => (
        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-850 px-2.5 py-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
          {exp.category}
        </span>
      )
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (exp: any) => <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(Number(exp.amount))}</span>
    }
  ];

  const tableActions = [
    {
      label: 'Delete Expense',
      variant: 'danger' as const,
      onClick: (exp: any) => {
        if (confirm('Are you sure you want to delete this expense?')) {
          deleteMutation.mutate(exp.id);
        }
      }
    }
  ];

  return (
    <div className="space-y-8 p-6">
      {/* Page Header */}
      <IDSPageHeader
        title="Business Expenses"
        breadcrumbs={['Finance', 'Expenses']}
        actions={
          <div className="flex gap-2">
            <IDSButton variant="outline" onClick={() => window.history.back()}>
              Back
            </IDSButton>
            <IDSButton onClick={() => setIsModalOpen(true)}>
              Record Expense
            </IDSButton>
          </div>
        }
      />

      {/* Filter and Search Card */}
      <IDSCard className="p-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="w-full md:w-1/3">
            <IDSInput
              placeholder="Search expenses by description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full md:w-1/4">
            <IDSSelect
              options={[{ label: 'All Categories', value: '' }, ...EXPENSE_CATEGORIES]}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            />
          </div>
        </div>
      </IDSCard>

      {/* Expenses Table */}
      <IDSCard>
        <IDSCardContent className="p-0">
          <IDSDataTable
            columns={columns}
            data={expensesList}
            actions={tableActions}
            isLoading={isLoading}
            emptyMessage="No expenses recorded yet."
          />
        </IDSCardContent>
      </IDSCard>

      {/* Record Expense Modal */}
      <IDSModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Business Expense"
        description="Fill out the details below to record a business expense."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <IDSInput
            label="Description"
            placeholder="e.g. Office rent payment"
            error={errors.description?.message}
            {...register('description')}
          />
          <IDSInput
            label="Amount (INR)"
            type="number"
            step="0.01"
            placeholder="e.g. 15000"
            error={errors.amount?.message}
            {...register('amount')}
          />
          <IDSSelect
            label="Category"
            options={EXPENSE_CATEGORIES}
            error={errors.category?.message}
            {...register('category')}
          />
          <IDSInput
            label="Date"
            type="date"
            error={errors.date?.message}
            {...register('date')}
          />
          <div className="flex justify-end space-x-3 pt-4">
            <IDSButton type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </IDSButton>
            <IDSButton type="submit" isLoading={createMutation.isPending}>
              Save Expense
            </IDSButton>
          </div>
        </form>
      </IDSModal>
    </div>
  );
}
