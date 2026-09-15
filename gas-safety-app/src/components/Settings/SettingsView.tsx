import React, { useState, useEffect } from 'react';
import { BusinessSettings } from '../../types';
import { api } from '../../services/api';
import { SignaturePad } from '../SignaturePad';
import { TeamSection } from './TeamSection';
import { Settings as SettingsIcon, Save, CheckCircle, RefreshCw, Shield, Building, Phone, MapPin, Award } from 'lucide-react';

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
