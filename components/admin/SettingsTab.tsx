'use client';

import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COMPANY_INFO } from '@/lib/categories-data';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import { Check, Settings, AlertCircle, X } from 'lucide-react';
import MediaUploader from './MediaUploader';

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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState<SettingsFormState>(DEFAULT_SETTINGS);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const docRef = doc(db, 'settings', 'primary');
        const docSnap = await getDoc(docRef);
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
      } catch (error) {
        console.error('Error fetching settings:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMessage(null);

    try {
      // Strictly emit only fields allowlisted in firestore.rules isValidSettings
      const cleanPayload: SettingsFormState = {
        companyName: formData.companyName.trim(),
        contactWhatsapp: formData.contactWhatsapp.replace(/[^0-9]/g, '') || COMPANY_INFO.whatsappRaw,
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
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'settings/primary');
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to save settings.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-blue" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden hover:border-brand-blue/30 transition-colors">
        <div className="bg-slate-50 px-6 lg:px-8 py-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-blue" />
            RayanSports General Configuration
          </h2>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-sm">
            Primary Profile
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 lg:p-8 space-y-6">
          {errorMessage && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border bg-red-50 border-red-200 text-red-700 text-xs font-bold">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="p-1 rounded hover:bg-black/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Company Logo
              </label>
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                {formData.logoUrl && (
                  <div className="w-32 h-32 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center p-4 flex-shrink-0">
                    <img
                      src={formData.logoUrl}
                      alt="RayanSports Logo"
                      className="max-w-full max-h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                <div className="flex-1 w-full space-y-3">
                  <input
                    type="text"
                    name="logoUrl"
                    value={formData.logoUrl}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none"
                    placeholder="Upload logo or paste image URL..."
                  />
                  <MediaUploader
                    accept="image/*"
                    label="Upload Primary Logo"
                    onUploadSuccess={(url) =>
                      setFormData({ ...formData, logoUrl: url })
                    }
                  />
                  <p className="text-[10px] text-slate-400 font-medium">
                    Recommended size: 512x512px PNG or JPG.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Company Name
              </label>
              <input
                required
                type="text"
                name="companyName"
                value={formData.companyName}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Official WhatsApp (Country Code, Digits Only)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                  +
                </span>
                <input
                  required
                  type="text"
                  name="contactWhatsapp"
                  value={formData.contactWhatsapp}
                  onChange={handleChange}
                  className="w-full border border-slate-300 rounded-lg p-3 pl-7 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                  placeholder="923034707072"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Contact Email
              </label>
              <input
                required
                type="email"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Factory &amp; Footer Address
              </label>
              <textarea
                required
                name="footerAddress"
                value={formData.footerAddress}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                rows={3}
              />
            </div>

            {/* Maintenance Mode Toggle */}
            <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Maintenance Mode
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Toggle maintenance flag in primary storefront configuration.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    maintenanceMode: !formData.maintenanceMode,
                  })
                }
                className={`flex items-center justify-center p-1 rounded-full transition-colors w-12 h-6 ${
                  formData.maintenanceMode ? 'bg-brand-blue' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    formData.maintenanceMode ? 'translate-x-3' : '-translate-x-3'
                  }`}
                />
              </button>
            </div>

            <div className="md:col-span-2 mt-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4">
                SEO Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    SEO Title
                  </label>
                  <input
                    type="text"
                    name="seoTitle"
                    value={formData.seoTitle}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    SEO Description
                  </label>
                  <textarea
                    name="seoDescription"
                    value={formData.seoDescription}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    SEO Keywords (Comma Separated)
                  </label>
                  <input
                    type="text"
                    name="seoKeywords"
                    value={formData.seoKeywords}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                    placeholder="e.g. RayanSports, custom uniforms, activewear"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2 mt-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-4">
                Social Media Links
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    name="socialFacebook"
                    value={formData.socialFacebook}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                    placeholder="https://facebook.com/..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    name="socialInstagram"
                    value={formData.socialInstagram}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                    placeholder="https://instagram.com/..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Twitter/X URL
                  </label>
                  <input
                    type="url"
                    name="socialTwitter"
                    value={formData.socialTwitter}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                    placeholder="https://x.com/..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    TikTok URL
                  </label>
                  <input
                    type="url"
                    name="socialTiktok"
                    value={formData.socialTiktok}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-brand-blue outline-none transition-shadow hover:border-slate-400"
                    placeholder="https://tiktok.com/@..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
            <div>
              {success && (
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                  <Check className="w-3.5 h-3.5" /> Settings saved successfully
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={saving}
              className={`text-white px-8 py-3 rounded-lg text-xs font-black uppercase tracking-widest shadow-sm transition flex items-center gap-2 ${
                saving
                  ? 'bg-slate-400 cursor-not-allowed'
                  : 'bg-brand-blue hover:bg-blue-700 hover:shadow-md active:scale-95'
              }`}
            >
              {saving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" /> Save Primary Settings
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}