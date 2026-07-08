import React, { useState, useEffect, useRef, useMemo } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  Search, Bell, ChevronLeft, ChevronRight, LayoutDashboard,
  Users, ShoppingCart, Package, CreditCard, BarChart3, Settings,
  LogOut, Sparkles, Send, Trash2, X, Maximize2, Minimize2,
  Copy, FileText, Receipt, Menu, ArrowUpRight, Sun, Moon
} from 'lucide-react';

// CSS class merger utility
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// -------------------------------------------------------------
// IDSButton Component
// -------------------------------------------------------------
export interface IDSButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success' | 'warning';
  isLoading?: boolean;
}

export const IDSButton = React.forwardRef<HTMLButtonElement, IDSButtonProps>(
  ({ className, variant = 'primary', isLoading, children, disabled, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg text-sm px-4 py-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';
    
    const variants = {
      primary: 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500',
      secondary: 'bg-slate-100 hover:bg-slate-200 text-slate-900 focus:ring-slate-500 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100',
      outline: 'border border-slate-300 hover:bg-slate-50 text-slate-700 focus:ring-blue-500 dark:border-slate-700 dark:hover:bg-slate-800 dark:text-slate-300',
      ghost: 'hover:bg-slate-50 text-slate-600 focus:ring-slate-500 dark:hover:bg-slate-800 dark:text-slate-400',
      danger: 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500',
      success: 'bg-green-600 hover:bg-green-700 text-white focus:ring-green-500',
      warning: 'bg-amber-500 hover:bg-amber-600 text-white focus:ring-amber-500'
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], className)}
        {...props}
      >
        {isLoading && (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
IDSButton.displayName = 'IDSButton';

// -------------------------------------------------------------
// IDSInput Component
// -------------------------------------------------------------
export interface IDSInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
}

export const IDSInput = React.forwardRef<HTMLInputElement, IDSInputProps>(
  ({ className, error, label, type = 'text', ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>}
        <input
          ref={ref}
          type={type}
          className={cn(
            'flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder-slate-400 text-slate-900 dark:text-white dark:bg-slate-900 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-red-500 focus:ring-red-500 focus:border-red-500',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }
);
IDSInput.displayName = 'IDSInput';

// -------------------------------------------------------------
// IDSSelect Component
// -------------------------------------------------------------
export interface IDSSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  label?: string;
  options: { label: string; value: string }[];
}

export const IDSSelect = React.forwardRef<HTMLSelectElement, IDSSelectProps>(
  ({ className, error, label, options, ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>}
        <select
          ref={ref}
          className={cn(
            'flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:text-white dark:bg-slate-900 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50',
            error && 'border-red-500 focus:ring-red-500 focus:border-red-500',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="dark:bg-slate-900 dark:text-white">
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }
);
IDSSelect.displayName = 'IDSSelect';

// -------------------------------------------------------------
// IDSCard Component
// -------------------------------------------------------------
export const IDSCard = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden', className)} {...props}>
    {children}
  </div>
);
IDSCard.displayName = 'IDSCard';

export const IDSCardHeader = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 p-6 border-b border-slate-100 dark:border-slate-800', className)} {...props}>
    {children}
  </div>
);
IDSCardHeader.displayName = 'IDSCardHeader';

export const IDSCardContent = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('p-6', className)} {...props}>
    {children}
  </div>
);
IDSCardContent.displayName = 'IDSCardContent';

export const IDSCardFooter = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-center p-6 pt-0 border-t border-slate-100 dark:border-slate-800 mt-6', className)} {...props}>
    {children}
  </div>
);
IDSCardFooter.displayName = 'IDSCardFooter';

// -------------------------------------------------------------
// IDSMetric Component
// -------------------------------------------------------------
export interface IDSMetricProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  change?: string | number;
  changeType?: 'positive' | 'negative' | 'neutral';
}

export const IDSMetric = ({ label, value, change, changeType = 'neutral', className, ...props }: IDSMetricProps) => {
  const changeColors = {
    positive: 'text-green-600 bg-green-50 dark:text-green-400 dark:bg-green-950/30',
    negative: 'text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-950/30',
    neutral: 'text-slate-600 bg-slate-50 dark:text-slate-400 dark:bg-slate-800',
  };

  return (
    <IDSCard className={cn('p-6', className)} {...props}>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <div className="mt-2 flex items-baseline justify-between">
        <span className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{value}</span>
        {change && (
          <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', changeColors[changeType])}>
            {change}
          </span>
        )}
      </div>
    </IDSCard>
  );
};
IDSMetric.displayName = 'IDSMetric';

// -------------------------------------------------------------
// IDSTable Components
// -------------------------------------------------------------
export const IDSTable = ({ className, children, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
  <div className="w-full overflow-auto">
    <table className={cn('w-full caption-bottom text-sm', className)} {...props}>
      {children}
    </table>
  </div>
);
IDSTable.displayName = 'IDSTable';

export const IDSTableHeader = ({ className, children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={cn('[&_tr]:border-b bg-slate-50 dark:bg-slate-800/50', className)} {...props}>
    {children}
  </thead>
);
IDSTableHeader.displayName = 'IDSTableHeader';

export const IDSTableBody = ({ className, children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props}>
    {children}
  </tbody>
);
IDSTableBody.displayName = 'IDSTableBody';

export const IDSTableRow = ({ className, children, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn('border-b border-slate-200 dark:border-slate-800 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/30 data-[state=selected]:bg-slate-50 dark:data-[state=selected]:bg-slate-800', className)} {...props}>
    {children}
  </tr>
);
IDSTableRow.displayName = 'IDSTableRow';

export const IDSTableHead = ({ className, children, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={cn('h-12 px-4 text-left align-middle font-medium text-slate-500 dark:text-slate-400 [&:has([role=checkbox])]:pr-0', className)} {...props}>
    {children}
  </th>
);
IDSTableHead.displayName = 'IDSTableHead';

export const IDSTableCell = ({ className, children, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn('p-4 align-middle [&:has([role=checkbox])]:pr-0', className)} {...props}>
    {children}
  </td>
);
IDSTableCell.displayName = 'IDSTableCell';

// -------------------------------------------------------------
// IDSModal Component
// -------------------------------------------------------------
export interface IDSModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

export const IDSModal = ({ isOpen, onClose, title, description, children }: IDSModalProps) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <IDSCardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
            {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>}
          </div>
          <button onClick={onClose} className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </IDSCardHeader>
        <IDSCardContent className="py-6">{children}</IDSCardContent>
      </div>
    </div>
  );
};
IDSModal.displayName = 'IDSModal';

// -------------------------------------------------------------
// IDSDrawer Component
// -------------------------------------------------------------
export interface IDSDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const IDSDrawer = ({ isOpen, onClose, title, children }: IDSDrawerProps) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
      <div className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-xl flex flex-col animate-in slide-in-from-right duration-200 text-slate-900 dark:text-white">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-all">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};
IDSDrawer.displayName = 'IDSDrawer';

// -------------------------------------------------------------
// IDSTimeline Component
// -------------------------------------------------------------
export interface IDSTimelineItem {
  id: string;
  event: string;
  user: string;
  timestamp: string;
  details?: string;
}

export const IDSTimeline = ({ items }: { items: IDSTimelineItem[] }) => {
  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {items.map((item, itemIdx) => (
          <li key={item.id}>
            <div className="relative pb-8">
              {itemIdx !== items.length - 1 ? (
                <span className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
              ) : null}
              <div className="relative flex space-x-3">
                <div>
                  <span className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center ring-8 ring-white">
                    <div className="h-2 w-2 rounded-full bg-blue-600" />
                  </span>
                </div>
                <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                  <div>
                    <p className="text-sm text-slate-800">
                      {item.event}{' '}
                      <span className="font-medium text-slate-900">by {item.user}</span>
                    </p>
                    {item.details && <p className="mt-1 text-xs text-slate-500">{item.details}</p>}
                  </div>
                  <div className="text-right text-xs whitespace-nowrap text-slate-400">
                    <time>{item.timestamp}</time>
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};
IDSTimeline.displayName = 'IDSTimeline';

// -------------------------------------------------------------
// IDSComment Component
// -------------------------------------------------------------
export interface IDSCommentItem {
  id: string;
  author: string;
  avatarUrl?: string;
  comment: string;
  timestamp: string;
}

export const IDSComment = ({ author, comment, timestamp }: IDSCommentItem) => {
  return (
    <div className="flex space-x-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex-1 space-y-1">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">{author}</h3>
          <p className="text-xs text-slate-400">{timestamp}</p>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">{comment}</p>
      </div>
    </div>
  );
};
IDSComment.displayName = 'IDSComment';

// -------------------------------------------------------------
// IDSUploader Component
// -------------------------------------------------------------
export interface IDSUploaderProps {
  label: string;
  onFileSelect: (file: File) => void;
  accept?: string;
}

export const IDSUploader = ({ label, onFileSelect, accept }: IDSUploaderProps) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onFileSelect(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors',
        isDragOver ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 hover:border-blue-400 bg-white'
      )}
    >
      <input type="file" accept={accept} onChange={handleFileChange} className="hidden" id="file-uploader" />
      <label htmlFor="file-uploader" className="cursor-pointer space-y-2 block">
        <svg className="mx-auto h-10 w-10 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="block text-sm font-semibold text-slate-900">{label}</span>
        <span className="block text-xs text-slate-400">Drag & drop your files or click to browse</span>
      </label>
    </div>
  );
};
IDSUploader.displayName = 'IDSUploader';

// -------------------------------------------------------------
// IDSPageHeader Component
// -------------------------------------------------------------
export interface IDSPageHeaderProps {
  title: string;
  breadcrumbs?: string[];
  actions?: React.ReactNode;
}

export const IDSPageHeader = ({ title, breadcrumbs, actions }: IDSPageHeaderProps) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-5 border-b border-slate-200 dark:border-slate-800">
      <div className="space-y-1">
        {breadcrumbs && (
          <nav className="flex space-x-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb}>
                <span>{crumb}</span>
                {idx !== breadcrumbs.length - 1 && <span>/</span>}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
      </div>
      {actions && <div className="mt-4 md:mt-0 flex space-x-3">{actions}</div>}
    </div>
  );
};
IDSPageHeader.displayName = 'IDSPageHeader';

// -------------------------------------------------------------
// IDSBadge Component
// -------------------------------------------------------------
export interface IDSBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'draft' | 'pending' | 'approved' | 'completed' | 'rejected' | 'cancelled' | 'archived';
}

export const IDSBadge = ({ className, variant = 'draft', children, ...props }: IDSBadgeProps) => {
  const baseStyles = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold';
  
  const variants = {
    draft: 'bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-slate-200',
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    approved: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300',
    completed: 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300',
    cancelled: 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300',
    archived: 'bg-slate-100 text-slate-800 dark:bg-slate-850 dark:text-slate-300'
  };

  return (
    <span className={cn(baseStyles, variants[variant], className)} {...props}>
      {children}
    </span>
  );
};
IDSBadge.displayName = 'IDSBadge';

// -------------------------------------------------------------
// Invoxa Design System (IDS) SaaS Layout & Navigation Elements
// -------------------------------------------------------------

export const useCompanyBranding = () => {
  const token = localStorage.getItem('invoxa_access_token');
  return useQuery({
    queryKey: ['company-branding-global'],
    queryFn: async () => {
      if (!token) return null;
      const res = await fetch('/api/v1/company', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data;
    },
    enabled: !!token,
    staleTime: 5 * 60 * 1000
  });
};

export interface AppShellProps {
  children: React.ReactNode;
  activePath?: string;
}

export function getSystemTheme(): 'light' | 'dark' {
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyTheme(theme: 'light' | 'dark' | 'system') {
  const isDark = theme === 'dark' || (theme === 'system' && getSystemTheme() === 'dark');
  document.documentElement.classList.toggle('dark', isDark);
}

export const AppShell = ({ children, activePath }: AppShellProps) => {
  const { data: company } = useCompanyBranding();
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('invoxa_theme') as any) || 'light';
  });
  
  useEffect(() => {
    if (company?.branding?.primaryColor) {
      document.documentElement.style.setProperty('--primary-color', company.branding.primaryColor);
    } else {
      document.documentElement.style.setProperty('--primary-color', '#2563EB');
    }
    if (company?.branding?.logoUrl) {
      localStorage.setItem('invoxa_last_logo', company.branding.logoUrl);
    }
    if (company?.branding?.stampUrl) {
      localStorage.setItem('invoxa_last_stamp', company.branding.stampUrl);
    }
  }, [company]);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem('invoxa_theme', theme);

    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.theme) {
        setTheme(customEvent.detail.theme);
      }
    };
    window.addEventListener('invoxa-theme-change', handleThemeChange);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (theme === 'system') {
        applyTheme('system');
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);

    return () => {
      window.removeEventListener('invoxa-theme-change', handleThemeChange);
      mediaQuery.removeEventListener('change', handleSystemThemeChange);
    };
  }, [theme]);

  return (
    <div className="flex h-screen bg-[#F8FAFC] dark:bg-slate-950 font-sans antialiased text-[#111827] dark:text-slate-100 transition-colors duration-200">
      <Sidebar activePath={activePath} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto px-8 py-6 max-w-[1440px] mx-auto w-full space-y-6">
          {children}
        </main>
      </div>
      <AIChatPanel />
    </div>
  );
};

export interface SidebarProps {
  activePath?: string;
}

export const Sidebar = ({ activePath }: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const currentPath = activePath || location.pathname;
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('invoxa_sidebar_collapsed') === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const { data: company } = useCompanyBranding();

  useEffect(() => {
    const handleToggle = () => setMobileOpen(prev => !prev);
    window.addEventListener('toggle-mobile-sidebar', handleToggle);
    return () => window.removeEventListener('toggle-mobile-sidebar', handleToggle);
  }, []);

  const toggleCollapse = () => {
    const newState = !collapsed;
    setCollapsed(newState);
    localStorage.setItem('invoxa_sidebar_collapsed', String(newState));
  };

  const handleLogout = () => {
    localStorage.removeItem('invoxa_user');
    localStorage.removeItem('invoxa_access_token');
    localStorage.removeItem('invoxa_refresh_token');
    queryClient.clear();
    navigate('/login');
  };

  const menuGroups = [
    {
      title: 'Main',
      items: [
        { name: 'Dashboard', path: '/', icon: LayoutDashboard }
      ]
    },
    {
      title: 'Sales',
      items: [
        { name: 'Customers', path: '/customers', icon: Users },
        { name: 'Quotations', path: '/quotations', icon: FileText },
        { name: 'Invoices', path: '/invoices', icon: Receipt }
      ]
    },
    {
      title: 'Inventory',
      items: [
        { name: 'Products', path: '/products', icon: Package },
        { name: 'Stock Adjustments', path: '/inventory', icon: Settings }
      ]
    },
    {
      title: 'Purchasing',
      items: [
        { name: 'Suppliers', path: '/suppliers', icon: Users },
        { name: 'Purchase Orders', path: '/purchase-orders', icon: ShoppingCart }
      ]
    },
    {
      title: 'Finance',
      items: [
        { name: 'Expenses', path: '/expenses', icon: CreditCard }
      ]
    },
    {
      title: 'Business Studio',
      items: [
        { name: 'Business Studio', path: '/settings', icon: Settings }
      ]
    },
    {
      title: 'Analytics',
      items: [
        { name: 'Reports & Analytics', path: '/reports', icon: BarChart3 }
      ]
    },
    {
      title: 'AI Assistant',
      items: [
        { name: 'AI Assistant', path: '/ai', icon: Sparkles }
      ]
    }
  ];

  const filteredGroups = menuGroups.map(group => {
    const matchedItems = group.items.filter(item => 
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    return { ...group, items: matchedItems };
  }).filter(group => group.items.length > 0);

  const companyName = company?.businessName || 'Invoxa';

  return (
    <>
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 z-30 md:hidden backdrop-blur-sm transition-all duration-300"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={cn(
        "h-full bg-white dark:bg-slate-900 border-r border-[#E5E7EB] dark:border-slate-800 flex flex-col justify-between transition-all duration-300 shrink-0",
        "fixed inset-y-0 left-0 z-40 md:static md:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        collapsed ? "w-16" : "w-64"
      )}>
        <div className="flex flex-col flex-1 overflow-y-auto">
          <div className={cn(
            "flex items-center px-4 py-5 border-b border-[#E5E7EB] dark:border-slate-800",
            collapsed ? "justify-center" : "space-x-3"
          )}>
            <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shrink-0 overflow-hidden shadow-sm">
              {company?.branding?.logoUrl ? (
                <img src={company.branding.logoUrl} alt="logo" className="h-full w-full object-cover" />
              ) : (
                companyName.charAt(0)
              )}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate leading-none">{companyName}</h2>
                {company?.branding?.companyMotto && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">{company.branding.companyMotto}</p>
                )}
              </div>
            )}
          </div>
 
          {!collapsed && (
            <div className="px-4 py-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search menu..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                />
              </div>
            </div>
          )}
 
          <nav className="flex-1 px-3 py-3 space-y-4">
            {filteredGroups.map((group, idx) => (
              <div key={idx} className="space-y-1">
                {!collapsed && (
                  <span className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                    {group.title}
                  </span>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPath === item.path || (item.path !== '/' && currentPath.startsWith(item.path));
                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        navigate(item.path);
                        setMobileOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 group relative",
                        isActive 
                          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold" 
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50/70 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100"
                      )}
                    >
                      <Icon className={cn(
                        "h-4 w-4 shrink-0 transition-colors duration-200",
                        isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600",
                        !collapsed && "mr-3"
                      )} />
                      {!collapsed && <span className="truncate">{item.name}</span>}
                      {isActive && !collapsed && (
                        <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-blue-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-[#E5E7EB] dark:border-slate-800 space-y-1">
          <button
            onClick={toggleCollapse}
            className="w-full hidden md:flex items-center justify-center py-2 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-350 rounded-xl transition-all"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>

          <button
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all",
              collapsed ? "justify-center" : ""
            )}
          >
            <LogOut className={cn("h-4 w-4 shrink-0", !collapsed && "mr-3")} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export const Topbar = () => {
  const { data: company } = useCompanyBranding();
  const storedUser = localStorage.getItem('invoxa_user');
  const user = storedUser ? JSON.parse(storedUser) : null;
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [currTheme, setCurrTheme] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('invoxa_theme') as any) || 'light';
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.theme) {
        setCurrTheme(customEvent.detail.theme);
      }
    };
    window.addEventListener('invoxa-theme-change', handleThemeChange);
    return () => window.removeEventListener('invoxa-theme-change', handleThemeChange);
  }, []);

  const toggleThemeMode = () => {
    const nextTheme = currTheme === 'dark' ? 'light' : 'dark';
    setCurrTheme(nextTheme);
    window.dispatchEvent(new CustomEvent('invoxa-theme-change', { detail: { theme: nextTheme } }));
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(handler);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults(null);
      setIsOpen(false);
      return;
    }

    const fetchResults = async () => {
      setIsLoading(true);
      setIsOpen(true);
      try {
        const token = localStorage.getItem('invoxa_access_token');
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(debouncedQuery)}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          const body = await res.json();
          setResults(body.data);
          setSelectedIndex(-1);
        }
      } catch (err) {
        console.error('Error fetching search results:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
  }, [debouncedQuery]);

  const token = localStorage.getItem('invoxa_access_token');
  const { data: notifRes, refetch: refetchNotifs } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      if (!token) return { data: [] };
      const res = await fetch('/api/v1/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return res.json();
    },
    enabled: !!token,
    refetchInterval: 15000
  });

  const notifications = notifRes?.data || [];
  const unreadCount = notifications.filter((n: any) => !n.isRead).length;

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await fetch('/api/v1/notifications/read-all', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      refetchNotifs();
    }
  });

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const getFlatItems = () => {
    if (!results) return [];
    const items: { type: string; id: string; title: string; subtitle?: string; url: string }[] = [];
    
    if (results.products?.length) {
      results.products.forEach((p: any) => {
        items.push({ type: 'Products', id: p.id, title: p.name, subtitle: `SKU: ${p.sku}`, url: '/products' });
      });
    }
    if (results.customers?.length) {
      results.customers.forEach((c: any) => {
        items.push({ type: 'Customers', id: c.id, title: c.businessName, subtitle: `Code: ${c.customerCode}`, url: '/customers' });
      });
    }
    if (results.suppliers?.length) {
      results.suppliers.forEach((s: any) => {
        items.push({ type: 'Suppliers', id: s.id, title: s.businessName, subtitle: `Code: ${s.supplierCode}`, url: '/suppliers' });
      });
    }
    if (results.invoices?.length) {
      results.invoices.forEach((i: any) => {
        items.push({ type: 'Invoices', id: i.id, title: i.invoiceNumber, subtitle: i.customer?.businessName || '', url: '/invoices' });
      });
    }
    if (results.quotations?.length) {
      results.quotations.forEach((q: any) => {
        items.push({ type: 'Quotations', id: q.id, title: q.quotationNumber, subtitle: q.customer?.businessName || '', url: '/quotations' });
      });
    }
    if (results.purchaseOrders?.length) {
      results.purchaseOrders.forEach((po: any) => {
        items.push({ type: 'Purchase Orders', id: po.id, title: po.poNumber, subtitle: po.supplier?.businessName || '', url: '/purchase-orders' });
      });
    }
    
    return items;
  };

  const flatItems = getFlatItems();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < flatItems.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > -1 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems.length > 0) {
        const itemToOpen = selectedIndex >= 0 ? flatItems[selectedIndex] : flatItems[0];
        navigate(itemToOpen.url);
        setIsOpen(false);
        setQuery('');
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSelectedIndex(-1);
    }
  };

  const handleItemClick = (url: string) => {
    navigate(url);
    setIsOpen(false);
    setQuery('');
  };

  const hasAnyResults = () => {
    if (!results) return false;
    return (
      (results.products?.length || 0) +
      (results.customers?.length || 0) +
      (results.suppliers?.length || 0) +
      (results.invoices?.length || 0) +
      (results.quotations?.length || 0) +
      (results.purchaseOrders?.length || 0)
    ) > 0;
  };

  const highlightText = (text: string, q: string) => {
    if (!q) return <span>{text}</span>;
    const parts = text.split(new RegExp(`(${q})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) => 
          part.toLowerCase() === q.toLowerCase() 
            ? <mark key={i} className="bg-yellow-100 font-semibold text-slate-900 px-0.5 rounded">{part}</mark> 
            : part
        )}
      </span>
    );
  };

  const getCategoryIcon = (type: string) => {
    switch (type) {
      case 'Products': return <Package className="h-3.5 w-3.5 mr-2 text-slate-400" />;
      case 'Customers': return <Users className="h-3.5 w-3.5 mr-2 text-slate-400" />;
      case 'Suppliers': return <ShoppingCart className="h-3.5 w-3.5 mr-2 text-slate-400" />;
      case 'Invoices': return <Receipt className="h-3.5 w-3.5 mr-2 text-slate-400" />;
      default: return <FileText className="h-3.5 w-3.5 mr-2 text-slate-400" />;
    }
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between px-8 shrink-0 relative">
      <div className="flex items-center space-x-4 max-w-md w-full" ref={searchRef}>
        <button 
          onClick={() => window.dispatchEvent(new Event('toggle-mobile-sidebar'))}
          className="p-2 -ml-2 text-slate-500 hover:text-slate-600 dark:text-slate-400 md:hidden rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative w-full">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Global search (invoices, products, customers)..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => {
              if (query.trim()) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
          />

          {isOpen && (query.trim() !== '') && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-xl max-h-[400px] overflow-y-auto z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-150">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-500 flex flex-col items-center justify-center space-y-2">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <span>Searching database...</span>
                </div>
              ) : !hasAnyResults() ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No results found for &ldquo;{debouncedQuery}&rdquo;
                </div>
              ) : (
                <div className="space-y-4">
                  {results.products?.length > 0 && (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Products</div>
                      <div className="space-y-0.5 mt-1">
                        {results.products.map((p: any) => {
                          const idx = flatItems.findIndex(item => item.type === 'Products' && item.id === p.id);
                          const isSelected = idx === selectedIndex;
                          return (
                            <button
                              key={p.id}
                              onClick={() => handleItemClick('/products')}
                              className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-all border ${
                                isSelected ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-400 font-semibold' : 'bg-transparent border-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center">
                                {getCategoryIcon('Products')}
                                <span>{highlightText(p.name, query)}</span>
                              </div>
                              <span className="text-[10px] text-slate-400">{highlightText(p.sku, query)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {results.customers?.length > 0 && (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customers</div>
                      <div className="space-y-0.5 mt-1">
                        {results.customers.map((c: any) => {
                          const idx = flatItems.findIndex(item => item.type === 'Customers' && item.id === c.id);
                          const isSelected = idx === selectedIndex;
                          return (
                            <button
                              key={c.id}
                              onClick={() => handleItemClick('/customers')}
                              className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-all border ${
                                isSelected ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-400 font-semibold' : 'bg-transparent border-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center">
                                {getCategoryIcon('Customers')}
                                <span>{highlightText(c.businessName, query)}</span>
                              </div>
                              <span className="text-[10px] text-slate-400">{highlightText(c.customerCode, query)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {results.suppliers?.length > 0 && (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suppliers</div>
                      <div className="space-y-0.5 mt-1">
                        {results.suppliers.map((s: any) => {
                          const idx = flatItems.findIndex(item => item.type === 'Suppliers' && item.id === s.id);
                          const isSelected = idx === selectedIndex;
                          return (
                            <button
                              key={s.id}
                              onClick={() => handleItemClick('/suppliers')}
                              className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-all border ${
                                isSelected ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-400 font-semibold' : 'bg-transparent border-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center">
                                {getCategoryIcon('Suppliers')}
                                <span>{highlightText(s.businessName, query)}</span>
                              </div>
                              <span className="text-[10px] text-slate-400">{highlightText(s.supplierCode, query)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {results.invoices?.length > 0 && (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Invoices</div>
                      <div className="space-y-0.5 mt-1">
                        {results.invoices.map((i: any) => {
                          const idx = flatItems.findIndex(item => item.type === 'Invoices' && item.id === i.id);
                          const isSelected = idx === selectedIndex;
                          return (
                            <button
                              key={i.id}
                              onClick={() => handleItemClick('/invoices')}
                              className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-all border ${
                                isSelected ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-400 font-semibold' : 'bg-transparent border-transparent text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center">
                                {getCategoryIcon('Invoices')}
                                <span>{highlightText(i.invoiceNumber, query)}</span>
                              </div>
                              <span className="text-[10px] text-slate-400">{highlightText(i.customer?.businessName || '', query)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {company?.branding?.logoUrl && (
          <img 
            src={company.branding.logoUrl} 
            alt="Company Logo" 
            className="h-8 max-w-[120px] object-contain hidden md:block border border-slate-100 dark:border-slate-700 rounded-lg p-1 bg-white dark:bg-slate-800 shadow-sm mr-2" 
          />
        )}
        <button
          onClick={toggleThemeMode}
          className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all font-medium"
          title={`Switch to ${currTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {currTheme === 'dark' ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-slate-500" />}
        </button>
        <button 
          onClick={() => setDrawerOpen(true)}
          className="relative p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all font-medium"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-4 w-4 flex items-center justify-center rounded-full bg-rose-500 text-[8px] font-bold text-white shadow-sm animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>

        <div 
          onClick={() => navigate('/settings')}
          className="flex items-center space-x-3 cursor-pointer p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
        >
          <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center border border-slate-300 dark:border-slate-600">
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-semibold text-slate-800 dark:text-white leading-none">{user?.fullName || 'User'}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 capitalize leading-none">{user?.role || 'administrator'}</p>
          </div>
        </div>
      </div>

      {drawerOpen && (
        <>
          <div 
            className="fixed inset-0 bg-slate-900/30 z-50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed top-0 right-0 h-full w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 z-50 p-6 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300">
            <div className="flex flex-col flex-1 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Bell className="h-4 w-4 text-blue-600" /> Notifications
                </h3>
                <button 
                  onClick={() => setDrawerOpen(false)}
                  className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex-1 space-y-3">
                {notifications.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
                    <Bell className="h-8 w-8 mx-auto opacity-30" />
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notif: any) => (
                    <div 
                      key={notif.id} 
                      className={cn(
                        "p-3 rounded-2xl border transition-all text-xs",
                        notif.isRead 
                          ? "bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400" 
                          : "bg-blue-50/40 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900 text-slate-700 dark:text-slate-200 font-medium"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 dark:text-white">{notif.title}</span>
                        {!notif.isRead && (
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-ping" />
                        )}
                      </div>
                      <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">{notif.message}</p>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 block mt-2">
                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {unreadCount > 0 && (
              <button 
                onClick={() => markAllReadMutation.mutate()}
                className="w-full mt-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
              >
                Mark All Read
              </button>
            )}
          </div>
        </>
      )}
    </header>
  );
};

export interface MetricCardProps {
  label: string;
  value: string;
  change?: string;
  changeType?: 'increase' | 'decrease' | 'neutral';
  subtitle?: string;
  onClick?: () => void;
}

export const MetricCard = ({ label, value, change, changeType, subtitle, onClick }: MetricCardProps) => {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-5 shadow-sm transition-all duration-300 select-none group relative",
        onClick ? "cursor-pointer hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md hover:scale-[1.02]" : "hover:shadow-md"
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{label}</p>
        {onClick && <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600 transition-colors group-hover:text-blue-500" />}
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{value}</h3>
        {change && (
          <span className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
            changeType === 'increase' ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400" :
            changeType === 'decrease' ? "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400" :
            "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          )}>
            {change}
          </span>
        )}
      </div>
      {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-none">{subtitle}</p>}
    </div>
  );
};

export interface DataTableProps<T> {
  columns: { key: keyof T | string; label: string; render?: (item: T) => React.ReactNode }[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
}

export function DataTable<T>({ columns, data, isLoading, emptyMessage = 'No items found' }: DataTableProps<T>) {
  if (isLoading) {
    return <LoadingSkeleton rows={5} cols={columns.length} />;
  }

  if (!data || data.length === 0) {
    return <EmptyState title={emptyMessage} description="There are no items matching this criteria." />;
  }

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
              {columns.map((col, idx) => (
                <th key={idx} className="px-6 py-4 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
            {data.map((item, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {col.render ? col.render(item) : (item[col.key as keyof T] as any)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export interface StatusBadgeProps {
  status: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}

export const StatusBadge = ({ status, variant = 'neutral' }: StatusBadgeProps) => {
  const colorMap = {
    success: 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800',
    warning: 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
    danger: 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800',
    info: 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
    neutral: 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
  };

  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border capitalize",
      colorMap[variant]
    )}>
      {status}
    </span>
  );
};

export interface SearchBarProps extends React.InputHTMLAttributes<HTMLInputElement> {}
export const SearchBar = ({ className, ...props }: SearchBarProps) => {
  return (
    <div className="relative w-full max-w-sm">
      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
      <input
        type="text"
        className={cn(
          "w-full bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl pl-9 pr-4 py-2 text-xs placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all",
          className
        )}
        {...props}
      />
    </div>
  );
};

export interface FilterBarProps {
  children: React.ReactNode;
}
export const FilterBar = ({ children }: FilterBarProps) => {
  return (
    <div className="flex flex-wrap gap-3 items-center bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 p-4 rounded-2xl shadow-sm w-full">
      {children}
    </div>
  );
};

export interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}
export const FormSection = ({ title, description, children }: FormSectionProps) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6 border-t border-[#E5E7EB] dark:border-slate-800">
      <div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white">{title}</h3>
        {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{description}</p>}
      </div>
      <div className="lg:col-span-2 space-y-4 max-w-2xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        {children}
      </div>
    </div>
  );
};

export interface EmptyStateProps {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}
export const EmptyState = ({ title, description, actionText, onAction }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl min-h-[300px] w-full">
      <Package className="h-10 w-10 text-slate-400 dark:text-slate-500 mb-3" />
      <h3 className="text-sm font-bold text-slate-800 dark:text-white">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs leading-relaxed">{description}</p>
      {actionText && onAction && (
        <IDSButton onClick={onAction} className="mt-4 text-xs font-semibold">
          {actionText}
        </IDSButton>
      )}
    </div>
  );
};

export interface LoadingSkeletonProps {
  rows?: number;
  cols?: number;
}
export const LoadingSkeleton = ({ rows = 3, cols = 4 }: LoadingSkeletonProps) => {
  return (
    <div className="w-full space-y-4 bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 p-6 rounded-2xl animate-pulse">
      <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded-lg w-1/4 mb-6" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid grid-cols-12 gap-4">
            {Array.from({ length: cols }).map((_, cIdx) => (
              <div 
                key={cIdx} 
                className={cn(
                  "h-3 bg-slate-100 dark:bg-slate-800 rounded-lg",
                  cIdx % 2 === 0 ? "col-span-3" : "col-span-2"
                )} 
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}
export const ConfirmDialog = ({
  isOpen,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel
}: ConfirmDialogProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-slate-800 dark:text-white">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
        <div className="flex justify-end space-x-3 pt-2">
          <IDSButton variant="outline" onClick={onCancel} className="text-xs">
            {cancelText}
          </IDSButton>
          <IDSButton variant="danger" onClick={onConfirm} className="text-xs font-semibold">
            {confirmText}
          </IDSButton>
        </div>
      </div>
    </div>
  );
};

export const AIChatPanel = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const token = localStorage.getItem('invoxa_access_token');
  const queryClient = useQueryClient();

  const { data: historyRes, isLoading } = useQuery({
    queryKey: ['chat-history'],
    queryFn: async () => {
      if (!token) return [];
      const res = await fetch('/api/v1/ai/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return [];
      const json = await res.json();
      return json?.data || [];
    },
    enabled: isOpen && !!token
  });

  const chatMessages = historyRes || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !minimized) {
      scrollToBottom();
    }
  }, [chatMessages, isOpen, minimized]);

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      const res = await fetch('/api/v1/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to chat');
      return data;
    },
    onMutate: async (newText) => {
      await queryClient.cancelQueries({ queryKey: ['chat-history'] });
      const previous = queryClient.getQueryData(['chat-history']);
      
      queryClient.setQueryData(['chat-history'], (old: any) => [
        ...(old || []),
        { id: 'temp-user', role: 'user', text: newText, createdAt: new Date().toISOString() },
        { id: 'temp-loading', role: 'model', text: 'Typing...', createdAt: new Date().toISOString(), isLoading: true }
      ]);
      return { previous };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat-history'] });
    },
    onError: (_err, _newText, context: any) => {
      queryClient.setQueryData(['chat-history'], context.previous);
    }
  });

  const clearChatMutation = useMutation({
    mutationFn: async () => {
      await fetch('/api/v1/ai/history', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    },
    onSuccess: () => {
      queryClient.setQueryData(['chat-history'], []);
    }
  });

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!message.trim() || sendMessageMutation.isPending) return;
    const txt = message;
    setMessage('');
    sendMessageMutation.mutate(txt);
  };

  const handlePromptClick = (promptText: string) => {
    if (sendMessageMutation.isPending) return;
    sendMessageMutation.mutate(promptText);
  };

  useEffect(() => {
    const handleOpenAi = (e: Event) => {
      setIsOpen(true);
      setMinimized(false);
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.prompt) {
        sendMessageMutation.mutate(customEvent.detail.prompt);
      }
    };
    window.addEventListener('open-invoxa-ai', handleOpenAi);
    return () => window.removeEventListener('open-invoxa-ai', handleOpenAi);
  }, []);

  const suggestedPrompts = [
    "Summarize today's sales",
    "Generate invoice description",
    "Explain GST",
    "Find low stock products",
    "Help me use Invoxa"
  ];

  if (!token) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-100"
          title="Ask Invoxa AI"
        >
          <Sparkles className="h-6 w-6 group-hover:rotate-12 transition-transform duration-300" />
        </button>
      )}

      {isOpen && (
        <div className={cn(
          "bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col transition-all duration-300 w-[420px] overflow-hidden",
          minimized ? "h-14" : "h-[650px]"
        )}>
          <div className="bg-slate-50 dark:bg-slate-850 border-b border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <div className="h-6 w-6 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-bold leading-none">Invoxa AI Assistant</h3>
                {!minimized && <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">Gemini Client</span>}
              </div>
            </div>
            
            <div className="flex items-center space-x-1.5">
              <button 
                onClick={() => setMinimized(!minimized)}
                className="p-1 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                {minimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
              </button>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-950/20">
                {chatMessages.length === 0 && !isLoading && (
                  <div className="flex flex-col items-center justify-center text-center h-full pt-10 space-y-3">
                    <div className="h-10 w-10 rounded-full bg-blue-50 dark:bg-blue-950/20 flex items-center justify-center text-blue-600">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-white">Welcome to Invoxa AI</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[240px] leading-relaxed">
                      Ask me to write descriptions, summarize reports, or guide you through settings.
                    </p>
                    <div className="w-full pt-4 space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left px-2">Suggested prompts</p>
                      {suggestedPrompts.map((pText, pIdx) => (
                        <button
                          key={pIdx}
                          onClick={() => handlePromptClick(pText)}
                          className="w-full text-left bg-white dark:bg-slate-850 border border-[#E5E7EB] dark:border-slate-800 hover:border-blue-400 rounded-xl px-3 py-2 text-[11px] text-slate-700 dark:text-slate-300 shadow-sm hover:shadow-md transition-all font-medium"
                        >
                          {pText}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {chatMessages.map((msg: any, idx: number) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "flex w-full space-x-2 items-start",
                        isUser ? "justify-end" : "justify-start"
                      )}
                    >
                      {!isUser && (
                        <div className="h-6 w-6 rounded-full bg-slate-900 dark:bg-slate-800 flex items-center justify-center text-white dark:text-slate-200 shrink-0 text-[10px]">
                          AI
                        </div>
                      )}
                      <div className={cn(
                        "max-w-[80%] rounded-2xl px-4 py-2.5 text-xs shadow-sm leading-relaxed",
                        isUser 
                          ? "bg-blue-600 text-white rounded-tr-none font-medium" 
                          : "bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-200 border border-[#E5E7EB] dark:border-slate-800 rounded-tl-none font-normal"
                      )}>
                        {/* Copy Option for Response */}
                        {!isUser && !msg.isLoading && (
                          <div className="flex justify-between items-center mb-1 pb-1 border-b border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-500">
                            <span>Assistant</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(msg.text);
                              }}
                              className="hover:text-slate-600 dark:hover:text-white"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                        <p className="whitespace-pre-line">{msg.text}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-3 border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => clearChatMutation.mutate()}
                  className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all"
                  title="Clear Conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <form onSubmit={handleSend} className="flex-1 flex space-x-2">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask Invoxa AI..."
                    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl px-3 py-2 text-xs placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!message.trim() || sendMessageMutation.isPending}
                    className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl disabled:opacity-50 transition-colors shadow-sm"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export interface IDSDataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
}

export interface IDSDataTableProps<T> {
  columns: IDSDataTableColumn<T>[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (item: T) => void;
  actions?: {
    label: string;
    onClick: (item: T) => void;
    variant?: 'default' | 'danger';
  }[];
  bulkActions?: {
    label: string;
    onClick: (items: T[]) => void;
    variant?: 'default' | 'danger';
  }[];
}

export function IDSDataTable<T>({
  columns,
  data,
  isLoading,
  emptyMessage = 'No records found',
  onRowClick,
  actions,
  bulkActions
}: IDSDataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>(null);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => columns.map(c => c.key));
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeRowMenu, setActiveRowMenu] = useState<string | null>(null);

  const filteredData = useMemo(() => {
    let result = [...data];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(item => {
        return Object.values(item as any).some(val => 
          String(val).toLowerCase().includes(q)
        );
      });
    }
    
    if (sortKey && sortDirection) {
      result.sort((a: any, b: any) => {
        const valA = a[sortKey];
        const valB = b[sortKey];
        if (valA == null) return 1;
        if (valB == null) return -1;
        const compare = String(valA).localeCompare(String(valB), undefined, { numeric: true });
        return sortDirection === 'asc' ? compare : -compare;
      });
    }
    
    return result;
  }, [data, search, sortKey, sortDirection]);

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, page, pageSize]);

  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;

  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else if (sortDirection === 'desc') {
        setSortKey(null);
        setSortDirection(null);
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    const newSelected: Record<string, boolean> = {};
    if (checked) {
      paginatedData.forEach((item: any) => {
        if (item.id) newSelected[item.id] = true;
      });
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectRow = (id: string, checked: boolean) => {
    setSelectedIds(prev => ({
      ...prev,
      [id]: checked
    }));
  };

  const getSelectedItems = () => {
    const selected: T[] = [];
    data.forEach((item: any) => {
      if (item.id && selectedIds[item.id]) {
        selected.push(item);
      }
    });
    return selected;
  };

  const selectedItems = getSelectedItems();

  const handleExportCSV = () => {
    const headers = columns.map(c => c.label).join(',');
    const rows = filteredData.map(item => {
      return columns.map(c => {
        const val = (item as any)[c.key];
        return `"${String(val || '').replace(/"/g, '""')}"`;
      }).join(',');
    });
    const blob = new Blob([[headers, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'exported_data.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(filteredData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'exported_data.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return <LoadingSkeleton rows={5} cols={columns.length} />;
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-4 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter records..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-xl pl-9 pr-4 py-1.5 text-xs placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
          />
        </div>
        
        <div className="flex items-center space-x-2 self-end sm:self-auto">
          <div className="relative">
            <button
              onClick={() => setColMenuOpen(!colMenuOpen)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <span>Columns</span>
              <span className="text-[10px]">▼</span>
            </button>
            {colMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setColMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-xl dark:shadow-slate-950/50 p-3 z-20 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Toggle Columns</p>
                  <div className="space-y-1.5">
                    {columns.map(c => (
                      <label key={c.key} className="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-200 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visibleColumns.includes(c.key)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setVisibleColumns(prev => [...prev, c.key]);
                            } else {
                              setVisibleColumns(prev => prev.filter(k => k !== c.key));
                            }
                          }}
                          className="rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600 h-3.5 w-3.5"
                        />
                        <span>{c.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Export CSV
          </button>
          <button
            onClick={handleExportJSON}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Export JSON
          </button>
        </div>
      </div>

      <div className="w-full bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm relative">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left border-collapse table-auto">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/80 border-b border-[#E5E7EB] dark:border-slate-800 z-10">
              <tr>
                <th className="w-12 px-6 py-4">
                  <input
                    type="checkbox"
                    checked={paginatedData.length > 0 && paginatedData.every((item: any) => selectedIds[item.id])}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500 border-slate-300 h-4 w-4 cursor-pointer"
                  />
                </th>
                
                {columns.filter(c => visibleColumns.includes(c.key)).map((col) => (
                  <th
                    key={col.key}
                    onClick={() => col.sortable !== false && toggleSort(col.key)}
                    className={cn(
                      "px-6 py-4 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider select-none",
                      col.sortable !== false ? "cursor-pointer hover:bg-slate-100/50 dark:hover:bg-slate-700/50 hover:text-slate-600 dark:hover:text-slate-300 transition-colors" : ""
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{col.label}</span>
                      {col.sortable !== false && sortKey === col.key && (
                        <span className="text-[10px] text-blue-500">
                          {sortDirection === 'asc' ? '▲' : '▼'}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
                
                {actions && <th className="w-16 px-6 py-4 text-right">Actions</th>}
              </tr>
            </thead>
            
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 2} className="px-6 py-12 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                paginatedData.map((item: any, rowIdx) => (
                  <tr
                    key={item.id || rowIdx}
                    onClick={() => onRowClick && onRowClick(item)}
                    className={cn(
                      "transition-colors group",
                      onRowClick ? "cursor-pointer" : "",
                      selectedIds[item.id] ? "bg-blue-50/20 dark:bg-blue-950/10 hover:bg-blue-50/40 dark:hover:bg-blue-950/20" : "hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                    )}
                  >
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={!!selectedIds[item.id]}
                        onChange={(e) => toggleSelectRow(item.id, e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 border-slate-300 h-4 w-4 cursor-pointer"
                      />
                    </td>
                    
                    {columns.filter(c => visibleColumns.includes(c.key)).map((col) => (
                      <td key={col.key} className="px-6 py-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {col.render ? col.render(item) : String(item[col.key] || '-')}
                      </td>
                    ))}

                    {actions && (
                      <td className="px-6 py-4 text-right relative" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setActiveRowMenu(activeRowMenu === item.id ? null : item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-all shadow-sm focus:outline-none"
                        >
                          <span>Actions</span>
                          <svg className="h-3 w-3 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {activeRowMenu === item.id && (
                          <>
                            <div className="fixed inset-0 z-20" onClick={() => setActiveRowMenu(null)} />
                            <div className="absolute right-6 mt-1.5 w-44 bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-xl shadow-xl dark:shadow-slate-950/50 py-1.5 z-30 animate-in fade-in slide-in-from-top-1 duration-150 text-left">
                              {actions.map((act, actIdx) => (
                                <button
                                  key={actIdx}
                                  onClick={() => {
                                    act.onClick(item);
                                    setActiveRowMenu(null);
                                  }}
                                  className={cn(
                                    "w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors",
                                    act.variant === 'danger' ? "text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20" : "text-slate-700 dark:text-slate-200"
                                  )}
                                >
                                  {act.label}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedItems.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 border border-slate-800 text-white rounded-full px-6 py-3 shadow-2xl flex items-center gap-4 z-40 animate-in slide-in-from-bottom-4 duration-300">
          <span className="text-xs font-semibold">{selectedItems.length} selected</span>
          <div className="h-4 w-px bg-slate-800" />
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const headers = columns.map(c => c.label).join(',');
                const rows = selectedItems.map(item => {
                  return columns.map(c => {
                    const val = (item as any)[c.key];
                    return `"${String(val || '').replace(/"/g, '""')}"`;
                  }).join(',');
                });
                const blob = new Blob([[headers, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', `exported_selected_${selectedItems.length}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success(`Exported ${selectedItems.length} items`);
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-850 rounded-full text-xs font-semibold transition-colors"
            >
              Export Selected
            </button>
            {bulkActions && bulkActions.map((ba, baIdx) => (
              <button
                key={baIdx}
                onClick={() => {
                  ba.onClick(selectedItems);
                  setSelectedIds({});
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-semibold transition-colors",
                  ba.variant === 'danger'
                    ? "bg-rose-600 hover:bg-rose-700 text-white"
                    : "bg-slate-800 hover:bg-slate-700 text-white"
                )}
              >
                {ba.label}
              </button>
            ))}
            <button
              onClick={() => setSelectedIds({})}
              className="p-1 text-slate-400 hover:text-white rounded-full transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl shadow-sm text-xs text-slate-500 dark:text-slate-400 select-none">
        <div className="flex items-center space-x-1">
          <span>Show</span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="bg-slate-50 dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 font-semibold"
          >
            {[5, 10, 25, 50].map(size => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
          <span>entries</span>
        </div>

        <div>
          Showing {filteredData.length === 0 ? 0 : (page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredData.length)} of {filteredData.length} entries
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => setPage(p => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="p-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:pointer-events-none rounded-lg border border-[#E5E7EB] dark:border-slate-700 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-semibold px-2 text-slate-700 dark:text-slate-200">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="p-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:pointer-events-none rounded-lg border border-[#E5E7EB] dark:border-slate-700 transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

