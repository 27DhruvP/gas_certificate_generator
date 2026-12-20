import React, { useState, useEffect } from 'react';
import { BusinessSettings } from '../../types';
import { api } from '../../services/api';
import { SignaturePad } from '../SignaturePad';
import { TeamSection } from './TeamSection';
import { Settings as SettingsIcon, Save, CheckCircle, RefreshCw, Shield, Building, Award, Receipt, Upload, Trash2 } from 'lucide-react';

// Shrinks an uploaded logo so it stays small in the database and in PDFs.
function readLogoFile(file: File, maxSize = 800): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not an image this browser can read'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const LogoUpload: React.FC<{
  label: string;
  hint: string;
  emptyText: string;
  value?: string;
  onChange: (logo: string) => void;
}> = ({ label, hint, emptyText, value, onChange }) => (
  <div className="sm:col-span-2">
    <span className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">{label}</span>
    <p className="text-[11px] text-slate-500 mb-1.5">{hint}</p>
    <div className="flex flex-wrap items-center gap-3">
      {value ? (
        <img src={value} alt={label} className="h-16 max-w-[240px] object-contain border border-slate-200 rounded-lg p-1 bg-white" />
      ) : (
        <span className="text-xs text-slate-500">{emptyText}</span>
      )}
      <label className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold border border-slate-300 shadow-2xs cursor-pointer">
        <Upload className="w-3.5 h-3.5 text-slate-500" />
        <span>{value ? 'Replace' : 'Upload image'}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            try {
              onChange(await readLogoFile(file));
            } catch (err: any) {
              alert(err.message);
            }
          }}
        />
      </label>
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-rose-600"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Remove</span>
        </button>
      )}
    </div>
  </div>
);

export const SettingsView: React.FC = () => {
  const [settings, setSettings] = useState<BusinessSettings>({
    id: 'default-settings',
    reg_no: '',
    engineer_name: '',
    gas_safe_licence_no: '',
    company_name: '',
    company_address: '',
    company_postcode: '',
    company_tel: '',
    default_signature_data: '',
    company_email: '',
    bank_account_name: '',
    bank_sort_code: '',
    bank_account_number: '',
    invoice_logo_data: '',
    invoice_gas_safe_logo_data: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    api.getSettings()
      .then((data) => {
        setSettings(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Error loading settings:', err);
        setIsLoading(false);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      setSaveSuccess(false);
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error('Error updating settings:', err);
      alert('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin mr-2 text-amber-500" />
        <span className="font-semibold text-sm">Loading engineer settings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-12 px-2.5 sm:px-6">
      {/* Header */}
      <div className="pt-2 sm:pt-4 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-b border-slate-200 mb-6">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center">
            <SettingsIcon className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-amber-500 flex-shrink-0" />
            Engineer &amp; Business Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            These business details automatically populate every new Gas Safety Certificate
          </p>
        </div>
      </div>

      {saveSuccess && (
        <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-300/80 rounded-xl shadow-2xs text-emerald-900 flex items-center space-x-2.5">
          <CheckCircle className="w-5 h-5 text-emerald-700 flex-shrink-0" />
          <span className="font-bold text-xs sm:text-sm">
            Engineer &amp; Business details saved successfully! All new certificates will use these details.
          </span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Gas Safe & Engineer Registration */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100">
            <Award className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Gas Safe Registration Details
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="engineer-name-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Gas Engineer Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="engineer-name-input"
                type="text"
                value={settings.engineer_name}
                onChange={(e) => setSettings({ ...settings, engineer_name: e.target.value })}
                placeholder="e.g. David Miller"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div>
              <label htmlFor="engineer-reg-no-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Gas Safe Register Number (Reg No) <span className="text-rose-500">*</span>
              </label>
              <input
                id="engineer-reg-no-input"
                type="text"
                value={settings.reg_no}
                onChange={(e) => setSettings({ ...settings, reg_no: e.target.value })}
                placeholder="e.g. 593821"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 font-bold focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="engineer-licence-no-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Gas Safe ID Card Licence No <span className="text-rose-500">*</span>
              </label>
              <input
                id="engineer-licence-no-input"
                type="text"
                value={settings.gas_safe_licence_no}
                onChange={(e) => setSettings({ ...settings, gas_safe_licence_no: e.target.value })}
                placeholder="e.g. 4129845"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>
          </div>
        </div>

        {/* Business / Trading Details */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100">
            <Building className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Company &amp; Contact Details
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="company-name-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Company / Trading Name
              </label>
              <input
                id="company-name-input"
                type="text"
                value={settings.company_name}
                onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                placeholder="e.g. Miller Gas & Heating Ltd"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="company-address-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Business Address
              </label>
              <input
                id="company-address-input"
                type="text"
                value={settings.company_address}
                onChange={(e) => setSettings({ ...settings, company_address: e.target.value })}
                placeholder="e.g. 14 High Street, Birmingham"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div>
              <label htmlFor="company-postcode-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Postcode
              </label>
              <input
                id="company-postcode-input"
                type="text"
                value={settings.company_postcode}
                onChange={(e) => setSettings({ ...settings, company_postcode: e.target.value.toUpperCase() })}
                placeholder="e.g. B1 1AA"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 uppercase font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div>
              <label htmlFor="company-tel-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Telephone Number
              </label>
              <input
                id="company-tel-input"
                type="tel"
                value={settings.company_tel}
                onChange={(e) => setSettings({ ...settings, company_tel: e.target.value })}
                placeholder="e.g. 07700 900123"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>
          </div>
        </div>

        {/* Invoice Details */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100">
            <Receipt className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">Invoice Details</h2>
          </div>
          <p className="text-xs text-slate-500">
            Printed on every invoice, together with the company name, address and phone number above.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="company-email-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Email Address
              </label>
              <input
                id="company-email-input"
                type="email"
                value={settings.company_email || ''}
                onChange={(e) => setSettings({ ...settings, company_email: e.target.value })}
                placeholder="e.g. you@example.com"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="bank-name-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Bank Account Name
              </label>
              <input
                id="bank-name-input"
                type="text"
                value={settings.bank_account_name || ''}
                onChange={(e) => setSettings({ ...settings, bank_account_name: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div>
              <label htmlFor="bank-sort-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Sort Code
              </label>
              <input
                id="bank-sort-input"
                type="text"
                inputMode="numeric"
                value={settings.bank_sort_code || ''}
                onChange={(e) => setSettings({ ...settings, bank_sort_code: e.target.value })}
                placeholder="e.g. 12-34-56"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <div>
              <label htmlFor="bank-account-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Account Number
              </label>
              <input
                id="bank-account-input"
                type="text"
                inputMode="numeric"
                value={settings.bank_account_number || ''}
                onChange={(e) => setSettings({ ...settings, bank_account_number: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 font-medium focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
              />
            </div>

            <LogoUpload
              label="Company Logo"
              hint="Centred at the top of every invoice."
              emptyText="No logo. Your company name is shown instead."
              value={settings.invoice_logo_data}
              onChange={(logo) => setSettings((prev) => ({ ...prev, invoice_logo_data: logo }))}
            />
            <LogoUpload
              label="Gas Safe Logo"
              hint="Top left of every invoice."
              emptyText="No logo. Nothing is shown in its place."
              value={settings.invoice_gas_safe_logo_data}
              onChange={(logo) => setSettings((prev) => ({ ...prev, invoice_gas_safe_logo_data: logo }))}
            />
          </div>
        </div>

        {/* Default Signature */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex items-center space-x-2 pb-2.5 border-b border-slate-100">
            <Shield className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">
              Saved Engineer Signature
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Save your signature once here so it can be applied to certificates automatically with a single tap.
          </p>

          <SignaturePad
            title="Engineer Signature"
            value={settings.default_signature_data}
            onChange={(sig) => setSettings({ ...settings, default_signature_data: sig })}
            height={110}
          />
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center space-x-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-2xs transition active:scale-95 disabled:opacity-50"
          >
            {isSaving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-amber-400" />
            )}
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      <div className="mt-8 pt-6 border-t border-slate-200">
        <h2 className="text-sm sm:text-base font-black text-slate-900 tracking-tight mb-4 flex items-center">
          <Shield className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-amber-500 flex-shrink-0" />
          Account &amp; Team Access
        </h2>
        <TeamSection />
      </div>
    </div>
  );
};
