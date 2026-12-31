'use client';

import { useState } from 'react';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { CheckCircle2, MessageCircle, Send } from 'lucide-react';
import { db } from '@/lib/firebase';
import { COMPANY_INFO } from '@/lib/categories-data';

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prefilledWhatsappHref = `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
    [
      'Hello RayanSports, I have an inquiry:',
      subject.trim() ? `Subject: ${subject.trim()}` : '',
      name.trim() ? `Name: ${name.trim()}` : '',
      country.trim() ? `Country: ${country.trim()}` : '',
      message.trim() ? `Details: ${message.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) {
      setError('Database connection is still initializing. Please try again in a moment.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const inquiryId = uuidv4();
      await setDoc(doc(collection(db, 'inquiries'), inquiryId), {
        productName: subject.trim() || 'General Manufacturing Inquiry',
        quantity: 'General Inquiry',
        size: 'Custom',
        fabric: 'TBD',
        printingMethod: 'TBD',
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || COMPANY_INFO.whatsappDisplay,
        country: country.trim() || 'International',
        message: message.trim(),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setCountry('');
      setSubject('');
      setMessage('');
    } catch (err) {
      console.error('Contact submission error:', err);
      setError('Unable to send message right now. Please message us directly on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-8 sm:p-10 text-center flex flex-col items-center justify-center h-full">
        <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-display text-xl font-bold text-white mb-2">Inquiry Received</h3>
        <p className="text-sm text-slate-300 max-w-sm mb-6">
          Thank you for reaching out to RayanSports. Our export desk will respond within 24 hours.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="flex-1 px-4 py-2.5 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            Send Another Message
          </button>
          <a
            href={COMPANY_INFO.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 px-4 py-2.5 border border-emerald-500 text-emerald-400 text-xs font-semibold rounded-lg hover:bg-emerald-500 hover:text-white transition-colors"
          >
            Open WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-8 sm:p-10 space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Send Us a Message</h2>
        <p className="text-xs text-slate-400 mt-1">
          Direct factory contact for samples, MOQs, and wholesale quotes.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-medium text-slate-300 mb-1.5">
            Full Name *
          </label>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            required
            type="text"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
            placeholder="Alex Morgan"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-medium text-slate-300 mb-1.5">
            Email *
          </label>
          <input
            id="contact-email"
            name="email"
            autoComplete="email"
            required
            type="email"
            maxLength={150}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
            placeholder="buyer@club.com"
          />
        </div>
        <div>
          <label htmlFor="contact-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
            Phone / WhatsApp *
          </label>
          <input
            id="contact-phone"
            name="phone"
            autoComplete="tel"
            required
            type="tel"
            maxLength={50}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
            placeholder="+1 555 234 5678"
          />
        </div>
        <div>
          <label htmlFor="contact-country" className="block text-xs font-medium text-slate-300 mb-1.5">
            Country *
          </label>
          <input
            id="contact-country"
            name="country"
            autoComplete="country-name"
            required
            type="text"
            maxLength={100}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
            placeholder="USA, UK, Australia..."
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-medium text-slate-300 mb-1.5">
          Subject / Product Line *
        </label>
        <input
          id="contact-subject"
          name="subject"
          required
          type="text"
          maxLength={200}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
          placeholder="Custom Team Uniforms / OEM Inquiry"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-medium text-slate-300 mb-1.5">
          Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={4}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
          placeholder="Tell us about your order volume, timeline, or sample requirements..."
        />
      </div>

      <div className="pt-2 flex flex-col sm:flex-row gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 inline-flex justify-center items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white bg-brand-blue hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{submitting ? 'Sending...' : 'Submit Inquiry'}</span>
        </button>
        <a
          href={prefilledWhatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex justify-center items-center gap-2 px-5 py-3 border border-emerald-500 rounded-lg text-sm font-semibold text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp Direct</span>
        </a>
      </div>
    </form>
  );
}
