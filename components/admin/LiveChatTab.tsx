'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  MessageCircle,
  Search,
  Send,
  CheckCircle2,
  RotateCcw,
  Trash2,
  ExternalLink,
  Mail,
  Phone,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Zap,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import { useAdminData } from './AdminDataProvider';
import { useAdminFeedback } from './AdminFeedback';
import {
  type ChatMessageRecord,
  type ChatRecord,
  buildWhatsAppUrl,
  copyTextSafe,
  extractFriendlyError,
  toDateSafe,
} from './types';

type ChatFilter = 'all' | 'open' | 'unread' | 'closed';

const QUICK_REPLIES = [
  'Hi! Please share your quantity, sizes, and logo so we can quote your best factory price.',
  'Our standard MOQ starts at 20 pcs per design with 14–18 days production lead time.',
  'We can prepare a physical sample in 7 days before starting bulk production.',
  'Feel free to share your tech pack on WhatsApp (+92 303 4707072) or email rayansportsofficial@gmail.com.',
];

function formatRelativeTime(value?: ChatRecord['updatedAt']): string {
  const date = toDateSafe(value);
  if (!date) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatMessageTime(value?: ChatMessageRecord['createdAt']): string {
  const date = toDateSafe(value);
  if (!date) return 'Sending…';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Real-time two-way buyer Live Chat inbox for the RayanSports Admin Dashboard.
 * Consumes the shared chats stream from AdminDataProvider and subscribes to
 * messages only for the currently selected conversation.
 */
export default function LiveChatTab() {
  const { chats, loadingChats, chatsError, unreadChatsCount, intent, setIntent } = useAdminData();
  const { success, error: showError, confirm } = useAdminFeedback();

  const [filter, setFilter] = useState<ChatFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);

  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const clearedUnreadKeyRef = useRef<string>('');

  // Handle focus-chat cross-tab intent (e.g. from Ctrl+K quick jump)
  useEffect(() => {
    if (intent?.type !== 'focus-chat') return;
    const targetId = intent.id;
    Promise.resolve().then(() => {
      setSelectedId(targetId);
      setMobileShowThread(true);
      setFilter('all');
      setIntent(null);
    });
  }, [intent, setIntent]);

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chats.filter((c) => {
      if (filter === 'open' && c.status !== 'open') return false;
      if (filter === 'closed' && c.status !== 'closed') return false;
      if (filter === 'unread' && !(c.status === 'open' && (c.unreadForAdmin ?? 0) > 0)) return false;
      if (!q) return true;
      return (
        (c.buyerName || '').toLowerCase().includes(q) ||
        (c.buyerEmail || '').toLowerCase().includes(q) ||
        (c.buyerPhone || '').toLowerCase().includes(q) ||
        (c.productContext || '').toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q)
      );
    });
  }, [chats, filter, search]);

  const activeChat = useMemo<ChatRecord | null>(() => {
    if (selectedId) {
      const exact = chats.find((c) => c.id === selectedId);
      if (exact) return exact;
    }
    return filteredChats[0] || null;
  }, [chats, filteredChats, selectedId]);

  const activeChatId = activeChat?.id ?? null;

  // Subscribe to bounded messages only for the selected conversation
  useEffect(() => {
    if (!db || !activeChatId) return;
    const firestoreDb = db;
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setLoadingMessages(true);
        setMessagesError(null);
      }
    });

    const msgQuery = query(
      collection(firestoreDb, 'chats', activeChatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150)
    );

    const unsub = onSnapshot(
      msgQuery,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessageRecord, 'id'>),
          }))
        );
        setLoadingMessages(false);
        setMessagesError(null);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `chats/${activeChatId}/messages`);
        } catch (wrapped) {
          setMessagesError(extractFriendlyError(wrapped, 'Unable to load conversation messages.'));
        }
        setLoadingMessages(false);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [activeChatId]);

  // Mark selected conversation read for admin once per unread value (never inside onSnapshot)
  useEffect(() => {
    if (!db || !activeChat) return;
    const unread = activeChat.unreadForAdmin ?? 0;
    if (unread <= 0) return;

    const dedupeKey = `${activeChat.id}:${unread}`;
    if (clearedUnreadKeyRef.current === dedupeKey) return;
    clearedUnreadKeyRef.current = dedupeKey;

    updateDoc(doc(db, 'chats', activeChat.id), {
      unreadForAdmin: 0,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      clearedUnreadKeyRef.current = '';
      try {
        handleFirestoreError(err, OperationType.UPDATE, `chats/${activeChat.id}`);
      } catch {
        // Non-blocking clear
      }
    });
  }, [activeChat]);

  // Auto-scroll conversation pane to newest message
  useEffect(() => {
    if (!activeChatId) return;
    const timer = setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => clearTimeout(timer);
  }, [activeChatId, messages.length]);

  const handleSendAdminReply = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    if (!db || !activeChat) return;
    const text = (overrideText ?? reply).trim().slice(0, 2000);
    if (!text) return;

    setSending(true);
    try {
      await addDoc(collection(db, 'chats', activeChat.id, 'messages'), {
        senderRole: 'admin',
        senderName: 'RayanSports Support',
        text,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'chats', activeChat.id), {
        status: 'open',
        lastMessage: text,
        lastSender: 'admin',
        unreadForAdmin: 0,
        unreadForBuyer: Math.min((activeChat.unreadForBuyer ?? 0) + 1, 10000),
        updatedAt: serverTimestamp(),
      });
      if (!overrideText) setReply('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `chats/${activeChat.id}/messages`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Could not send reply.'));
      }
    } finally {
      setSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!db || !activeChat) return;
    const nextStatus = activeChat.status === 'open' ? 'closed' : 'open';
    setUpdatingStatus(true);
    try {
      await updateDoc(doc(db, 'chats', activeChat.id), {
        status: nextStatus,
        unreadForAdmin: 0,
        updatedAt: serverTimestamp(),
      });
      success(nextStatus === 'closed' ? 'Conversation closed.' : 'Conversation reopened.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `chats/${activeChat.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Unable to update chat status.'));
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteChat = async () => {
    if (!db || !activeChat) return;
    const firestoreDb = db;
    const ok = await confirm({
      title: 'Delete Live Chat Thread?',
      description: `This permanently deletes the conversation with ${activeChat.buyerName} and all its messages.`,
      confirmLabel: 'Delete Chat',
      destructive: true,
    });
    if (!ok) return;

    try {
      const msgSnap = await getDocs(
        query(collection(firestoreDb, 'chats', activeChat.id, 'messages'), limit(150))
      );
      const batch = writeBatch(firestoreDb);
      msgSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(firestoreDb, 'chats', activeChat.id));
      await batch.commit();

      if (selectedId === activeChat.id) setSelectedId(null);
      setMessages([]);
      setMobileShowThread(false);
      success('Conversation deleted.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `chats/${activeChat.id}`);
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Could not delete conversation.'));
      }
    }
  };

  const openCount = chats.filter((c) => c.status === 'open').length;
  const closedCount = chats.filter((c) => c.status === 'closed').length;

  const filterOptions: { id: ChatFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: chats.length },
    { id: 'open', label: 'Open', count: openCount },
    { id: 'unread', label: 'Unread', count: unreadChatsCount },
    { id: 'closed', label: 'Closed', count: closedCount },
  ];

  const buyerWaUrl = activeChat?.buyerPhone
    ? buildWhatsAppUrl(
        activeChat.buyerPhone,
        `Hello ${activeChat.buyerName}, this is RayanSports following up on your live chat inquiry.`
      )
    : '';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Live Chat Inbox
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Reply instantly to buyers, clubs, and wholesale clients browsing the storefront.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            {openCount} Open
          </span>
          {unreadChatsCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-brand-blue font-semibold">
              {unreadChatsCount} Unread
            </span>
          )}
        </div>
      </div>

      {chatsError && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{chatsError}</span>
        </div>
      )}

      {/* Two-pane Inbox */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-[340px_1fr] h-[calc(100vh-230px)] min-h-[520px] max-h-[760px]">
        {/* Left: Conversations list */}
        <aside
          className={`border-r border-slate-200 flex flex-col min-h-0 ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3 border-b border-slate-200 space-y-2.5 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search buyer, product, message..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {filterOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    filter === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}{' '}
                  <span className="font-mono text-[11px] opacity-75">{opt.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingChats ? (
              <div className="p-8 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin text-brand-blue" />
                <span>Loading conversations…</span>
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-slate-700">No conversations yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  New messages sent from the website Live Chat widget will appear here instantly.
                </p>
              </div>
            ) : (
              filteredChats.map((c) => {
                const isSelected = c.id === activeChatId;
                const hasUnread = c.status === 'open' && (c.unreadForAdmin ?? 0) > 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left px-3.5 py-3 transition-colors flex flex-col gap-1 ${
                      isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            c.status === 'open' ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                        <span
                          className={`text-sm truncate ${
                            hasUnread ? 'font-bold text-slate-950' : 'font-semibold text-slate-800'
                          }`}
                        >
                          {c.buyerName || 'Website Visitor'}
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatRelativeTime(c.updatedAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-500 truncate flex-1">
                        {c.lastSender === 'admin' ? 'You: ' : ''}
                        {c.lastMessage || 'New chat started'}
                      </p>
                      {hasUnread && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand-blue text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {c.unreadForAdmin > 9 ? '9+' : c.unreadForAdmin}
                        </span>
                      )}
                    </div>

                    {c.productContext && (
                      <span className="text-[10px] text-slate-400 truncate">
                        {c.productContext}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Active conversation */}
        <section
          className={`flex flex-col min-h-0 bg-slate-50/60 ${
            !mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!activeChat ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mb-3 shadow-xs">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Select a conversation
              </h2>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                Pick a buyer chat from the left list to read messages, send instant replies, or move the inquiry to WhatsApp.
              </p>
            </div>
          ) : (
            <>
              {/* Conversation Header */}
              <header className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Back to chat list"
                    className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {(activeChat.buyerName || 'B').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-sm font-bold text-slate-900 truncate">
                        {activeChat.buyerName}
                      </h2>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          activeChat.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {activeChat.status === 'open' ? 'Open' : 'Closed'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                      {activeChat.buyerEmail && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextSafe(activeChat.buyerEmail || '');
                            if (ok) success('Email copied.');
                          }}
                          className="inline-flex items-center gap-1 hover:text-brand-blue truncate max-w-[180px]"
                          title="Copy email"
                        >
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{activeChat.buyerEmail}</span>
                        </button>
                      )}
                      {activeChat.buyerPhone && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextSafe(activeChat.buyerPhone || '');
                            if (ok) success('Phone copied.');
                          }}
                          className="inline-flex items-center gap-1 hover:text-brand-blue"
                          title="Copy phone"
                        >
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{activeChat.buyerPhone}</span>
                        </button>
                      )}
                      {activeChat.productContext && (
                        <span className="truncate max-w-[200px] text-slate-400">
                          From: {activeChat.productContext}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {buyerWaUrl && (
                    <a
                      href={buyerWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                    >
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={handleToggleStatus}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {activeChat.status === 'open' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Close</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5 text-brand-blue" />
                        <span>Reopen</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteChat}
                    aria-label="Delete conversation"
                    title="Delete conversation"
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </header>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messagesError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{messagesError}</span>
                  </div>
                )}

                {loadingMessages ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                    <Loader2 className="w-5 h-5 animate-spin text-brand-blue" />
                    <span>Loading messages…</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    No messages in this thread yet.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isAdmin = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                            isAdmin
                              ? 'bg-brand-blue text-white rounded-br-sm'
                              : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[11px] text-slate-400 mt-1 px-1">
                          {isAdmin ? 'You' : msg.senderName || activeChat.buyerName} ·{' '}
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={scrollEndRef} />
              </div>

              {/* Quick Canned Replies */}
              <div className="px-3.5 py-2 bg-white border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 shrink-0 mr-1">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  Quick:
                </span>
                {QUICK_REPLIES.map((snippet, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSendAdminReply(undefined, snippet)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-brand-blue text-slate-700 text-[11px] font-medium whitespace-nowrap transition-colors shrink-0 disabled:opacity-50"
                    title={snippet}
                  >
                    {snippet.slice(0, 36)}…
                  </button>
                ))}
              </div>

              {/* Reply Input */}
              <form
                onSubmit={handleSendAdminReply}
                className="p-3 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0"
              >
                <textarea
                  rows={1}
                  maxLength={2000}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendAdminReply();
                    }
                  }}
                  placeholder={
                    activeChat.status === 'closed'
                      ? 'Reply to reopen and message buyer…'
                      : 'Write a live reply… (Enter to send, Shift+Enter for new line)'
                  }
                  className="flex-1 max-h-28 min-h-[42px] px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !reply.trim()}
                  className="h-[42px] px-4 rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
