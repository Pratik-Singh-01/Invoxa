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
import { useAuthStore } from '../../store/auth/useAuthStore';
import { useTourStore } from '../../store/tour/useTourStore';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const startTour = useTourStore((state) => state.startTour);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      const body = await res.json();

      if (!res.ok) {
        throw new Error(body.message || 'Login failed');
      }

      setAuth(body.data.user, body.data.accessToken, body.data.refreshToken);
      toast.success('Successfully authenticated');
      
      // If user hasn't completed tour, start it
      if (!body.data.user.tourCompleted) {
        startTour();
      }
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during authentication');
    }
  };

  const handleExploreDemo = async () => {
    try {
      const res = await fetch('/api/v1/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const body = await res.json();

      if (!res.ok) {
        throw new Error(body.message || 'Demo login failed');
      }

      setAuth(body.data.user, body.data.accessToken, body.data.refreshToken);
      toast.success('Successfully authenticated as Demo User');
      
      // Trigger guided tour
      startTour();
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'An error occurred during demo authentication');
    }
  };

  const lastLogo = localStorage.getItem('invoxa_last_logo');

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center flex flex-col items-center">
          {lastLogo ? (
            <img src={lastLogo} alt="Logo" className="h-16 w-16 object-contain mb-4 rounded-xl shadow-sm bg-white dark:bg-slate-800 p-2 border border-slate-100 dark:border-slate-700" />
          ) : (
            <div className="h-12 w-12 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xl mb-4 shadow-sm">I</div>
          )}
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Sign in to Invoxa</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">The Modern Business Operating System</p>
        </div>

        <IDSCard>
          <IDSCardHeader>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Account Access</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Enter your credentials to manage your business operations</p>
          </IDSCardHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <IDSCardContent className="space-y-4 pt-4">
              <IDSInput
                label="Email address"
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
            </IDSCardContent>

            <IDSCardFooter className="flex flex-col space-y-4">
              <IDSButton type="submit" className="w-full" isLoading={isSubmitting}>
                Sign In
              </IDSButton>
              
              <IDSButton 
                type="button" 
                variant="outline" 
                className="w-full border-blue-200 text-blue-600 font-semibold flex items-center justify-center gap-2"
                onClick={handleExploreDemo}
              >
                🎯 Explore Demo
              </IDSButton>

              <div className="text-center text-xs text-slate-500 dark:text-slate-400">
                Don't have an account?{' '}
                <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-500">
                  Register Company
                </Link>
              </div>
            </IDSCardFooter>
          </form>
        </IDSCard>
      </div>
    </div>
  );
}
