'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  MessageSquare,
  Image as ImageIcon,
  Settings,
  Package,
  ShoppingCart,
  Users,
  LogOut,
  X,
  ChevronDown,
  Store,
  UserCircle,
  Briefcase,
  ArrowUpRight,
} from 'lucide-react';

interface AdminSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  handleLogout: () => void;
  userEmail?: string;
}

export default function AdminSidebar({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  handleLogout,
  userEmail,
}: AdminSidebarProps) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    storefront: true,
    crm: true,
    system: true,
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const navGroups = [
    {
      id: 'storefront',
      label: 'Operations',
      icon: Store,
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'orders', label: 'Orders', icon: ShoppingCart },
        { id: 'products', label: 'Products & Categories', icon: Package },
      ],
    },
    {
      id: 'crm',
      label: 'Customer Relations',
      icon: UserCircle,
      items: [{ id: 'inquiries', label: 'Quote Inquiries', icon: MessageSquare }],
    },
    {
      id: 'system',
      label: 'Administration',
      icon: Briefcase,
      items: [
        { id: 'slideshow', label: 'Slideshow CMS', icon: ImageIcon },
        { id: 'pages', label: 'CMS Pages', icon: Store },
        { id: 'users', label: 'Users & Roles', icon: Users },
        { id: 'settings', label: 'Platform Settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 bg-slate-950 text-white w-68 z-50 transform transition-transform duration-200 ease-out flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:shrink-0 print:hidden`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            Rayan<span className="text-brand-blue">Sports</span>
          </span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 py-5 flex flex-col gap-5 px-3 overflow-y-auto">
          {navGroups.map((group) => {
            const GroupIcon = group.icon;
            const isGroupOpen = openGroups[group.id];

            return (
              <div key={group.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex items-center justify-between px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors w-full text-left"
                >
                  <span className="flex items-center gap-2">
                    <GroupIcon className="w-3.5 h-3.5" />
                    <span>{group.label}</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      isGroupOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isGroupOpen && (
                  <div className="flex flex-col gap-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsOpen(false);
                          }}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-brand-blue text-white'
                              : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <Link
            href="/"
            className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors"
          >
            <span>View Live Storefront</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          {userEmail && (
            <div className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <div className="font-medium text-slate-200 truncate">{userEmail}</div>
              <div className="text-slate-400 mt-0.5">Authorized Admin</div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 px-4 py-2.5 w-full rounded-lg text-xs font-semibold text-red-300 hover:bg-red-600 hover:text-white border border-red-500/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
