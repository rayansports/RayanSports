'use client';

import React, { useState, useEffect, useCallback, Component, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'motion/react';
import { signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import AdminSidebar from '@/components/admin/AdminSidebar';
import TabSkeleton from '@/components/admin/TabSkeleton';
import AdminCommandPalette from '@/components/admin/AdminCommandPalette';
import { AdminDataProvider, useAdminData } from '@/components/admin/AdminDataProvider';
import { AdminFeedbackProvider, useAdminFeedback } from '@/components/admin/AdminFeedback';
import type { AdminTabId } from '@/components/admin/types';
import {
  Menu,
  LogIn,
  ShieldCheck,
  AlertTriangle,
  Wrench,
  Search,
  RefreshCw,
  MessageSquare,
  MessageCircle,
  ShoppingCart,
} from 'lucide-react';

// Code-split every workspace tab so initial /admin load stays lightweight and fast
const DashboardTab = dynamic(() => import('@/components/admin/DashboardTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="dashboard" />,
});
const InquiriesTab = dynamic(() => import('@/components/admin/InquiriesTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="table" />,
});
const LiveChatTab = dynamic(() => import('@/components/admin/LiveChatTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="table" />,
});
const OrdersTab = dynamic(() => import('@/components/admin/OrdersTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="table" />,
});
const ProductsTab = dynamic(() => import('@/components/admin/ProductsTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="grid" />,
});
const SlideshowTab = dynamic(() => import('@/components/admin/SlideshowTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="grid" />,
});
const PagesTab = dynamic(() => import('@/components/admin/PagesTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="table" />,
});
const UsersTab = dynamic(() => import('@/components/admin/UsersTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="table" />,
});
const SettingsTab = dynamic(() => import('@/components/admin/SettingsTab'), {
  ssr: false,
  loading: () => <TabSkeleton variant="form" />,
});

const VALID_TABS: AdminTabId[] = [
  'dashboard',
  'orders',
  'products',
  'live-chat',
  'inquiries',
  'slideshow',
  'pages',
  'users',
  'settings',
];

const TAB_LABELS: Record<AdminTabId, string> = {
  dashboard: 'Dashboard',
  orders: 'Orders',
  products: 'Products & Categories',
  'live-chat': 'Live Chat',
  inquiries: 'Quote Inquiries',
  slideshow: 'Slideshow CMS',
  pages: 'CMS Pages',
  users: 'Users & Roles',
  settings: 'Platform Settings',
};

const STORAGE_TAB_KEY = 'rs_admin_active_tab';
const STORAGE_COLLAPSE_KEY = 'rs_admin_sidebar_collapsed';

function isValidTab(val: string | null): val is AdminTabId {
  return val !== null && (VALID_TABS as string[]).includes(val);
}

function readInitialTab(): AdminTabId {
  if (typeof window === 'undefined') return 'dashboard';
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (isValidTab(param)) return param;
    const saved = window.localStorage.getItem(STORAGE_TAB_KEY);
    if (isValidTab(saved)) return saved;
  } catch {
    // Storage unavailable
  }
  return 'dashboard';
}

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_COLLAPSE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AdminErrorBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white border border-red-200 rounded-xl p-8 max-w-xl mx-auto mt-10 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
            Unable to Complete Action
          </h2>
          <p className="text-sm text-slate-600 mb-6 break-words">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              this.props.onReset();
            }}
            className="px-5 py-2.5 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface AuthenticatedWorkspaceProps {
  user: User;
  handleLogout: () => Promise<void>;
}

/**
 * Inner authenticated workspace consuming shared live data and toast feedback.
 */
function AuthenticatedWorkspace({ user, handleLogout }: AuthenticatedWorkspaceProps) {
  const {
    newInquiriesCount,
    pendingOrdersCount,
    unreadChatsCount,
    refreshing,
    refreshCoreData,
    setIntent,
  } = useAdminData();
  const { success, error: showError } = useAdminFeedback();

  const [activeTab, setActiveTabState] = useState<AdminTabId>(readInitialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(readInitialCollapsed);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [boundaryKey, setBoundaryKey] = useState(0);

  const navigateToTab = useCallback((nextTab: string) => {
    const resolved: AdminTabId = isValidTab(nextTab) ? nextTab : 'dashboard';
    setActiveTabState(resolved);
    try {
      window.localStorage.setItem(STORAGE_TAB_KEY, resolved);
      const url = new URL(window.location.href);
      url.searchParams.set('tab', resolved);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // History/storage may be restricted
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_COLLAPSE_KEY, String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  // Global keyboard shortcut: Ctrl+K / Cmd+K opens quick jump palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleManualRefresh = async () => {
    try {
      await refreshCoreData();
      success('Data synced with latest records.');
    } catch {
      showError('Could not refresh records. Please check your connection.');
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab setActiveTab={navigateToTab} />;
      case 'live-chat':
        return <LiveChatTab />;
      case 'inquiries':
        return <InquiriesTab setActiveTab={navigateToTab} />;
      case 'orders':
        return <OrdersTab />;
      case 'slideshow':
        return <SlideshowTab />;
      case 'products':
        return <ProductsTab />;
      case 'settings':
        return <SettingsTab />;
      case 'users':
        return <UsersTab />;
      case 'pages':
        return <PagesTab />;
      default:
        return (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200 max-w-xl mx-auto mt-8">
            <div className="w-12 h-12 bg-brand-blue/10 text-brand-blue rounded-full flex items-center justify-center mx-auto mb-4">
              <Wrench className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 mb-2">
              Module Not Found
            </h2>
            <p className="text-sm text-slate-500">
              Select a workspace section from the sidebar to continue.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden print:overflow-visible print:h-auto print:bg-white">
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        collapsed={collapsed}
        toggleCollapsed={toggleCollapsed}
        handleLogout={handleLogout}
        userEmail={user.email || ''}
      />

      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0 print:overflow-visible print:h-auto">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between gap-3 px-4 lg:px-6 shrink-0 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline">Admin</span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {TAB_LABELS[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Jump search trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300 text-xs text-slate-600 transition-colors"
              aria-label="Quick search and jump"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden md:inline">Quick Jump</span>
              <kbd className="hidden md:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                Ctrl K
              </kbd>
            </button>

            {/* Quick alert buttons when unread chats, new quotes, or pending orders exist */}
            {unreadChatsCount > 0 && (
              <button
                type="button"
                onClick={() => navigateToTab('live-chat')}
                title={`${unreadChatsCount} unread live chat conversations`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{unreadChatsCount}</span>
              </button>
            )}

            {newInquiriesCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIntent({ type: 'filter-inquiries', status: 'new' });
                  navigateToTab('inquiries');
                }}
                title={`${newInquiriesCount} new quote inquiries`}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 text-brand-blue hover:bg-blue-100 text-xs font-semibold transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{newInquiriesCount}</span>
              </button>
            )}

            {pendingOrdersCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIntent({ type: 'filter-orders', status: 'pending' });
                  navigateToTab('orders');
                }}
                title={`${pendingOrdersCount} pending orders`}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-semibold transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{pendingOrdersCount}</span>
              </button>
            )}

            {/* Manual sync button */}
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              title="Sync latest data"
              aria-label="Sync latest data"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block mx-1" />

            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600 hidden xl:block max-w-[180px] truncate">
                {user.email}
              </span>
              <div
                className="w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center font-semibold text-xs shrink-0"
                title={user.email || 'Admin'}
              >
                {(user.email || 'A').charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:p-7 print:overflow-visible print:p-0 print:bg-white">
          <div className="max-w-7xl mx-auto pb-14 print:pb-0 print:max-w-none">
            <AdminErrorBoundary
              key={`${activeTab}-${boundaryKey}`}
              onReset={() => setBoundaryKey((k) => k + 1)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                >
                  {renderTabContent()}
                </motion.div>
              </AnimatePresence>
            </AdminErrorBoundary>
          </div>
        </main>
      </div>

      <AdminCommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigateToTab}
      />
    </div>
  );
}

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) {
      Promise.resolve().then(() => setLoadingUser(false));
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoadingUser(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    if (!auth || !googleProvider) return;
    try {
      setLoginError(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (error.code === 'auth/popup-closed-by-user') {
        setLoginError('Sign-in window closed before completing authentication.');
      } else if (error.code === 'auth/unauthorized-domain') {
        setLoginError(
          `Domain not authorized in Firebase Authentication (${window.location.hostname}). Add it in Firebase Console -> Authentication -> Settings -> Authorized Domains.`
        );
      } else if (error.message?.includes('cross-origin')) {
        setLoginError(
          'Popup sign-in may be blocked in this preview frame. Open the app in a new browser tab and try again.'
        );
      } else {
        setLoginError(error.message || 'Sign-in failed. Please try again.');
      }
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 font-sans gap-3">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-brand-blue rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Loading admin workspace...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 font-sans">
        <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-brand-blue/10 text-brand-blue flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mb-1">
            RayanSports Admin Portal
          </h1>
          <p className="text-sm text-slate-500 mb-8">
            Sign in with your authorized Google account to manage orders, inquiries, and catalog lines.
          </p>

          <button
            type="button"
            onClick={handleLogin}
            className="w-full inline-flex items-center justify-center gap-2.5 bg-slate-900 hover:bg-brand-blue text-white rounded-lg py-3.5 px-5 text-sm font-semibold transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>

          <p className="mt-6 text-xs text-slate-500 leading-relaxed text-left bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            If popup sign-in is blocked inside an embedded preview, open the application in a new browser tab and sign in there.
          </p>

          {loginError && (
            <div className="mt-4 p-3.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg text-left">
              {loginError}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <AdminFeedbackProvider>
      <AdminDataProvider>
        <AuthenticatedWorkspace user={user} handleLogout={handleLogout} />
      </AdminDataProvider>
    </AdminFeedbackProvider>
  );
}
