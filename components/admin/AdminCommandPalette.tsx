'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  LayoutDashboard,
  ShoppingCart,
  Package,
  MessageSquare,
  MessageCircle,
  Image as ImageIcon,
  FileText,
  Users,
  Settings,
  Plus,
  ExternalLink,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { useAdminData } from './AdminDataProvider';
import type { AdminTabId } from './types';

interface AdminCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: AdminTabId) => void;
}

interface CommandItem {
  id: string;
  group: 'Quick Actions' | 'Pages' | 'Live Chats' | 'Recent Inquiries' | 'Recent Orders' | 'Products';
  label: string;
  meta?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

/**
 * Keyboard-driven command palette (Ctrl+K / Cmd+K) for instant navigation,
 * quick record creation, and live search across inquiries, orders, chats, and products.
 */
export default function AdminCommandPalette({
  isOpen,
  onClose,
  onNavigate,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const { inquiries, orders, products, chats, setIntent } = useAdminData();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = setTimeout(() => {
      setQuery('');
      setActiveIndex(0);
      inputRef.current?.focus();
    }, 10);
    return () => clearTimeout(focusTimer);
  }, [isOpen]);

  const commands = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();

    const baseActions: CommandItem[] = [
      {
        id: 'act-new-order',
        group: 'Quick Actions',
        label: 'Create New Order',
        meta: 'Orders',
        icon: Plus,
        onSelect: () => {
          setIntent({ type: 'new-order' });
          onNavigate('orders');
        },
      },
      {
        id: 'act-new-product',
        group: 'Quick Actions',
        label: 'Add New Product',
        meta: 'Catalog',
        icon: Plus,
        onSelect: () => {
          setIntent({ type: 'new-product' });
          onNavigate('products');
        },
      },
      {
        id: 'act-new-category',
        group: 'Quick Actions',
        label: 'Add New Category',
        meta: 'Catalog',
        icon: Plus,
        onSelect: () => {
          setIntent({ type: 'new-category' });
          onNavigate('products');
        },
      },
      {
        id: 'act-new-page',
        group: 'Quick Actions',
        label: 'Create Custom CMS Page',
        meta: 'Pages',
        icon: Plus,
        onSelect: () => {
          setIntent({ type: 'new-page' });
          onNavigate('pages');
        },
      },
      {
        id: 'act-new-inquiries',
        group: 'Quick Actions',
        label: 'Review New Quote Inquiries',
        meta: 'Filter: New',
        icon: MessageSquare,
        onSelect: () => {
          setIntent({ type: 'filter-inquiries', status: 'new' });
          onNavigate('inquiries');
        },
      },
      {
        id: 'act-pending-orders',
        group: 'Quick Actions',
        label: 'Review Pending Orders',
        meta: 'Filter: Pending',
        icon: ShoppingCart,
        onSelect: () => {
          setIntent({ type: 'filter-orders', status: 'pending' });
          onNavigate('orders');
        },
      },
      {
        id: 'act-storefront',
        group: 'Quick Actions',
        label: 'Open Live Storefront',
        meta: 'Website',
        icon: ExternalLink,
        onSelect: () => {
          router.push('/');
        },
      },
    ];

    const navItems: CommandItem[] = [
      { id: 'nav-dashboard', group: 'Pages', label: 'Dashboard', meta: 'Overview', icon: LayoutDashboard, onSelect: () => onNavigate('dashboard') },
      { id: 'nav-orders', group: 'Pages', label: 'Orders', meta: 'Purchase Orders', icon: ShoppingCart, onSelect: () => onNavigate('orders') },
      { id: 'nav-products', group: 'Pages', label: 'Products & Categories', meta: 'Catalog', icon: Package, onSelect: () => onNavigate('products') },
      { id: 'nav-inquiries', group: 'Pages', label: 'Quote Inquiries', meta: 'Buyers & Leads', icon: MessageSquare, onSelect: () => onNavigate('inquiries') },
      { id: 'nav-live-chat', group: 'Pages', label: 'Live Chat', meta: 'Real-time Buyer Support', icon: MessageCircle, onSelect: () => onNavigate('live-chat') },
      { id: 'nav-slideshow', group: 'Pages', label: 'Slideshow CMS', meta: 'Hero Banners', icon: ImageIcon, onSelect: () => onNavigate('slideshow') },
      { id: 'nav-pages', group: 'Pages', label: 'CMS Pages', meta: 'Policies & Guides', icon: FileText, onSelect: () => onNavigate('pages') },
      { id: 'nav-users', group: 'Pages', label: 'Users & Roles', meta: 'Admins & Staff', icon: Users, onSelect: () => onNavigate('users') },
      { id: 'nav-settings', group: 'Pages', label: 'Platform Settings', meta: 'Contact & SEO', icon: Settings, onSelect: () => onNavigate('settings') },
    ];

    const chatItems: CommandItem[] = chats
      .filter(
        (c) =>
          !q ||
          (c.buyerName || '').toLowerCase().includes(q) ||
          (c.buyerEmail || '').toLowerCase().includes(q) ||
          (c.productContext || '').toLowerCase().includes(q) ||
          (c.lastMessage || '').toLowerCase().includes(q)
      )
      .slice(0, q ? 5 : 3)
      .map((c) => ({
        id: `chat-${c.id}`,
        group: 'Live Chats',
        label: c.buyerName || 'Website Visitor',
        meta: c.unreadForAdmin > 0 ? `${c.unreadForAdmin} unread · ${c.status}` : c.status,
        icon: MessageCircle,
        onSelect: () => {
          setIntent({ type: 'focus-chat', id: c.id });
          onNavigate('live-chat');
        },
      }));

    const inquiryItems: CommandItem[] = inquiries
      .filter(
        (inq) =>
          !q ||
          (inq.name || '').toLowerCase().includes(q) ||
          (inq.email || '').toLowerCase().includes(q) ||
          (inq.productName || '').toLowerCase().includes(q) ||
          (inq.country || '').toLowerCase().includes(q)
      )
      .slice(0, q ? 6 : 3)
      .map((inq) => ({
        id: `inq-${inq.id}`,
        group: 'Recent Inquiries',
        label: inq.name || 'Unnamed Buyer',
        meta: inq.productName || inq.email || 'Quote Inquiry',
        icon: MessageSquare,
        onSelect: () => {
          setIntent({ type: 'focus-inquiry', id: inq.id });
          onNavigate('inquiries');
        },
      }));

    const orderItems: CommandItem[] = orders
      .filter(
        (ord) =>
          !q ||
          (ord.orderNumber || '').toLowerCase().includes(q) ||
          (ord.customerName || '').toLowerCase().includes(q) ||
          (ord.customerEmail || '').toLowerCase().includes(q)
      )
      .slice(0, q ? 6 : 3)
      .map((ord) => ({
        id: `ord-${ord.id}`,
        group: 'Recent Orders',
        label: `${ord.orderNumber || ord.id} — ${ord.customerName}`,
        meta: `$${(ord.totalAmount || 0).toFixed(2)} · ${ord.status}`,
        icon: ShoppingCart,
        onSelect: () => {
          setIntent({ type: 'focus-order', id: ord.id });
          onNavigate('orders');
        },
      }));

    const productItems: CommandItem[] = q
      ? products
          .filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              (p.sku || '').toLowerCase().includes(q) ||
              p.slug.toLowerCase().includes(q)
          )
          .slice(0, 5)
          .map((p) => ({
            id: `prod-${p.id}`,
            group: 'Products',
            label: p.name,
            meta: p.sku || `/${p.slug}`,
            icon: Package,
            onSelect: () => onNavigate('products'),
          }))
      : [];

    const filteredActions = baseActions.filter(
      (a) => !q || a.label.toLowerCase().includes(q) || (a.meta || '').toLowerCase().includes(q)
    );
    const filteredNav = navItems.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || (n.meta || '').toLowerCase().includes(q)
    );

    return [
      ...filteredActions,
      ...filteredNav,
      ...chatItems,
      ...orderItems,
      ...inquiryItems,
      ...productItems,
    ];
  }, [query, inquiries, orders, products, chats, onNavigate, setIntent, router]);

  const safeIndex = activeIndex < commands.length ? activeIndex : 0;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (commands.length ? (prev + 1) % commands.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          commands.length ? (prev - 1 + commands.length) % commands.length : 0
        );
      } else if (e.key === 'Enter' && commands[safeIndex]) {
        e.preventDefault();
        commands[safeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, commands, safeIndex, onClose]);

  const groups = useMemo(() => {
    const map = new Map<string, { item: CommandItem; flatIdx: number }[]>();
    commands.forEach((item, flatIdx) => {
      const list = map.get(item.group) || [];
      list.push({ item, flatIdx });
      map.set(item.group, list);
    });
    return Array.from(map.entries());
  }, [commands]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-[95] bg-slate-950/50 backdrop-blur-[1px] flex items-start justify-center pt-[12vh] px-4 print:hidden"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label="Quick Jump Search"
            className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to page, action, order #, buyer, or product..."
                className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick jump"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-3">
              {groups.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No matches found for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                groups.map(([groupName, entries]) => (
                  <div key={groupName}>
                    <div className="px-3 py-1 text-[11px] font-semibold text-slate-500">
                      {groupName}
                    </div>
                    <div className="space-y-0.5">
                      {entries.map(({ item, flatIdx }) => {
                        const Icon = item.icon;
                        const active = flatIdx === safeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(flatIdx)}
                            onClick={() => {
                              item.onSelect();
                              onClose();
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition-colors ${
                              active
                                ? 'bg-blue-50 text-brand-blue'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active ? 'text-brand-blue' : 'text-slate-400'
                              }`}
                            />
                            <span className="flex-1 truncate font-medium">{item.label}</span>
                            {item.meta && (
                              <span
                                className={`text-xs truncate max-w-[160px] ${
                                  active ? 'text-brand-blue/80' : 'text-slate-400'
                                }`}
                              >
                                {item.meta}
                              </span>
                            )}
                            {active && <CornerDownLeft className="w-3.5 h-3.5 shrink-0 opacity-70" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
              <span>Use ↑ ↓ arrows to navigate, Enter to open</span>
              <span className="font-mono">Esc to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
