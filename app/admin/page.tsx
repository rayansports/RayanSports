'use client';

import React, { useState, useEffect, Component, type ReactNode } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import AdminSidebar from '@/components/admin/AdminSidebar';
import DashboardTab from '@/components/admin/DashboardTab';
import InquiriesTab from '@/components/admin/InquiriesTab';
import SlideshowTab from '@/components/admin/SlideshowTab';
import ProductsTab from '@/components/admin/ProductsTab';
import SettingsTab from '@/components/admin/SettingsTab';
import UsersTab from '@/components/admin/UsersTab';
import OrdersTab from '@/components/admin/OrdersTab';
import PagesTab from '@/components/admin/PagesTab';
import { Menu, LogIn, ShieldCheck, AlertTriangle, Wrench } from 'lucide-react';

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

export default function AdminDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [boundaryKey, setBoundaryKey] = useState(0);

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
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans text-sm text-slate-500">
        Loading workspace...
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

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab setActiveTab={setActiveTab} />;
      case 'inquiries':
        return <InquiriesTab />;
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
        setActiveTab={setActiveTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        handleLogout={handleLogout}
        userEmail={user.email || ''}
      />

      <div className="flex-1 flex flex-col h-screen overflow-hidden print:overflow-visible print:h-auto">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 flex items-center gap-2">
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <span className="font-display font-semibold text-slate-900 capitalize">
                {activeTab.replace('-', ' ')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-600 hidden sm:block">
              {user.email}
            </span>
            <div className="w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center font-semibold text-xs">
              {(user.email || 'A').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:p-8 print:overflow-visible print:p-0 print:bg-white">
          <div className="max-w-7xl mx-auto pb-16 print:pb-0 print:max-w-none">
            <AdminErrorBoundary
              key={`${activeTab}-${boundaryKey}`}
              onReset={() => setBoundaryKey((k) => k + 1)}
            >
              {renderTabContent()}
            </AdminErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
