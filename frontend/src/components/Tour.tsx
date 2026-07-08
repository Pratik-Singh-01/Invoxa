import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../store/auth/useAuthStore';

interface TourStep {
  title: string;
  description: string;
  whyMatters: string;
  selector: string;
  route?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to Invoxa!",
    description: "Invoxa is a next-generation, minimal ERP designed to run your business with Vercel-like elegance and speed.",
    whyMatters: "No clutter, no heavy enterprise legacy code. Just high-fidelity business operations and real-time ledger intelligence.",
    selector: "body",
    route: "/"
  },
  {
    title: "Executive Command Center",
    description: "See your live performance metrics (Revenue, Expenses, Net Profit) and overall financial health at a glance.",
    whyMatters: "Stay on top of critical ratios like liquidity, profitability, and outstanding receivables without generating heavy reports.",
    selector: "#dashboard-metrics",
    route: "/"
  },
  {
    title: "Customers Master Registry",
    description: "Track and organize your B2B customers, credit accounts, and contact points in a streamlined, minimal list.",
    whyMatters: "Get instant access to customer ledger drawer details, tax GSTIN credentials, and outstanding balances without context-switching.",
    selector: "#customers-table-container",
    route: "/customers"
  },
  {
    title: "High-Density Inventory",
    description: "Manage products, track current stock volumes, set reorder points, and adjust quantities on the fly.",
    whyMatters: "Maintains optimal stock levels, highlights low-stock inventory, and computes real-time asset valuation.",
    selector: "#products-table-container",
    route: "/products"
  },
  {
    title: "Streamlined Vendor Procurement",
    description: "Issue purchase orders, track incoming supplier stock shipments, and track corporate accounts payable.",
    whyMatters: "Automates procurement validation, matching PO entries directly with incoming inventory levels.",
    selector: "#purchase-orders-table-container",
    route: "/purchase-orders"
  },
  {
    title: "Smart Invoicing & e-Invoice Automation",
    description: "Generate compliant customer invoices, apply customizable GST rates, and export professional PDF copies.",
    whyMatters: "Speeds up collection cycles and automatically logs government-compliant e-Invoice IRN details.",
    selector: "#invoices-table-container",
    route: "/invoices"
  },
  {
    title: "Interactive Analytics & PDF Exports",
    description: "Deep-dive into multi-metric financial charts. Switch instantly between Area, Line, Bar, and Pie visuals.",
    whyMatters: "Empowers executive decisions with real-time chart filters, JSON/CSV ledger exports, and PDF page prints.",
    selector: "#analytics-chart-container",
    route: "/reports"
  },
  {
    title: "No-Code Business Studio",
    description: "Configure company profiles, upload logos, customize theme variables, setup AI engines, and manage employee roles.",
    whyMatters: "Ensures the ERP molds itself to your brand identity and workspace structure without write-in code customizations.",
    selector: "#settings-tabs-container",
    route: "/settings"
  },
  {
    title: "AI Copilot Integration",
    description: "Interact with Google Gemini to summarize invoice logs, audit GST policies, write product details, or request guidance.",
    whyMatters: "Translates complex database parameters and operational logs into clear, actionable prose using advanced LLMs.",
    selector: "#ai-assistant-container",
    route: "/ai"
  },
  {
    title: "All Set!",
    description: "You have completed the core tour of Invoxa's business command capabilities.",
    whyMatters: "Launch your demonstration, showcase client reports, or run recruiter evaluations with full data fidelity.",
    selector: "body"
  }
];

export default function Tour({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAuthStore((state) => state.accessToken);
  const [currentStep, setCurrentStep] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  const step = TOUR_STEPS[currentStep];

  // Update spotlight element position
  const updateSpotlight = useCallback(() => {
    if (!isOpen || !step) return;

    if (step.selector === 'body' || step.selector === 'window') {
      setSpotlightRect(null);
      return;
    }

    const el = document.querySelector(step.selector);
    if (el) {
      // Scroll into view if needed
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      
      // Re-evaluate rect after scroll is done
      setTimeout(() => {
        const scrolledRect = el.getBoundingClientRect();
        setSpotlightRect({
          x: scrolledRect.left - 12,
          y: scrolledRect.top - 12,
          width: scrolledRect.width + 24,
          height: scrolledRect.height + 24
        });
      }, 300);
    } else {
      setSpotlightRect(null);
    }
  }, [isOpen, step]);

  // Handle route transition and update
  useEffect(() => {
    if (!isOpen) return;

    if (step.route && location.pathname !== step.route) {
      navigate(step.route);
      // Wait for page route transition and mount
      const timer = setTimeout(() => {
        updateSpotlight();
      }, 600);
      return () => clearTimeout(timer);
    } else {
      updateSpotlight();
    }
  }, [isOpen, currentStep, navigate, location.pathname, updateSpotlight]);

  // Window resize observer
  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener('resize', updateSpotlight);
    return () => window.removeEventListener('resize', updateSpotlight);
  }, [isOpen, updateSpotlight]);

  // Keyboard navigation listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep]);

  const handleNext = async () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      await finishTour();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const finishTour = async () => {
    localStorage.setItem('tourCompleted', 'true');
    if (token) {
      try {
        await fetch('/api/v1/auth/tour-completed', {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } catch (e) {
        console.error('Failed to save tour completion to DB', e);
      }
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Dark translucent overlay with cutout spotlight */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <mask id="spotlight-cutout">
            <rect width="100%" height="100%" fill="white" />
            {spotlightRect && (
              <rect 
                x={spotlightRect.x} 
                y={spotlightRect.y} 
                width={spotlightRect.width} 
                height={spotlightRect.height} 
                rx="16" 
                ry="16" 
                fill="black" 
              />
            )}
          </mask>
        </defs>
        <rect 
          width="100%" 
          height="100%" 
          fill="rgba(15, 23, 42, 0.75)" 
          mask="url(#spotlight-cutout)" 
          className="pointer-events-auto"
        />
      </svg>

      {/* Onboarding Dialog Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -15 }}
          transition={{ duration: 0.2 }}
          className="absolute bg-white border border-slate-200/80 shadow-2xl rounded-3xl p-6 md:p-8 w-[92vw] max-w-md pointer-events-auto"
          style={{
            left: spotlightRect 
              ? `${Math.min(window.innerWidth - 480, Math.max(24, spotlightRect.x + (spotlightRect.width / 2) - 224))}px` 
              : '50%',
            top: spotlightRect 
              ? `${Math.min(window.innerHeight - 340, Math.max(24, spotlightRect.y + spotlightRect.height + 24))}px` 
              : '50%',
            transform: spotlightRect ? 'none' : 'translate(-50%, -50%)',
            transition: 'left 0.3s ease, top 0.3s ease'
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
              Step {currentStep + 1} of {TOUR_STEPS.length}
            </span>
            <button 
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="mt-4 space-y-3">
            <h3 className="text-base font-bold text-slate-800 flex items-center">
              {currentStep === TOUR_STEPS.length - 1 && <CheckCircle2 className="h-5 w-5 mr-2 text-green-500" />}
              {step.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {step.description}
            </p>
            <div className="bg-slate-50 border border-slate-100 p-3 rounded-2xl">
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 block mb-0.5">Why it matters</span>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {step.whyMatters}
              </p>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
            <button 
              onClick={onClose}
              className="text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              Skip Tour
            </button>

            <div className="flex items-center space-x-2">
              {currentStep > 0 && (
                <button
                  onClick={handlePrev}
                  className="flex items-center justify-center p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}

              <button
                onClick={handleNext}
                className="flex items-center space-x-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all hover:shadow"
              >
                <span>{currentStep === TOUR_STEPS.length - 1 ? 'Finish Tour' : 'Next Step'}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
