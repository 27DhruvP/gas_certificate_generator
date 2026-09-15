import React from 'react';
import { Home, Building2, CheckCircle2, UserCheck } from 'lucide-react';

interface LandlordWorkSectionProps {
  inspectionRented: 'Yes' | 'No';
  landlordDifferent: boolean;
  setLandlordDifferent: (diff: boolean) => void;
  landlordNameTitle: string;
  setLandlordNameTitle: (val: string) => void;
  landlordAddress: string;
  setLandlordAddress: (val: string) => void;
  landlordPostcode: string;
  setLandlordPostcode: (val: string) => void;
  landlordTel: string;
  setLandlordTel: (val: string) => void;
  customerName: string;
  inspectionAddress?: string;
  inspectionPostcode?: string;
  inspectionTel?: string;
}

export const LandlordWorkSection: React.FC<LandlordWorkSectionProps> = ({
  inspectionRented,
  landlordDifferent,
  setLandlordDifferent,
  landlordNameTitle,
  setLandlordNameTitle,
  landlordAddress,
  setLandlordAddress,
  landlordPostcode,
  setLandlordPostcode,
  landlordTel,
  setLandlordTel,
  customerName,
  inspectionAddress = '',
  inspectionPostcode = '',
  inspectionTel = '',
}) => {
  const isRented = inspectionRented === 'Yes';

  return (
    <div className="space-y-4">
      {/* Conditional Landlord Details */}
      {!isRented ? (
        <div id="owner-occupied-notice" className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 shadow-2xs flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
          <div className="text-xs text-emerald-950">
            <span className="font-bold uppercase tracking-wider block text-emerald-900 mb-0.5">
              Owner-Occupied Property (Landlord Address Not Required)
            </span>
            <span>
              Because this is not a rented property, no separate landlord address is needed. The property owner&apos;s details from Step 1 ({customerName || 'Homeowner'}) will be recorded.
            </span>
          </div>
        </div>
      ) : (
        <div id="landlord-details-card" className="bg-slate-50 border border-slate-200/90 rounded-xl p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 pb-2.5 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-500 flex-shrink-0" />
              <div>
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Landlord / Letting Agent Details
                </span>
                <p className="text-[11px] text-slate-500">
                  Required for rented properties to appear on the Landlord Gas Safety Record
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {customerName && (
                <button
                  type="button"
                  onClick={() => {
                    setLandlordNameTitle(customerName);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded px-2 py-1 shadow-2xs transition"
                >
                  <UserCheck className="w-3 h-3 text-slate-600" />
                  Use Customer Name
                </button>
              )}
              {inspectionAddress && (
                <button
                  type="button"
                  onClick={() => {
                    setLandlordAddress(inspectionAddress);
                    if (inspectionPostcode) setLandlordPostcode(inspectionPostcode);
                    if (inspectionTel) setLandlordTel(inspectionTel);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded px-2 py-1 shadow-2xs transition"
                >
                  <Home className="w-3 h-3 text-slate-600" />
                  Same as Property Address
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="landlord-name-title-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Landlord / Letting Agent Name &amp; Title <span className="text-rose-600">*</span>
              </label>
              <input
                id="landlord-name-title-input"
                type="text"
                value={landlordNameTitle}
                onChange={(e) => {
                  setLandlordNameTitle(e.target.value);
                  setLandlordDifferent(true);
                }}
                placeholder="e.g. Oakwood Lettings Ltd / Mr J. Smith"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium"
              />
            </div>

            <div>
              <label htmlFor="landlord-address-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Landlord / Agent Address <span className="text-rose-600">*</span>
              </label>
              <input
                id="landlord-address-input"
                type="text"
                value={landlordAddress}
                onChange={(e) => {
                  setLandlordAddress(e.target.value);
                  setLandlordDifferent(true);
                }}
                placeholder="e.g. Suite 4, Victoria House, High Street"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium"
              />
            </div>

            <div>
              <label htmlFor="landlord-postcode-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Landlord Postcode <span className="text-rose-600">*</span>
              </label>
              <input
                id="landlord-postcode-input"
                type="text"
                value={landlordPostcode}
                onChange={(e) => {
                  setLandlordPostcode(e.target.value.toUpperCase());
                  setLandlordDifferent(true);
                }}
                placeholder="e.g. B2 4QQ"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono font-bold uppercase text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="landlord-tel-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                Landlord / Agent Tel
              </label>
              <input
                id="landlord-tel-input"
                type="tel"
                value={landlordTel}
                onChange={(e) => {
                  setLandlordTel(e.target.value);
                  setLandlordDifferent(true);
                }}
                placeholder="e.g. 0121 555 7890"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 font-medium"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

