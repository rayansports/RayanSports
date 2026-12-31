'use client';

import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COMPANY_INFO } from '@/lib/categories-data';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import { Check, Settings } from 'lucide-react';
import MediaUploader from './MediaUploader';
import TabSkeleton from './TabSkeleton';
import { useAdminFeedback } from './AdminFeedback';
import { extractFriendlyError } from './types';

interface SettingsFormState {
  companyName: string;
  contactWhatsapp: string;
  contactEmail: string;
  footerAddress: string;
  logoUrl: string;
  maintenanceMode: boolean;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTwitter: string;
  socialTiktok: string;
}

const DEFAULT_SETTINGS: SettingsFormState = {
  companyName: COMPANY_INFO.name,
  contactWhatsapp: COMPANY_INFO.whatsappRaw,
  contactEmail: COMPANY_INFO.email,
  footerAddress: COMPANY_INFO.address,
  logoUrl: '',
  maintenanceMode: false,
  seoTitle: `${COMPANY_INFO.name} — ${COMPANY_INFO.tagline}`,
  seoDescription:
    'RayanSports is a direct Sialkot custom sportswear manufacturer & exporter specializing in team uniforms, activewear, casual leisurewear, bags, and headwear.',
  seoKeywords:
    'RayanSports, custom sportswear manufacturer, team uniforms, activewear, tracksuits, sports bags, Sialkot sportswear',
  socialFacebook: '',
  socialInstagram: '',
  socialTwitter: '',
  socialTiktok: '',
};

export default function SettingsTab() {
  const { success, error: showError } = useAdminFeedback();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [formData, setFormData] = useState<SettingsFormState>(DEFAULT_SETTINGS);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const docSnap = await getDoc(doc(db, 'settings', 'primary'));
        if (docSnap.exists()) {
          const data = docSnap.data();
          setFormData({
            companyName:
              typeof data.companyName === 'string' && data.companyName
                ? data.companyName
                : DEFAULT_SETTINGS.companyName,
            contactWhatsapp:
              typeof data.contactWhatsapp === 'string' &&
              data.contactWhatsapp &&
              data.contactWhatsapp !== '923000000000'
                ? data.contactWhatsapp
                : DEFAULT_SETTINGS.contactWhatsapp,
            contactEmail:
              typeof data.contactEmail === 'string' && data.contactEmail
                ? data.contactEmail
                : DEFAULT_SETTINGS.contactEmail,
            footerAddress:
              typeof data.footerAddress === 'string' && data.footerAddress
                ? data.footerAddress
                : DEFAULT_SETTINGS.footerAddress,
            logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
            maintenanceMode: Boolean(data.maintenanceMode),
            seoTitle:
              typeof data.seoTitle === 'string'
                ? data.seoTitle
                : DEFAULT_SETTINGS.seoTitle,
            seoDescription:
              typeof data.seoDescription === 'string'
                ? data.seoDescription
                : DEFAULT_SETTINGS.seoDescription,
            seoKeywords:
              typeof data.seoKeywords === 'string'
                ? data.seoKeywords
                : DEFAULT_SETTINGS.seoKeywords,
            socialFacebook:
              typeof data.socialFacebook === 'string' ? data.socialFacebook : '',
            socialInstagram:
              typeof data.socialInstagram === 'string' ? data.socialInstagram : '',
            socialTwitter:
              typeof data.socialTwitter === 'string' ? data.socialTwitter : '',
            socialTiktok:
              typeof data.socialTiktok === 'string' ? data.socialTiktok : '',
          });
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Strictly emit only fields allowlisted in firestore.rules isValidSettings
      const cleanPayload: SettingsFormState = {
        companyName: formData.companyName.trim(),
        contactWhatsapp:
          formData.contactWhatsapp.replace(/[^0-9]/g, '') || COMPANY_INFO.whatsappRaw,
        contactEmail: formData.contactEmail.trim(),
        footerAddress: formData.footerAddress.trim(),
        logoUrl: formData.logoUrl.trim(),
        maintenanceMode: Boolean(formData.maintenanceMode),
        seoTitle: formData.seoTitle.trim(),
        seoDescription: formData.seoDescription.trim(),
        seoKeywords: formData.seoKeywords.trim(),
        socialFacebook: formData.socialFacebook.trim(),
        socialInstagram: formData.socialInstagram.trim(),
        socialTwitter: formData.socialTwitter.trim(),
        socialTiktok: formData.socialTiktok.trim(),
      };

      await setDoc(doc(db, 'settings', 'primary'), cleanPayload);
      setFormData(cleanPayload);
      setDirty(false);
      success('Platform settings saved.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'settings/primary');
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to save settings.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setDirty(true);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (loading) {
    return <TabSkeleton variant="form" />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-50 px-5 sm:px-7 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-4 h-4 text-brand-blue" />
              <span>Platform Settings</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Storefront branding, contact info, SEO metadata, and social links
            </p>
          </div>
          {dirty && (
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md">
              Unsaved changes
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-2">
                Company Logo
              </label>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {formData.logoUrl && (
                  <div className="w-24 h-24 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center p-2 shrink-0">
                    <img
                      src={formData.logoUrl}
                      alt="RayanSports Logo"
                      className="max-w-full max-h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                <div className="flex-1 w-full space-y-2.5">
                  <input
                    type="text"
                    name="logoUrl"
                    value={formData.logoUrl}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                    placeholder="Upload logo or paste image URL..."
                  />
                  <MediaUploader
                    accept="image/*"
                    label="Upload Primary Logo"
                    onUploadSuccess={(url) => {
                      setDirty(true);
                      setFormData({ ...formData, logoUrl: url });
                    }}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Company Name *
              </label>
              <input
                required
                type="text"
                name="companyName"
                value={formData.companyName}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Official WhatsApp (digits only, with country code) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">
                  +
                </span>
                <input
                  required
                  type="text"
                  name="contactWhatsapp"
                  value={formData.contactWhatsapp}
                  onChange={handleChange}
                  className="w-full border border-slate-300 rounded-lg p-2.5 pl-7 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  placeholder="923034707072"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Contact Email *
              </label>
              <input
                required
                type="email"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Factory &amp; Footer Address *
              </label>
              <textarea
                required
                name="footerAddress"
                value={formData.footerAddress}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                rows={2}
              />
            </div>

            <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Maintenance Mode</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toggle the maintenance flag in primary storefront configuration.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formData.maintenanceMode}
                onClick={() => {
                  setDirty(true);
                  setFormData({
                    ...formData,
                    maintenanceMode: !formData.maintenanceMode,
                  });
                }}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  formData.maintenanceMode ? 'bg-brand-blue' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform transform ${
                    formData.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="md:col-span-2 pt-2">
              <h3 className="font-display text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4">
                SEO Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    SEO Title
                  </label>
                  <input
                    type="text"
                    name="seoTitle"
                    value={formData.seoTitle}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    SEO Description
                  </label>
                  <textarea
                    name="seoDescription"
                    value={formData.seoDescription}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    SEO Keywords (comma separated)
                  </label>
                  <input
                    type="text"
                    name="seoKeywords"
                    value={formData.seoKeywords}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2 pt-2">
              <h3 className="font-display text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4">
                Social Media Links
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    name="socialFacebook"
                    value={formData.socialFacebook}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                    placeholder="https://facebook.com/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    name="socialInstagram"
                    value={formData.socialInstagram}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                    placeholder="https://instagram.com/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Twitter / X URL
                  </label>
                  <input
                    type="url"
                    name="socialTwitter"
                    value={formData.socialTwitter}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                    placeholder="https://x.com/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    TikTok URL
                  </label>
                  <input
                    type="url"
                    name="socialTiktok"
                    value={formData.socialTiktok}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none"
                    placeholder="https://tiktok.com/@..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-brand-blue text-white px-6 py-2.5 rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}