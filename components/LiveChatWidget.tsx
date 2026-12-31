'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  MessageCircle,
  Send,
  X,
  RotateCcw,
  ExternalLink,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import { COMPANY_INFO } from '@/lib/categories-data';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';

const STORAGE_CHAT_ID = 'rs_live_chat_id';
const STORAGE_BUYER_PROFILE = 'rs_live_chat_profile';

const CHAT_ID_PATTERN = /^chat-[a-f0-9-]+$/;

interface BuyerProfile {
  name: string;
  email: string;
  phone: string;
}

interface TimestampLike {
  toDate?: () => Date;
  seconds?: number;
}

interface ChatDoc {
  buyerName: string;
  buyerEmail?: string;
  buyerPhone?: string;
  productContext?: string;
  status: 'open' | 'closed';
  lastMessage: string;
  lastSender: 'buyer' | 'admin';
  unreadForAdmin: number;
  unreadForBuyer: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

interface ChatMessage {
  id: string;
  senderRole: 'buyer' | 'admin';
  senderName: string;
  text: string;
  createdAt?: TimestampLike;
}

function generateChatId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `chat-${crypto.randomUUID().toLowerCase()}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `chat-${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function formatMessageTime(value?: TimestampLike): string {
  if (!value) return 'Sending…';
  let date: Date | null = null;
  if (typeof value.toDate === 'function') {
    try {
      date = value.toDate();
    } catch {
      date = null;
    }
  } else if (typeof value.seconds === 'number') {
    date = new Date(value.seconds * 1000);
  }
  if (!date) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function readStoredChatId(): string | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_CHAT_ID);
    if (raw && raw.length >= 25 && raw.length <= 80 && CHAT_ID_PATTERN.test(raw)) {
      return raw;
    }
  } catch {
    // Storage unavailable
  }
  return null;
}

function readStoredProfile(): BuyerProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_BUYER_PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BuyerProfile>;
      return {
        name: typeof parsed.name === 'string' ? parsed.name.slice(0, 100) : '',
        email: typeof parsed.email === 'string' ? parsed.email.slice(0, 150) : '',
        phone: typeof parsed.phone === 'string' ? parsed.phone.slice(0, 50) : '',
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return { name: '', email: '', phone: '' };
}

function getPageProductContext(): string {
  if (typeof document === 'undefined') return '';
  const cleaned = document.title.replace(/\s*\|\s*RayanSports\s*$/i, '').trim();
  return cleaned.slice(0, 200);
}

/**
 * Floating real-time Live Chat launcher & drawer for storefront buyers.
 * Uses unguessable per-session capability IDs stored in localStorage and
 * two-way Firestore onSnapshot messaging with the RayanSports Admin Inbox.
 */
export default function LiveChatWidget() {
  const pathname = usePathname();
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [isOpen, setIsOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatDoc | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Pre-chat start form state
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [firstMessage, setFirstMessage] = useState('');

  // Active reply state
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const clearedUnreadForRef = useRef<number>(0);

  // Hydrate persisted chat session after client mount (avoids SSR mismatch & sync setState in effect)
  useEffect(() => {
    if (!isClient) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const savedId = readStoredChatId();
      const savedProfile = readStoredProfile();
      if (savedId) setChatId(savedId);
      if (savedProfile.name) setBuyerName(savedProfile.name);
      if (savedProfile.email) setBuyerEmail(savedProfile.email);
      if (savedProfile.phone) setBuyerPhone(savedProfile.phone);
    });
    return () => {
      active = false;
    };
  }, [isClient]);

  // Listen to parent chat thread metadata whenever a chat session exists (drives unread badge)
  useEffect(() => {
    if (!isClient || !db || !chatId) return;
    const chatRef = doc(db, 'chats', chatId);
    const unsub = onSnapshot(
      chatRef,
      (snap) => {
        if (!snap.exists()) {
          // Thread was removed by admin — reset cleanly so buyer can start a new chat
          try {
            window.localStorage.removeItem(STORAGE_CHAT_ID);
          } catch {
            // Ignore
          }
          setChat(null);
          setMessages([]);
          setChatId(null);
          return;
        }
        setChat(snap.data() as ChatDoc);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `chats/${chatId}`);
        } catch {
          setErrorMsg('Unable to sync live chat status. You can also message us on WhatsApp.');
        }
      }
    );
    return () => unsub();
  }, [isClient, chatId]);

  // Stream bounded messages only while the chat drawer is open (quota-efficient)
  useEffect(() => {
    if (!isClient || !db || !chatId || !isOpen) return;
    const firestoreDb = db;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoadingMessages(true);
    });

    const msgQuery = query(
      collection(firestoreDb, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    const unsub = onSnapshot(
      msgQuery,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          }))
        );
        setLoadingMessages(false);
        setErrorMsg(null);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`);
        } catch {
          setErrorMsg('Unable to load chat messages right now.');
        }
        setLoadingMessages(false);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [isClient, chatId, isOpen]);

  // Clear buyer unread count strictly when drawer is open and chat is open
  useEffect(() => {
    if (!isOpen || !db || !chatId || !chat) return;
    const unread = chat.unreadForBuyer ?? 0;
    if (chat.status !== 'open' || unread <= 0) {
      clearedUnreadForRef.current = 0;
      return;
    }
    if (clearedUnreadForRef.current === unread) return;
    clearedUnreadForRef.current = unread;

    updateDoc(doc(db, 'chats', chatId), {
      unreadForBuyer: 0,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      clearedUnreadForRef.current = 0;
      try {
        handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
      } catch {
        // Non-blocking UI clear
      }
    });
  }, [isOpen, chatId, chat]);

  // Scroll smoothly to newest message when messages change or drawer opens
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen, messages.length]);

  // Close drawer with Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Focus reply box when opening an active chat
  useEffect(() => {
    if (isOpen && chatId && chat?.status === 'open') {
      const timer = setTimeout(() => inputRef.current?.focus(), 140);
      return () => clearTimeout(timer);
    }
  }, [isOpen, chatId, chat?.status]);

  // Hide completely inside Admin Dashboard and before hydration
  if (!isClient || pathname?.startsWith('/admin')) {
    return null;
  }

  const unreadCount = chat && chat.status === 'open' ? Math.max(0, chat.unreadForBuyer ?? 0) : 0;

  const whatsappHref = `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
    `Hello RayanSports, I would like to discuss custom sportswear manufacturing (${getPageProductContext() || 'Website'}).`
  )}`;

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) {
      setErrorMsg('Live chat is temporarily unavailable. Please reach us on WhatsApp.');
      return;
    }

    const cleanName = buyerName.trim().slice(0, 100);
    const cleanEmail = buyerEmail.trim().slice(0, 150);
    const cleanPhone = buyerPhone.trim().slice(0, 50);
    const cleanText = firstMessage.trim().slice(0, 2000);

    if (!cleanName) {
      setErrorMsg('Please enter your name to start chatting.');
      return;
    }
    if (!cleanText) {
      setErrorMsg('Please write your message.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const newId = generateChatId();
    const productContext = getPageProductContext();

    try {
      const chatPayload: Record<string, unknown> = {
        buyerName: cleanName,
        status: 'open',
        lastMessage: cleanText,
        lastSender: 'buyer',
        unreadForAdmin: 1,
        unreadForBuyer: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanEmail) chatPayload.buyerEmail = cleanEmail;
      if (cleanPhone) chatPayload.buyerPhone = cleanPhone;
      if (productContext) chatPayload.productContext = productContext;

      // Sequential writes ensure exists(/chats/$(chatId)) passes for the first message rule
      await setDoc(doc(db, 'chats', newId), chatPayload);
      await addDoc(collection(db, 'chats', newId, 'messages'), {
        senderRole: 'buyer',
        senderName: cleanName,
        text: cleanText,
        createdAt: serverTimestamp(),
      });

      try {
        window.localStorage.setItem(STORAGE_CHAT_ID, newId);
        window.localStorage.setItem(
          STORAGE_BUYER_PROFILE,
          JSON.stringify({ name: cleanName, email: cleanEmail, phone: cleanPhone })
        );
      } catch {
        // Ignore storage error
      }

      setChatId(newId);
      setFirstMessage('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `chats/${newId}`);
      } catch {
        setErrorMsg('Could not start chat right now. Please try again or use WhatsApp.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!db || !chatId || !chat || chat.status !== 'open') return;
    const cleanText = draft.trim().slice(0, 2000);
    if (!cleanText) return;

    setSubmitting(true);
    setErrorMsg(null);
    const senderLabel = (chat.buyerName || buyerName || 'Buyer').trim().slice(0, 100);
    const nextAdminUnread = Math.min((chat.unreadForAdmin ?? 0) + 1, 10000);

    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        senderRole: 'buyer',
        senderName: senderLabel,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: cleanText,
        lastSender: 'buyer',
        unreadForAdmin: nextAdminUnread,
        updatedAt: serverTimestamp(),
      });
      setDraft('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}/messages`);
      } catch {
        setErrorMsg('Message could not be sent. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartNewThread = () => {
    try {
      window.localStorage.removeItem(STORAGE_CHAT_ID);
    } catch {
      // Ignore
    }
    setChatId(null);
    setChat(null);
    setMessages([]);
    setDraft('');
    setFirstMessage('');
    setErrorMsg(null);
    clearedUnreadForRef.current = 0;
  };

  return (
    <div className="print:hidden">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            aria-label="RayanSports Live Chat"
            className="fixed bottom-[88px] sm:bottom-[76px] right-3 sm:right-5 z-50 w-[calc(100vw-24px)] sm:w-[380px] max-w-[400px] h-[min(560px,calc(100vh-120px))] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="bg-slate-950 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <h2 className="font-display text-sm font-bold tracking-tight truncate">
                    RayanSports Live Chat
                  </h2>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">
                  Direct support with our Sialkot export team
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Switch to WhatsApp"
                  aria-label="Switch to WhatsApp"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors"
                >
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Minimize live chat"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Body */}
            {!chatId ? (
              <form
                onSubmit={handleStartChat}
                className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-slate-50"
              >
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 leading-relaxed">
                  Have questions about custom team uniforms, fabric GSM, MOQ, pricing, or worldwide shipping? Send a live message to our team.
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 text-red-700 p-2.5 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="lc-name" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Your Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="lc-name"
                    type="text"
                    required
                    maxLength={100}
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="lc-email" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Email (optional)
                    </label>
                    <input
                      id="lc-email"
                      type="email"
                      maxLength={150}
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                    />
                  </div>
                  <div>
                    <label htmlFor="lc-phone" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      WhatsApp (optional)
                    </label>
                    <input
                      id="lc-phone"
                      type="tel"
                      maxLength={50}
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="+44 7700..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                    />
                  </div>
                </div>

                <div className="flex-1 flex flex-col">
                  <label htmlFor="lc-message" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="lc-message"
                    required
                    rows={3}
                    maxLength={2000}
                    value={firstMessage}
                    onChange={(e) => setFirstMessage(e.target.value)}
                    placeholder="Tell us the product, quantity, or question you have..."
                    className="w-full flex-1 min-h-[84px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-brand-blue hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Starting Chat…</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Start Live Chat</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <>
                {/* Messages Stream */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50">
                  {chat?.productContext && (
                    <div className="text-[11px] text-slate-500 text-center bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                      Topic: <span className="font-medium text-slate-700">{chat.productContext}</span>
                    </div>
                  )}

                  {loadingMessages ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                      <Loader2 className="w-5 h-5 animate-spin text-brand-blue" />
                      <span>Connecting to live chat…</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-500">
                      Connected. Send a message below and our team will reply right here.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isBuyer = msg.senderRole === 'buyer';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isBuyer ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                              isBuyer
                                ? 'bg-brand-blue text-white rounded-br-sm'
                                : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                            }`}
                          >
                            {msg.text}
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 px-1">
                            {isBuyer ? 'You' : msg.senderName || 'RayanSports'} ·{' '}
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={scrollEndRef} />
                </div>

                {errorMsg && (
                  <div className="px-3.5 py-2 bg-red-50 border-t border-red-200 text-[11px] text-red-700 flex items-center gap-2 shrink-0">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{errorMsg}</span>
                  </div>
                )}

                {/* Closed notice OR Reply composer */}
                {chat?.status === 'closed' ? (
                  <div className="p-3.5 bg-white border-t border-slate-200 text-center space-y-2.5 shrink-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>This conversation has been closed by support.</span>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleStartNewThread}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-blue hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Start New Chat</span>
                      </button>
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                      >
                        <span>WhatsApp</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSendReply}
                    className="p-2.5 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0"
                  >
                    <textarea
                      ref={inputRef}
                      rows={1}
                      maxLength={2000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendReply();
                        }
                      }}
                      placeholder="Write a message… (Enter to send)"
                      className="flex-1 max-h-24 min-h-[40px] px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={submitting || !draft.trim()}
                      aria-label="Send message"
                      className="h-10 w-10 rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </form>
                )}
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Live Chat' : 'Open Live Chat with RayanSports'}
        className="fixed bottom-20 sm:bottom-5 right-4 sm:right-5 z-40 inline-flex items-center gap-2 bg-brand-blue hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-xl transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue whitespace-nowrap"
      >
        {isOpen ? (
          <>
            <X className="w-5 h-5 shrink-0" />
            <span className="text-xs font-semibold tracking-wide">Close</span>
          </>
        ) : (
          <>
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span className="text-xs font-semibold tracking-wide">Live Chat</span>
            {unreadCount > 0 && (
              <span className="ml-0.5 min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </>
        )}
      </button>
    </div>
  );
}
