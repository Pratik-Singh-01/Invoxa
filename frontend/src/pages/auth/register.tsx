import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  IDSButton, 
  IDSInput, 
  IDSCard, 
  IDSCardHeader, 
  IDSCardContent, 
  IDSCardFooter 
} from '@invoxa/ui';

const registerSchema = z.object({
  businessName: z.string().min(2, 'Business name must be at least 2 characters'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters'),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN Format (optional)').optional().or(z.literal('')),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN Card Format (optional)').optional().or(z.literal('')),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  phone: z.string().min(10, 'Contact phone number must be at least 10 digits'),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function Register() {
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    // Sanitizing empty values
    const payload = {
      ...values,
      gstin: values.gstin || undefined,
      pan: values.pan || undefined,
    };

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await res.json();

      if (!res.ok) {
        throw new Error(body.message || 'Registration failed');
      }

      toast.success('Registration successful. You can now sign in.');
      navigate('/login');
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during registration');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-lg space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Register your Company</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Get started with Invoxa Business Platform</p>
        </div>

        <IDSCard>
          <IDSCardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Organization & Administrator Setup</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Provide company information and administrator account details</p>
          </IDSCardHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <IDSCardContent className="space-y-6 pt-4">
              
              {/* Company Info Header */}
              <div className="border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Company Information</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSInput
                  label="Business Registered Name"
                  placeholder="Acme Corp Private Limited"
                  error={errors.businessName?.message}
                  {...register('businessName')}
                />
                <IDSInput
                  label="Display/Trade Name"
                  placeholder="Acme Corp"
                  error={errors.displayName?.message}
                  {...register('displayName')}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSInput
                  label="GSTIN (Optional)"
                  placeholder="27AAAAA0000A1Z5"
                  error={errors.gstin?.message}
                  {...register('gstin')}
                />
                <IDSInput
                  label="Company PAN (Optional)"
                  placeholder="ABCDE1234F"
                  error={errors.pan?.message}
                  {...register('pan')}
                />
              </div>

              {/* Admin Info Header */}
              <div className="border-b border-slate-100 dark:border-slate-800 pb-2 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Administrator Account</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSInput
                  label="Full Name"
                  placeholder="John Doe"
                  error={errors.fullName?.message}
                  {...register('fullName')}
                />
                <IDSInput
                  label="Contact Phone"
                  placeholder="9876543210"
                  error={errors.phone?.message}
                  {...register('phone')}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <IDSInput
                  label="Admin Email"
                  type="email"
                  placeholder="admin@acme.com"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <IDSInput
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  error={errors.password?.message}
                  {...register('password')}
                />
              </div>

            </IDSCardContent>

            <IDSCardFooter className="flex flex-col space-y-4">
              <IDSButton type="submit" className="w-full" isLoading={isSubmitting}>
                Create Company Account
              </IDSButton>
              <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-500">
                  Sign In
                </Link>
              </div>
            </IDSCardFooter>
          </form>
        </IDSCard>
      </div>
    </div>
  );
}
