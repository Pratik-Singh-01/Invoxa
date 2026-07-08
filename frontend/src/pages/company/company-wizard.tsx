import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import {
  IDSButton,
  IDSInput,
  IDSCard,
  IDSCardHeader,
  IDSCardContent,
  IDSCardFooter
} from '@invoxa/ui';
import { useAuthStore } from '../../store/auth/useAuthStore';

// Step validations
const detailsSchema = z.object({
  businessName: z.string().min(2, 'Business Registered Name is required'),
  displayName: z.string().min(2, 'Display Name is required'),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN Format').optional().or(z.literal('')),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN Card Format').optional().or(z.literal('')),
});

const bankSchema = z.object({
  bankName: z.string().min(2, 'Bank name is required'),
  accountName: z.string().min(2, 'Account holder name is required'),
  accountNumber: z.string().min(8, 'Account number must be at least 8 digits'),
  ifscCode: z.string().length(11, 'IFSC Code must be exactly 11 characters'),
});

const brandingSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color'),
  theme: z.enum(['LIGHT', 'DARK', 'MIDNIGHT']),
});

const fySchema = z.object({
  name: z.string().min(2, 'Financial Year Name is required (e.g. FY 2026-27)'),
  startDate: z.string().min(10, 'Start Date is required'),
  endDate: z.string().min(10, 'End Date is required'),
});

export default function CompanyWizard() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((state) => state.accessToken);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [step, setStep] = useState(1);
  const [isSubmittingAll, setIsSubmittingAll] = useState(false);

  // States to accumulate form data across wizard steps
  const [detailsData, setDetailsData] = useState<z.infer<typeof detailsSchema>>({
    businessName: '',
    displayName: '',
    gstin: '',
    pan: '',
  });

  const [bankData, setBankData] = useState<z.infer<typeof bankSchema>>({
    bankName: '',
    accountName: '',
    accountNumber: '',
    ifscCode: '',
  });

  const [brandingData, setBrandingData] = useState<z.infer<typeof brandingSchema>>({
    primaryColor: '#0ea5e9',
    theme: 'LIGHT',
  });

  // Step 1 Form
  const { register: regDetails, handleSubmit: handleDetailsSubmit, formState: { errors: detailsErrors } } = useForm({
    resolver: zodResolver(detailsSchema),
    defaultValues: detailsData,
  });

  // Step 2 Form
  const { register: regBank, handleSubmit: handleBankSubmit, formState: { errors: bankErrors } } = useForm({
    resolver: zodResolver(bankSchema),
    defaultValues: bankData,
  });

  // Step 3 Form
  const { register: regBranding, handleSubmit: handleBrandingSubmit, formState: { errors: brandingErrors } } = useForm({
    resolver: zodResolver(brandingSchema),
    defaultValues: brandingData,
  });

  // Step 4 Form
  const { register: regFy, handleSubmit: handleFySubmit, formState: { errors: fyErrors } } = useForm({
    resolver: zodResolver(fySchema),
    defaultValues: {
      name: 'FY 2026-27',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
    },
  });

  const onDetailsSubmit = (data: z.infer<typeof detailsSchema>) => {
    setDetailsData(data);
    setStep(2);
  };

  const onBankSubmit = (data: z.infer<typeof bankSchema>) => {
    setBankData(data);
    setStep(3);
  };

  const onBrandingSubmit = (data: z.infer<typeof brandingSchema>) => {
    setBrandingData(data);
    setStep(4);
  };

  const onFinalSubmit = async (fyData: z.infer<typeof fySchema>) => {
    setIsSubmittingAll(true);
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    };

    try {
      // 1. Update Company Profile details
      const updateCompRes = await fetch('/api/v1/company', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          businessName: detailsData.businessName,
          displayName: detailsData.displayName,
          gstin: detailsData.gstin || undefined,
          pan: detailsData.pan || undefined,
        }),
      });
      if (!updateCompRes.ok) {
        const errorJson = await updateCompRes.json().catch(() => ({}));
        throw new Error(errorJson.message || 'Failed to save company details');
      }

      // 2. Add Bank Account details
      const addBankRes = await fetch('/api/v1/company/bank-accounts', {
        method: 'POST',
        headers,
        body: JSON.stringify(bankData),
      });
      if (!addBankRes.ok) {
        const errorJson = await addBankRes.json().catch(() => ({}));
        throw new Error(errorJson.message || 'Failed to save bank account details');
      }

      // 3. Update Branding Details
      const updateBrandRes = await fetch('/api/v1/company/branding', {
        method: 'POST',
        headers,
        body: JSON.stringify(brandingData),
      });
      if (!updateBrandRes.ok) {
        const errorJson = await updateBrandRes.json().catch(() => ({}));
        throw new Error(errorJson.message || 'Failed to save branding customizations');
      }

      // 4. Create Financial Year
      const addFyRes = await fetch('/api/v1/company/financial-year', {
        method: 'POST',
        headers,
        body: JSON.stringify(fyData),
      });
      if (!addFyRes.ok) {
        const errorJson = await addFyRes.json().catch(() => ({}));
        throw new Error(errorJson.message || 'Failed to configure financial year period');
      }

      // 5. Finalize Onboarding Status Flag
      const finalizeRes = await fetch('/api/v1/company/settings', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ isOnboarded: true }),
      });
      if (!finalizeRes.ok) {
        const errorJson = await finalizeRes.json().catch(() => ({}));
        throw new Error(errorJson.message || 'Failed to finalize onboarding status settings');
      }

      toast.success('Company Onboarding completed successfully');
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during onboarding configuration');
      if (err.message?.includes('token') || err.message?.includes('auth') || err.message?.includes('Unauthorized') || err.message?.includes('unauthorized')) {
        clearAuth();
        navigate('/login');
      }
    } finally {
      setIsSubmittingAll(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-xl space-y-8">
        
        {/* Step Indicator Header */}
        <div className="flex justify-between items-center px-4">
          <h2 className="text-2xl font-bold text-slate-900">Setup Wizard</h2>
          <div className="flex space-x-1.5">
            {[1, 2, 3, 4].map((s) => (
              <span
                key={s}
                className={`h-2.5 w-8 rounded-full transition-colors duration-200 ${
                  s === step ? 'bg-blue-600' : s < step ? 'bg-blue-300' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* STEP 1: Details */}
        {step === 1 && (
          <IDSCard>
            <IDSCardHeader>
              <h3 className="text-lg font-semibold text-slate-900">Step 1: Company Profile Details</h3>
              <p className="text-xs text-slate-500">Provide official identity parameters for reporting and invoices</p>
            </IDSCardHeader>
            <form onSubmit={handleDetailsSubmit(onDetailsSubmit)}>
              <IDSCardContent className="space-y-4 pt-4">
                <IDSInput
                  label="Business Registered Name"
                  placeholder="Acme Corp Private Limited"
                  error={detailsErrors.businessName?.message}
                  {...regDetails('businessName')}
                />
                <IDSInput
                  label="Display / Trade Name"
                  placeholder="Acme Corp"
                  error={detailsErrors.displayName?.message}
                  {...regDetails('displayName')}
                />
                <IDSInput
                  label="GSTIN (Optional)"
                  placeholder="27AAAAA0000A1Z5"
                  error={detailsErrors.gstin?.message}
                  {...regDetails('gstin')}
                />
                <IDSInput
                  label="Company PAN (Optional)"
                  placeholder="ABCDE1234F"
                  error={detailsErrors.pan?.message}
                  {...regDetails('pan')}
                />
              </IDSCardContent>
              <IDSCardFooter className="flex justify-end">
                <IDSButton type="submit">Next Step</IDSButton>
              </IDSCardFooter>
            </form>
          </IDSCard>
        )}

        {/* STEP 2: Banking */}
        {step === 2 && (
          <IDSCard>
            <IDSCardHeader>
              <h3 className="text-lg font-semibold text-slate-900">Step 2: Corporate Bank Details</h3>
              <p className="text-xs text-slate-500">Register account details for payments allocation</p>
            </IDSCardHeader>
            <form onSubmit={handleBankSubmit(onBankSubmit)}>
              <IDSCardContent className="space-y-4 pt-4">
                <IDSInput
                  label="Bank Name"
                  placeholder="HDFC Bank"
                  error={bankErrors.bankName?.message}
                  {...regBank('bankName')}
                />
                <IDSInput
                  label="Account Holder Name"
                  placeholder="Acme Corporation"
                  error={bankErrors.accountName?.message}
                  {...regBank('accountName')}
                />
                <IDSInput
                  label="Account Number"
                  placeholder="50200012345678"
                  error={bankErrors.accountNumber?.message}
                  {...regBank('accountNumber')}
                />
                <IDSInput
                  label="IFSC Code"
                  placeholder="HDFC0000123"
                  error={bankErrors.ifscCode?.message}
                  {...regBank('ifscCode')}
                />
              </IDSCardContent>
              <IDSCardFooter className="flex justify-between">
                <IDSButton type="button" variant="secondary" onClick={() => setStep(1)}>
                  Back
                </IDSButton>
                <IDSButton type="submit">Next Step</IDSButton>
              </IDSCardFooter>
            </form>
          </IDSCard>
        )}

        {/* STEP 3: Branding */}
        {step === 3 && (
          <IDSCard>
            <IDSCardHeader>
              <h3 className="text-lg font-semibold text-slate-900">Step 3: Theme Customization</h3>
              <p className="text-xs text-slate-500">Customize the accent colors and look of your invoices</p>
            </IDSCardHeader>
            <form onSubmit={handleBrandingSubmit(onBrandingSubmit)}>
              <IDSCardContent className="space-y-4 pt-4">
                <IDSInput
                  label="Primary Branding Color (Hex Code)"
                  placeholder="#0ea5e9"
                  error={brandingErrors.primaryColor?.message}
                  {...regBranding('primaryColor')}
                />
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">Interface Theme Mode</label>
                  <select
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    {...regBranding('theme')}
                  >
                    <option value="LIGHT">Light Clean Minimal</option>
                    <option value="DARK">Dark Sleek Mode</option>
                    <option value="MIDNIGHT">Corporate Midnight Blue</option>
                  </select>
                </div>
              </IDSCardContent>
              <IDSCardFooter className="flex justify-between">
                <IDSButton type="button" variant="secondary" onClick={() => setStep(2)}>
                  Back
                </IDSButton>
                <IDSButton type="submit">Next Step</IDSButton>
              </IDSCardFooter>
            </form>
          </IDSCard>
        )}

        {/* STEP 4: Financial Year */}
        {step === 4 && (
          <IDSCard>
            <IDSCardHeader>
              <h3 className="text-lg font-semibold text-slate-900">Step 4: Financial Year Configuration</h3>
              <p className="text-xs text-slate-500">Configure boundaries for accounting records (April 1 to March 31)</p>
            </IDSCardHeader>
            <form onSubmit={handleFySubmit(onFinalSubmit)}>
              <IDSCardContent className="space-y-4 pt-4">
                <IDSInput
                  label="Financial Period Name"
                  placeholder="FY 2026-27"
                  error={fyErrors.name?.message}
                  {...regFy('name')}
                />
                <div className="grid grid-cols-2 gap-4">
                  <IDSInput
                    label="Start Date"
                    type="date"
                    error={fyErrors.startDate?.message}
                    {...regFy('startDate')}
                  />
                  <IDSInput
                    label="End Date"
                    type="date"
                    error={fyErrors.endDate?.message}
                    {...regFy('endDate')}
                  />
                </div>
              </IDSCardContent>
              <IDSCardFooter className="flex justify-between">
                <IDSButton type="button" variant="secondary" onClick={() => setStep(3)} disabled={isSubmittingAll}>
                  Back
                </IDSButton>
                <IDSButton type="submit" isLoading={isSubmittingAll}>
                  Complete Setup
                </IDSButton>
              </IDSCardFooter>
            </form>
          </IDSCard>
        )}

      </div>
    </div>
  );
}
