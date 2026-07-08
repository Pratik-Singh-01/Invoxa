import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from '@invoxa/ui';
import AuthGuard from './components/auth/auth-guard';
import Login from './pages/auth/login';
import Register from './pages/auth/register';
import CompanyWizard from './pages/company/company-wizard';
import Dashboard from './pages/dashboard/dashboard';
import CustomerList from './pages/customers/customer-list';
import SupplierList from './pages/suppliers/supplier-list';
import ProductList from './pages/products/product-list';
import InventoryList from './pages/inventory/inventory-list';
import QuotationList from './pages/quotations/quotation-list';
import InvoiceList from './pages/invoices/invoice-list';
import PurchaseOrderList from './pages/purchase-orders/purchase-order-list';
import Analytics from './pages/reports/analytics';
import ExpenseList from './pages/expenses/expense-list';
import AiAssistant from './pages/ai/ai-assistant';
import BusinessStudio from './pages/settings/business-studio';

const queryClient = new QueryClient();

import Tour from './components/Tour';
import { useTourStore } from './store/tour/useTourStore';

function AuthenticatedLayout() {
  const isTourOpen = useTourStore((state) => state.isTourOpen);
  const endTour = useTourStore((state) => state.endTour);

  return (
    <AppShell>
      <Outlet />
      <Tour isOpen={isTourOpen} onClose={endTour} />
    </AppShell>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<AuthGuard />}>
            <Route path="/onboarding" element={<CompanyWizard />} />
            <Route element={<AuthenticatedLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/customers" element={<CustomerList />} />
              <Route path="/suppliers" element={<SupplierList />} />
              <Route path="/products" element={<ProductList />} />
              <Route path="/inventory" element={<InventoryList />} />
              <Route path="/quotations" element={<QuotationList />} />
              <Route path="/invoices" element={<InvoiceList />} />
              <Route path="/purchase-orders" element={<PurchaseOrderList />} />
              <Route path="/expenses" element={<ExpenseList />} />
              <Route path="/ai" element={<AiAssistant />} />
              <Route path="/reports" element={<Analytics />} />
              <Route path="/settings" element={<BusinessStudio />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
