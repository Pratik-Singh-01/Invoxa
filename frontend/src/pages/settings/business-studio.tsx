import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  Building2, Palette, Receipt, Sliders, Moon, Sparkles, Users, User, Plus, Trash2, Edit 
} from 'lucide-react';
import { 
  IDSButton, IDSInput, IDSSelect, IDSPageHeader, cn
} from '@invoxa/ui';

interface BrandingUploadCardProps {
  label: string;
  description: string;
  value: string;
  onChange: (val: string) => void;
  uploadUrl: string;
  token: string;
  allowedFormats: string[];
}

function BrandingUploadCard({
  label,
  description,
  value,
  onChange,
  uploadUrl,
  token,
  allowedFormats
}: BrandingUploadCardProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleUpload = async (file: File) => {
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('File size exceeds 5MB limit.');
      return;
    }
    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    if (!allowedFormats.includes(fileExt)) {
      toast.error(`Invalid file type. Allowed formats: ${allowedFormats.join(', ').toUpperCase()}`);
      return;
    }

    setIsUploading(true);
    setProgress(10);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const interval = setInterval(() => {
        setProgress((prev) => (prev >= 90 ? 90 : prev + 15));
      }, 100);

      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      clearInterval(interval);
      setProgress(100);

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || 'Upload failed');
      }

      const newPath = body.data.logoUrl || body.data.stampUrl;
      onChange(newPath);
      toast.success(`${label} uploaded successfully`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload image');
    } finally {
      setIsUploading(false);
      setProgress(0);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-sm space-y-4">
      <div>
        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">{label}</label>
        <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{description}</p>
      </div>

      {value ? (
        <div className="border border-slate-100 rounded-xl p-3 bg-slate-50 flex items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 bg-white border border-slate-200 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
              <img src={value} alt={label} className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate">{value.split('/').pop()}</p>
              <p className="text-[10px] text-slate-400 mt-0.5 uppercase">{allowedFormats.join(', ')}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <label className="px-3 py-1.5 bg-white border border-[#E5E7EB] hover:bg-slate-100 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
              Replace
              <input
                type="file"
                className="hidden"
                accept={allowedFormats.map(f => `.${f}`).join(',')}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleUpload(e.target.files[0]);
                  }
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                onChange('');
                toast.success(`${label} removed`);
              }}
              className="p-1.5 hover:bg-rose-50 text-rose-600 hover:text-rose-700 rounded-lg transition-colors"
              title="Remove image"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`border border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
            isDragActive
              ? 'border-blue-500 bg-blue-50/10'
              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/30'
          }`}
        >
          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
            <input
              type="file"
              className="hidden"
              accept={allowedFormats.map(f => `.${f}`).join(',')}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleUpload(e.target.files[0]);
                }
              }}
            />
            
            <div className="h-10 w-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-3 shadow-sm">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            
            {isUploading ? (
              <div className="space-y-1.5 w-full max-w-[200px]">
                <p className="text-xs font-semibold text-slate-700">Uploading...</p>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-1.5 transition-all duration-150" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs font-semibold text-slate-700">
                  <span className="text-blue-600 font-bold hover:underline">Click to upload</span> or drag and drop
                </p>
                <p className="text-[10px] text-slate-400 mt-1 uppercase">
                  {allowedFormats.join(', ')} • Max 5MB
                </p>
              </>
            )}
          </label>
        </div>
      )}
    </div>
  );
}

export default function BusinessStudio() {
  const queryClient = useQueryClient();
  
  const THEME_PRESETS = [
    { label: 'Blue (Default)', value: 'blue', primary: '#2563EB', secondary: '#64748B' },
    { label: 'Green', value: 'green', primary: '#16A34A', secondary: '#475569' },
    { label: 'Purple', value: 'purple', primary: '#7C3AED', secondary: '#475569' },
    { label: 'Orange', value: 'orange', primary: '#EA580C', secondary: '#475569' },
    { label: 'Custom Color Pickers', value: 'custom', primary: '', secondary: '' }
  ];

  const token = localStorage.getItem('invoxa_access_token');
  const [activeTab, setActiveTab] = useState<'profile' | 'branding' | 'invoices' | 'preferences' | 'theme' | 'ai' | 'users' | 'user-profile'>('profile');

  // Load Company & Settings
  const { data: companyRes, isLoading: isCompanyLoading } = useQuery({
    queryKey: ['settings-company'],
    queryFn: async () => {
      const res = await fetch('/api/v1/company', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return res.json();
    }
  });

  // Load Users List
  const { data: usersRes, isLoading: isUsersLoading } = useQuery({
    queryKey: ['settings-users'],
    queryFn: async () => {
      const res = await fetch('/api/v1/auth/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return res.json();
    },
    enabled: activeTab === 'users'
  });

  const company = companyRes?.data;
  const users = usersRes?.data || [];

  // Mutations
  const updateCompanyMutation = useMutation({
    mutationFn: async (dto: any) => {
      const res = await fetch('/api/v1/company', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dto)
      });
      return res.json();
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Company profile updated successfully');
        queryClient.invalidateQueries({ queryKey: ['settings-company'] });
        queryClient.invalidateQueries({ queryKey: ['company-branding-global'] });
      } else {
        toast.error(res.message || 'Update failed');
      }
    }
  });

  const updateBrandingMutation = useMutation({
    mutationFn: async (dto: any) => {
      const res = await fetch('/api/v1/company/branding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dto)
      });
      return res.json();
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Branding updated successfully');
        queryClient.invalidateQueries({ queryKey: ['settings-company'] });
        queryClient.invalidateQueries({ queryKey: ['company-branding-global'] });
      } else {
        toast.error(res.message || 'Update failed');
      }
    }
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (dto: any) => {
      const res = await fetch('/api/v1/company/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dto)
      });
      return res.json();
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Settings updated successfully');
        queryClient.invalidateQueries({ queryKey: ['settings-company'] });
      } else {
        toast.error(res.message || 'Update failed');
      }
    }
  });

  const userAdminMutation = useMutation({
    mutationFn: async ({ action, payload, id }: { action: 'create' | 'update' | 'delete', payload?: any, id?: string }) => {
      let url = '/api/v1/auth/users';
      let method = 'POST';
      if (action === 'update') {
        url = `/api/v1/auth/users/${id}`;
        method = 'PATCH';
      } else if (action === 'delete') {
        url = `/api/v1/auth/users/${id}`;
        method = 'DELETE';
      }
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: payload ? JSON.stringify(payload) : undefined
      });
      return res.json();
    },
    onSuccess: () => {
      toast.success('User command completed successfully');
      queryClient.invalidateQueries({ queryKey: ['settings-users'] });
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (dto: any) => {
      const res = await fetch('/api/v1/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dto)
      });
      return res.json();
    },
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Profile details updated successfully');
        const oldUser = JSON.parse(localStorage.getItem('invoxa_user') || '{}');
        localStorage.setItem('invoxa_user', JSON.stringify({ ...oldUser, fullName: res.data.fullName }));
      } else {
        toast.error(res.message || 'Update failed');
      }
    }
  });

  // State binders for forms
  const [compForm, setCompForm] = useState<any>({});
  const [brandForm, setBrandForm] = useState<any>({});
  const [settingsForm, setSettingsForm] = useState<any>({});
  const [profileForm, setProfileForm] = useState<any>({});

  const getSelectedPresetValue = () => {
    const primary = brandForm.primaryColor;
    const secondary = brandForm.secondaryColor;
    if (!primary || !secondary) return 'blue';
    const matched = THEME_PRESETS.find(p => p.primary?.toLowerCase() === primary?.toLowerCase() && p.secondary?.toLowerCase() === secondary?.toLowerCase());
    return matched ? matched.value : 'custom';
  };

  const handlePresetChange = (presetVal: string) => {
    if (presetVal === 'custom') {
      setBrandForm({
        ...brandForm,
        primaryColor: brandForm.primaryColor || '#2563EB',
        secondaryColor: brandForm.secondaryColor || '#64748B'
      });
    } else {
      const preset = THEME_PRESETS.find(p => p.value === presetVal);
      if (preset) {
        setBrandForm({
          ...brandForm,
          primaryColor: preset.primary,
          secondaryColor: preset.secondary
        });
      }
    }
  };

  const [currThemeSetting, setCurrThemeSetting] = useState<'light' | 'dark' | 'system'>(() => {
    return (localStorage.getItem('invoxa_theme') as any) || 'light';
  });

  useEffect(() => {
    const handleTheme = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.theme) {
        setCurrThemeSetting(customEvent.detail.theme);
      }
    };
    window.addEventListener('invoxa-theme-change', handleTheme);
    return () => window.removeEventListener('invoxa-theme-change', handleTheme);
  }, []);

  const handleSelectTheme = (newTheme: 'light' | 'dark' | 'system') => {
    setCurrThemeSetting(newTheme);
    localStorage.setItem('invoxa_theme', newTheme);
    window.dispatchEvent(new CustomEvent('invoxa-theme-change', { detail: { theme: newTheme } }));
    toast.success(`Theme switched to ${newTheme.charAt(0).toUpperCase() + newTheme.slice(1)} Mode`);
  };

  // User list dialog controls
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState<any>({ role: 'USER' });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Initialize form states once company details load
  const initFormStates = () => {
    if (company && Object.keys(compForm).length === 0) {
      setCompForm({
        businessName: company.businessName || '',
        displayName: company.displayName || '',
        gstin: company.gstin || '',
        pan: company.pan || '',
        cin: company.cin || '',
        phone: company.phone || '',
        email: company.email || '',
        website: company.website || '',
        address: company.address || ''
      });
      setBrandForm({
        primaryColor: company.branding?.primaryColor || '#0f172a',
        secondaryColor: company.branding?.secondaryColor || '#64748b',
        companyMotto: company.branding?.companyMotto || '',
        logoUrl: company.branding?.logoUrl || '',
        stampUrl: company.branding?.stampUrl || '',
        faviconUrl: company.branding?.faviconUrl || ''
      });
      setSettingsForm({
        invoicePrefix: company.settings?.invoicePrefix || 'INV',
        startingNumber: company.settings?.startingNumber || 1,
        footer: company.settings?.footer || '',
        termsAndConditions: company.settings?.termsAndConditions || '',
        currency: company.settings?.currency || 'INR',
        taxPercentage: company.settings?.taxPercentage || 18,
        showLogo: company.settings?.showLogo ?? true,
        showSignature: company.settings?.showSignature ?? true,
        dateFormat: company.settings?.dateFormat || 'dd/MM/yyyy',
        timezone: company.settings?.timezone || 'Asia/Kolkata',
        decimalPrecision: company.settings?.decimalPrecision || 2,
        geminiApiKey: company.settings?.geminiApiKey || '',
        enableAi: company.settings?.enableAi ?? true
      });
      const storedUser = JSON.parse(localStorage.getItem('invoxa_user') || '{}');
      setProfileForm({
        fullName: storedUser.fullName || '',
        email: storedUser.email || ''
      });
    }
  };

  if (company) {
    initFormStates();
  }

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanyMutation.mutate(compForm);
  };

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    updateBrandingMutation.mutate(brandForm);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettingsMutation.mutate(settingsForm);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileForm);
  };

  const menuItems = [
    { id: 'profile', label: 'Company Profile', icon: Building2 },
    { id: 'branding', label: 'Branding Configuration', icon: Palette },
    { id: 'invoices', label: 'Invoice Preferences', icon: Receipt },
    { id: 'preferences', label: 'Business Parameters', icon: Sliders },
    { id: 'theme', label: 'Interface Theme', icon: Moon },
    { id: 'ai', label: 'AI & Gemini Engine', icon: Sparkles },
    { id: 'users', label: 'User Accounts & Roles', icon: Users },
    { id: 'user-profile', label: 'My Personal Profile', icon: User }
  ];

  if (isCompanyLoading) {
    return <div className="text-center py-20 text-slate-500 font-semibold">Loading system settings...</div>;
  }

  return (
    <div className="space-y-6">
      <IDSPageHeader title="Business Studio" breadcrumbs={['Studio', 'Settings']} />

      <div className="flex flex-col lg:flex-row gap-8 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm min-h-[500px]">
        {/* Left Side Tab Menu */}
        <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-100 pb-6 lg:pb-0 lg:pr-6 space-y-1">
          {menuItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center px-4 py-3 rounded-2xl text-xs font-bold transition-all text-left ${
                  activeTab === item.id 
                    ? 'bg-blue-50 text-blue-600' 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <Icon className={`h-4 w-4 mr-3 shrink-0 ${activeTab === item.id ? 'text-blue-600' : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </aside>

        {/* Right Side Settings Dashboard Panel */}
        <div className="flex-1 lg:pl-6">
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveCompany} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Company Information</h3>
                <p className="text-xs text-slate-500 mt-1">Configure legal entities and physical addresses.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSInput
                  label="Legal Business Name"
                  value={compForm.businessName || ''}
                  onChange={e => setCompForm({ ...compForm, businessName: e.target.value })}
                />
                <IDSInput
                  label="Display/Trade Name"
                  value={compForm.displayName || ''}
                  onChange={e => setCompForm({ ...compForm, displayName: e.target.value })}
                />
                <IDSInput
                  label="GSTIN Identification"
                  value={compForm.gstin || ''}
                  onChange={e => setCompForm({ ...compForm, gstin: e.target.value })}
                />
                <IDSInput
                  label="Permanent Account Number (PAN)"
                  value={compForm.pan || ''}
                  onChange={e => setCompForm({ ...compForm, pan: e.target.value })}
                />
                <IDSInput
                  label="Corporate Identity Number (CIN)"
                  value={compForm.cin || ''}
                  onChange={e => setCompForm({ ...compForm, cin: e.target.value })}
                />
                <IDSInput
                  label="Office Phone Number"
                  value={compForm.phone || ''}
                  onChange={e => setCompForm({ ...compForm, phone: e.target.value })}
                />
                <IDSInput
                  label="Office Contact Email"
                  type="email"
                  value={compForm.email || ''}
                  onChange={e => setCompForm({ ...compForm, email: e.target.value })}
                />
                <IDSInput
                  label="Corporate Website URL"
                  value={compForm.website || ''}
                  onChange={e => setCompForm({ ...compForm, website: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase">Physical Registration Address</label>
                <textarea
                  value={compForm.address || ''}
                  onChange={e => setCompForm({ ...compForm, address: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                  placeholder="Enter complete office address..."
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <IDSButton type="submit" isLoading={updateCompanyMutation.isPending} className="font-semibold text-xs py-2 px-5">
                  Save Profile Details
                </IDSButton>
              </div>
            </form>
          )}

          {activeTab === 'branding' && (
            <form onSubmit={handleSaveBranding} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Visual Identity Configurations</h3>
                <p className="text-xs text-slate-500 mt-1">Configure company logos, colors, and slogans immediately visible across the ERP.</p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <BrandingUploadCard
                    label="Company Logo"
                    description="This logo will appear throughout the ERP, sidebar, dashboard, header, and generated PDF invoices."
                    value={brandForm.logoUrl || ''}
                    onChange={(val) => setBrandForm({ ...brandForm, logoUrl: val })}
                    uploadUrl="/api/v1/company/logo"
                    token={token || ''}
                    allowedFormats={['png', 'jpg', 'jpeg', 'svg']}
                  />
                  <BrandingUploadCard
                    label="Company Stamp"
                    description="This stamp will be printed automatically on invoices, quotations, purchase orders, and PDF exports."
                    value={brandForm.stampUrl || ''}
                    onChange={(val) => setBrandForm({ ...brandForm, stampUrl: val })}
                    uploadUrl="/api/v1/company/stamp"
                    token={token || ''}
                    allowedFormats={['png', 'jpg', 'jpeg']}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                  <IDSSelect
                    label="Accent Theme Palette"
                    options={THEME_PRESETS.map(p => ({ label: p.label, value: p.value }))}
                    value={getSelectedPresetValue()}
                    onChange={(e) => handlePresetChange(e.target.value)}
                  />
                  {getSelectedPresetValue() === 'custom' ? (
                    <div className="grid grid-cols-2 gap-4 w-full">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-350">Primary Color</label>
                        <input
                          type="color"
                          value={brandForm.primaryColor || '#2563EB'}
                          onChange={e => setBrandForm({ ...brandForm, primaryColor: e.target.value })}
                          className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 dark:border-slate-800 p-1 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-350">Secondary Color</label>
                        <input
                          type="color"
                          value={brandForm.secondaryColor || '#64748B'}
                          onChange={e => setBrandForm({ ...brandForm, secondaryColor: e.target.value })}
                          className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 dark:border-slate-800 p-1 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 py-2 px-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 h-10">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Colors:</span>
                        <div className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: brandForm.primaryColor }} />
                        <div className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: brandForm.secondaryColor }} />
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">Selected presets applied automatically.</span>
                    </div>
                  )}
                </div>
              </div>

              <IDSInput
                label="Company Motto/Mantra"
                placeholder="Enterprise software made intuitive"
                value={brandForm.companyMotto || ''}
                onChange={e => setBrandForm({ ...brandForm, companyMotto: e.target.value })}
              />

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <IDSButton type="submit" isLoading={updateBrandingMutation.isPending} className="font-semibold text-xs py-2 px-5">
                  Apply Branding Design
                </IDSButton>
              </div>
            </form>
          )}

          {activeTab === 'invoices' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Invoice Billing Settings</h3>
                <p className="text-xs text-slate-500 mt-1">Customize prefixes, tax configurations, footers, and templates.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <IDSInput
                  label="Invoice Number Prefix"
                  value={settingsForm.invoicePrefix || ''}
                  onChange={e => setSettingsForm({ ...settingsForm, invoicePrefix: e.target.value })}
                />
                <IDSInput
                  label="Starting Invoice Number"
                  type="number"
                  value={settingsForm.startingNumber || 1}
                  onChange={e => setSettingsForm({ ...settingsForm, startingNumber: parseInt(e.target.value) || 1 })}
                />
                <IDSInput
                  label="Default GST Tax Rate (%)"
                  type="number"
                  step="0.01"
                  value={settingsForm.taxPercentage || 18}
                  onChange={e => setSettingsForm({ ...settingsForm, taxPercentage: parseFloat(e.target.value) || 18 })}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center space-x-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <input
                    type="checkbox"
                    checked={settingsForm.showLogo}
                    onChange={e => setSettingsForm({ ...settingsForm, showLogo: e.target.checked })}
                    className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500 rounded"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-700">Show Brand Logo</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Render the company logo on PDF invoices.</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <input
                    type="checkbox"
                    checked={settingsForm.showSignature}
                    onChange={e => setSettingsForm({ ...settingsForm, showSignature: e.target.checked })}
                    className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500 rounded"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-700">Require Stamp Signature</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Render corporate authorization signature.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase">Billing Invoice Footer</label>
                <textarea
                  value={settingsForm.footer || ''}
                  onChange={e => setSettingsForm({ ...settingsForm, footer: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                  placeholder="e.g. Generated electronically. No signature required..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase">Terms & Conditions</label>
                <textarea
                  value={settingsForm.termsAndConditions || ''}
                  onChange={e => setSettingsForm({ ...settingsForm, termsAndConditions: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                  placeholder="e.g. Payment due immediately upon receipt of goods..."
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <IDSButton type="submit" isLoading={updateSettingsMutation.isPending} className="font-semibold text-xs py-2 px-5">
                  Save Invoice Configurations
                </IDSButton>
              </div>
            </form>
          )}

          {activeTab === 'preferences' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Business Operation Parameters</h3>
                <p className="text-xs text-slate-500 mt-1">Configure date formats, currency units, timezone, and decimal accuracy.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSSelect
                  label="Display Currency Symbol"
                  value={settingsForm.currency || 'INR'}
                  onChange={e => setSettingsForm({ ...settingsForm, currency: e.target.value })}
                  options={[
                    { label: 'Indian Rupee (₹)', value: 'INR' },
                    { label: 'US Dollar ($)', value: 'USD' },
                    { label: 'Euro (€)', value: 'EUR' },
                    { label: 'British Pound (£)', value: 'GBP' }
                  ]}
                />
                <IDSSelect
                  label="System Date Formatting"
                  value={settingsForm.dateFormat || 'dd/MM/yyyy'}
                  onChange={e => setSettingsForm({ ...settingsForm, dateFormat: e.target.value })}
                  options={[
                    { label: 'DD/MM/YYYY (India/UK)', value: 'dd/MM/yyyy' },
                    { label: 'MM/DD/YYYY (US)', value: 'MM/dd/yyyy' },
                    { label: 'YYYY-MM-DD (ISO)', value: 'yyyy-MM-dd' }
                  ]}
                />
                <IDSSelect
                  label="Accounting Timezone"
                  value={settingsForm.timezone || 'Asia/Kolkata'}
                  onChange={e => setSettingsForm({ ...settingsForm, timezone: e.target.value })}
                  options={[
                    { label: 'Kolkata, India (IST)', value: 'Asia/Kolkata' },
                    { label: 'London, UK (GMT)', value: 'Europe/London' },
                    { label: 'New York, US (EST)', value: 'America/New_York' },
                    { label: 'Singapore (SGT)', value: 'Asia/Singapore' }
                  ]}
                />
                <IDSSelect
                  label="Decimal Precision Accuracy"
                  value={String(settingsForm.decimalPrecision || 2)}
                  onChange={e => setSettingsForm({ ...settingsForm, decimalPrecision: parseInt(e.target.value) || 2 })}
                  options={[
                    { label: '2 Decimals (.00)', value: '2' },
                    { label: '3 Decimals (.000)', value: '3' },
                    { label: '4 Decimals (.0000)', value: '4' }
                  ]}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <IDSButton type="submit" isLoading={updateSettingsMutation.isPending} className="font-semibold text-xs py-2 px-5">
                  Save Business Parameters
                </IDSButton>
              </div>
            </form>
          )}

          {activeTab === 'theme' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Interface Theme Selector</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure workspace styles. Invoxa supports classic light, elegant dark, or matching system preferences.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div 
                  onClick={() => handleSelectTheme('light')}
                  className={cn(
                    "border-2 p-4 rounded-2xl shadow-sm text-center cursor-pointer transition-all hover:scale-[1.02]",
                    currThemeSetting === 'light' ? 'border-blue-600 bg-blue-50/10' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  )}
                >
                  <div className="h-20 bg-slate-50 border border-slate-200 rounded-xl mb-3 flex items-center justify-center font-bold text-slate-700">Light Mode</div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">Light Mode</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Classic Stripe-like layout</p>
                </div>
                <div 
                  onClick={() => handleSelectTheme('dark')}
                  className={cn(
                    "border-2 p-4 rounded-2xl shadow-sm text-center cursor-pointer transition-all hover:scale-[1.02]",
                    currThemeSetting === 'dark' ? 'border-blue-600 bg-blue-50/10' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  )}
                >
                  <div className="h-20 bg-slate-950 border border-slate-800 rounded-xl mb-3 flex items-center justify-center font-bold text-slate-400">Dark Mode</div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">Dark Mode</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Sleek obsidian dashboard</p>
                </div>
                <div 
                  onClick={() => handleSelectTheme('system')}
                  className={cn(
                    "border-2 p-4 rounded-2xl shadow-sm text-center cursor-pointer transition-all hover:scale-[1.02]",
                    currThemeSetting === 'system' ? 'border-blue-600 bg-blue-50/10' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  )}
                >
                  <div className="h-20 bg-gradient-to-r from-slate-50 to-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl mb-3 flex items-center justify-center font-bold text-slate-600 dark:text-slate-400">Auto System</div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">System Sync</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Inherits host OS styling</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">AI Assistant Settings</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure your business assistant preferences. The Gemini API engine runs automatically using environment variables.</p>
              </div>

              <div className="flex items-center space-x-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <input
                  type="checkbox"
                  checked={settingsForm.enableAi}
                  onChange={e => setSettingsForm({ ...settingsForm, enableAi: e.target.checked })}
                  className="h-4 w-4 border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 rounded"
                />
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Enable Invoxa AI Floating Copilot</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Toggle the interactive bottom-right chatbot.</p>
                </div>
              </div>

              <div className="p-4 bg-blue-50 dark:bg-blue-950/20 text-blue-800 dark:text-blue-300 rounded-2xl border border-blue-100 dark:border-blue-900/40 flex items-start space-x-3">
                <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">Automatic Environment Engine</p>
                  <p className="mt-1">The system reads the Gemini API credentials securely from `.env` on the server host. No database key overrides are needed, ensuring top-tier token security.</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <IDSButton type="submit" isLoading={updateSettingsMutation.isPending} className="font-semibold text-xs py-2 px-5">
                  Save AI Preferences
                </IDSButton>
              </div>
            </form>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Team Accounts & Permissions</h3>
                  <p className="text-xs text-slate-500 mt-1">Add, update, or remove business operators and assign roles.</p>
                </div>
                <IDSButton 
                  onClick={() => {
                    setEditingUserId(null);
                    setUserForm({ role: 'USER' });
                    setIsUserModalOpen(true);
                  }}
                  className="font-semibold text-xs flex items-center gap-1.5 py-1.5 px-3.5"
                >
                  <Plus className="h-4 w-4" />
                  Add User
                </IDSButton>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-slate-200">
                      <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase">Operator Name</th>
                      <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase">Email Address</th>
                      <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase">Role Access</th>
                      <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase">Status</th>
                      <th className="px-5 py-3 text-xs font-bold text-slate-400 uppercase text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isUsersLoading ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-xs text-slate-400 font-semibold">Loading operators...</td>
                      </tr>
                    ) : users.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-xs text-slate-400 font-semibold">No operators registered yet.</td>
                      </tr>
                    ) : (
                      users.map((usr: any) => (
                        <tr key={usr.id} className="hover:bg-slate-100/40 transition-colors">
                          <td className="px-5 py-3 text-xs font-bold text-slate-700">{usr.fullName}</td>
                          <td className="px-5 py-3 text-xs text-slate-600">{usr.email}</td>
                          <td className="px-5 py-3 text-xs font-semibold text-blue-600">
                            {usr.roles?.[0]?.role?.name || 'USER'}
                          </td>
                          <td className="px-5 py-3 text-xs">
                            <span className="inline-flex items-center rounded-full bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 text-[10px] font-bold">
                              {usr.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-xs text-right space-x-2">
                            <button
                              onClick={() => {
                                setEditingUserId(usr.id);
                                setUserForm({
                                  fullName: usr.fullName,
                                  email: usr.email,
                                  role: usr.roles?.[0]?.role?.name || 'USER',
                                  status: usr.status
                                });
                                setIsUserModalOpen(true);
                              }}
                              className="text-slate-400 hover:text-blue-600"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('Are you sure you want to delete this operator?')) {
                                  userAdminMutation.mutate({ action: 'delete', id: usr.id });
                                }
                              }}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Add/Edit Operator Modal Dialog */}
              {isUserModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                  <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4">
                    <h3 className="text-sm font-bold text-slate-800">
                      {editingUserId ? 'Edit Operator Credentials' : 'Register New Team Operator'}
                    </h3>
                    
                    <div className="space-y-3">
                      <IDSInput
                        label="Full Name"
                        value={userForm.fullName || ''}
                        onChange={e => setUserForm({ ...userForm, fullName: e.target.value })}
                      />
                      <IDSInput
                        label="Email Address"
                        type="email"
                        value={userForm.email || ''}
                        onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                      />
                      {!editingUserId && (
                        <IDSInput
                          label="Initial Password"
                          type="password"
                          value={userForm.password || ''}
                          onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                        />
                      )}
                      <IDSSelect
                        label="Role Assignment"
                        value={userForm.role}
                        onChange={e => setUserForm({ ...userForm, role: e.target.value })}
                        options={[
                          { label: 'Standard User (Operator)', value: 'USER' },
                          { label: 'Managerial Supervisor', value: 'MANAGER' },
                          { label: 'Tenant Owner (Admin)', value: 'OWNER' }
                        ]}
                      />
                      {editingUserId && (
                        <IDSSelect
                          label="Account Status"
                          value={userForm.status}
                          onChange={e => setUserForm({ ...userForm, status: e.target.value })}
                          options={[
                            { label: 'Active', value: 'ACTIVE' },
                            { label: 'Suspended', value: 'SUSPENDED' }
                          ]}
                        />
                      )}
                    </div>

                    <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
                      <IDSButton variant="outline" onClick={() => setIsUserModalOpen(false)} className="text-xs">
                        Cancel
                      </IDSButton>
                      <IDSButton
                        onClick={() => {
                          if (editingUserId) {
                            userAdminMutation.mutate({ action: 'update', id: editingUserId, payload: userForm });
                          } else {
                            userAdminMutation.mutate({ action: 'create', payload: userForm });
                          }
                          setIsUserModalOpen(false);
                        }}
                        className="text-xs font-semibold"
                      >
                        {editingUserId ? 'Update Operator' : 'Register Operator'}
                      </IDSButton>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {activeTab === 'user-profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">My Operator Profile</h3>
                <p className="text-xs text-slate-500 mt-1">Update your login profile details.</p>
              </div>

              <div className="flex items-center space-x-4 pb-4 border-b border-slate-100">
                <div className="h-16 w-16 rounded-full bg-blue-100 text-blue-700 font-bold text-lg flex items-center justify-center border border-blue-200">
                  {profileForm.fullName?.charAt(0) || 'U'}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-700">{profileForm.fullName}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Registered Administrator</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSInput
                  label="Display Full Name"
                  value={profileForm.fullName || ''}
                  onChange={e => setProfileForm({ ...profileForm, fullName: e.target.value })}
                />
                <IDSInput
                  label="Operator Email"
                  type="email"
                  disabled
                  value={profileForm.email || ''}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <IDSButton type="submit" isLoading={updateProfileMutation.isPending} className="font-semibold text-xs py-2 px-5">
                  Update Profile Details
                </IDSButton>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
