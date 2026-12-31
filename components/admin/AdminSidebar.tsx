'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  MessageSquare,
  MessageCircle,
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
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAdminData } from './AdminDataProvider';
import type { AdminTabId } from './types';

interface AdminSidebarProps {
  activeTab: AdminTabId;
  setActiveTab: (tab: AdminTabId) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
  handleLogout: () => void;
  userEmail?: string;
}

export default function AdminSidebar({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
  collapsed,
  toggleCollapsed,
  handleLogout,
  userEmail,
}: AdminSidebarProps) {
  const { newInquiriesCount, pendingOrdersCount, unreadChatsCount } = useAdminData();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    storefront: true,
    crm: true,
    system: true,
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const navGroups: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    items: {
      id: AdminTabId;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      badgeTone?: 'blue' | 'amber' | 'emerald';
    }[];
  }[] = [
    {
      id: 'storefront',
      label: 'Operations',
      icon: Store,
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        {
          id: 'orders',
          label: 'Orders',
          icon: ShoppingCart,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
          badgeTone: 'amber',
        },
        { id: 'products', label: 'Products & Categories', icon: Package },
      ],
    },
    {
      id: 'crm',
      label: 'Customer Relations',
      icon: UserCircle,
      items: [
        {
          id: 'live-chat',
          label: 'Live Chat',
          icon: MessageCircle,
          badge: unreadChatsCount > 0 ? unreadChatsCount : undefined,
          badgeTone: 'emerald',
        },
        {
          id: 'inquiries',
          label: 'Quote Inquiries',
          icon: MessageSquare,
          badge: newInquiriesCount > 0 ? newInquiriesCount : undefined,
          badgeTone: 'blue',
        },
      ],
    },
    {
      id: 'system',
      label: 'Administration',
      icon: Briefcase,
      items: [
        { id: 'slideshow', label: 'Slideshow CMS', icon: ImageIcon },
        { id: 'pages', label: 'CMS Pages', icon: FileText },
        { id: 'users', label: 'Users & Roles', icon: Users },
        { id: 'settings', label: 'Platform Settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 bg-slate-950 text-white z-50 transform transition-all duration-200 ease-out flex flex-col ${
          isOpen ? 'translate-x-0 w-68' : '-translate-x-full w-68'
        } lg:translate-x-0 lg:static lg:shrink-0 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-64'
        } print:hidden`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 shrink-0">
          {!collapsed ? (
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap px-1">
              Rayan<span className="text-brand-blue">Sports</span>
            </span>
          ) : (
            <span className="font-display text-lg font-bold text-white mx-auto">
              R<span className="text-brand-blue">S</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="hidden lg:flex justify-center pt-3">
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav
          aria-label="Admin navigation"
          className="flex-1 py-4 flex flex-col gap-4 px-2.5 overflow-y-auto"
        >
          {navGroups.map((group) => {
            const GroupIcon = group.icon;
            const isGroupOpen = collapsed ? true : openGroups[group.id];

            return (
              <div key={group.id} className="flex flex-col gap-1">
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex items-center justify-between px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 transition-colors w-full text-left"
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
                )}

                {isGroupOpen && (
                  <div className="flex flex-col gap-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      const badgeClasses =
                        item.badgeTone === 'emerald'
                          ? isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-emerald-500/20 text-emerald-300'
                          : item.badgeTone === 'amber'
                          ? isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-500/20 text-amber-300'
                          : isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-sky-500/20 text-sky-300';

                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={collapsed ? item.label : undefined}
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsOpen(false);
                          }}
                          className={`relative flex items-center ${
                            collapsed ? 'lg:justify-center lg:px-2' : ''
                          } gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-brand-blue text-white'
                              : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {!collapsed && (
                            <span className="truncate flex-1 text-left">{item.label}</span>
                          )}
                          {item.badge !== undefined && (
                            <span
                              className={`font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                                collapsed
                                  ? 'lg:absolute lg:top-1 lg:right-1 lg:text-[9px] lg:px-1 lg:py-0'
                                  : ''
                              } ${badgeClasses}`}
                            >
                              {item.badge > 99 ? '99+' : item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2.5 shrink-0">
          <Link
            href="/"
            title={collapsed ? 'View Live Storefront' : undefined}
            className={`flex items-center ${
              collapsed ? 'lg:justify-center' : 'justify-between'
            } px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors`}
          >
            {!collapsed && <span>View Live Storefront</span>}
            <ArrowUpRight className="w-4 h-4 shrink-0" />
          </Link>

          {!collapsed && userEmail && (
            <div className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <div className="font-medium text-slate-200 truncate">{userEmail}</div>
              <div className="text-slate-400 mt-0.5">Authorized Admin</div>
            </div>
          )}

          <button
            type="button"
            title={collapsed ? 'Sign Out' : undefined}
            onClick={handleLogout}
            className={`flex items-center justify-center gap-2 ${
              collapsed ? 'lg:px-2' : 'px-4'
            } py-2.5 w-full rounded-lg text-xs font-semibold text-red-300 hover:bg-red-600 hover:text-white border border-red-500/30 transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
