import React, { useState, useEffect } from 'react';
import { Certificate } from '../../types';
import { api } from '../../services/api';
import { CertificatePreviewModal } from '../NewCertificate/CertificatePreviewModal';
import { FileText, Search, Download, Copy, Eye, Trash2, Calendar, MapPin, User, RefreshCw, Plus } from 'lucide-react';

interface CertificatesListViewProps {
  onCopyCertificate: (cert: Certificate) => void;
  onNewCertificateClick: () => void;
}

export const CertificatesListView: React.FC<CertificatesListViewProps> = ({
  onCopyCertificate,
  onNewCertificateClick,
}) => {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Preview modal state
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);

  const fetchCertificates = async () => {
    setIsLoading(true);
    try {
      const data = await api.getCertificates(undefined, undefined, searchQuery);
      setCertificates(data);
    } catch (err) {
      console.error('Error fetching certificates:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCertificates, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleDelete = async (cert: Certificate) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete Gas Safety Certificate #${cert.serial_no} for ${cert.customer_name}?`
    );
    if (!confirmed) return;

    try {
      await api.deleteCertificate(cert.id);
      fetchCertificates();
    } catch (err) {
      console.error('Error deleting certificate:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 px-2.5 sm:px-6">
      {/* Header */}
      <div className="pt-2 sm:pt-4 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-b border-slate-200 mb-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-amber-500 flex-shrink-0" />
            Certificate Records
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            View, download, print, or copy completed UK CP12 gas safety records
          </p>
        </div>

        <button
          type="button"
          onClick={onNewCertificateClick}
          className="w-full sm:w-auto inline-flex items-center justify-center space-x-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-2xs transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>New Certificate</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative mb-5">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by serial no, customer name, street, or postcode..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
        />
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mr-2 text-amber-500" />
          <span className="text-sm font-bold">Loading certificates...</span>
        </div>
      ) : certificates.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200/90 p-6 shadow-2xs">
          <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <h3 className="text-base font-bold text-slate-900">No certificates found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `No certificate matched "${searchQuery}".`
              : 'Create your first certificate in the New Certificate tab.'}
          </p>
          <button
            type="button"
            onClick={onNewCertificateClick}
            className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs shadow-2xs transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>Create First Certificate</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {certificates.map((cert) => {
            const hasUnsafe = cert.appliances.some((a) => a.appliance_safe === 'No');
            return (
              <div
                key={cert.id}
                className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs hover:shadow-xs hover:border-slate-400 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2.5">
                    <span className="font-mono font-bold text-sm text-slate-900 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-md shadow-2xs">
                      #{cert.serial_no}
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-500 flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      {cert.certificate_date}
                    </span>
                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                        hasUnsafe
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {hasUnsafe ? '⚠️ UNSAFE APPLIANCE' : '✓ ALL SAFE'}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-slate-900 flex items-center">
                    <User className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    <span>{cert.customer_name}</span>
                  </div>

                  <div className="text-xs text-slate-600 font-medium flex items-center">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    <span>
                      {cert.inspection_address}
                      {cert.inspection_postcode && `, ${cert.inspection_postcode}`}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-400 font-medium">
                    <span className="font-mono font-bold text-slate-600">{cert.appliances.length}</span> appliance(s) tested • Engineer: {cert.engineer_signed_name || cert.engineer_name}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <button
                    type="button"
                    onClick={() => setPreviewCert(cert)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-2xs active:scale-95"
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-400" />
                    <span>View / PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onCopyCertificate(cert)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 rounded-lg text-xs font-bold transition border border-slate-300 shadow-2xs active:scale-95"
                    title="Pre-fill new certificate with this data"
                  >
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy to New</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(cert)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition active:scale-95"
                    title="Delete certificate record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal for Saved Certificate */}
      {previewCert && (
        <CertificatePreviewModal
          certificate={previewCert}
          isOpen={!!previewCert}
          onClose={() => setPreviewCert(null)}
          onSaveAndGenerate={async () => {}}
          isSaving={false}
          isSaved={true}
        />
      )}
    </div>
  );
};
