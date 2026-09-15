import React, { useState, useRef, useEffect } from 'react';
import { Certificate } from '../../types';
import { CertificateTemplate } from '../CertificateTemplate';
import { ArrowLeft, ZoomIn, ZoomOut, Maximize2, ShieldCheck, Check, Loader2, AlertTriangle } from 'lucide-react';

interface PreviewVerificationStepProps {
  certificate: Certificate;
  onBackToEdit: () => void;
  onConfirmAndIssue: () => Promise<void>;
  isSaving: boolean;
  startMbar: string;
  finishMbar: string;
}

const CERT_WIDTH = 1123;
const CERT_HEIGHT = 794;

const calculateFitScale = () => {
  if (typeof window === 'undefined') return 0.65;
  const isMobile = window.innerWidth < 640;
  const padding = isMobile ? 24 : 48;
  const availableWidth = Math.max(280, window.innerWidth - padding);
  const scale = Math.min(1.0, Math.max(0.24, availableWidth / CERT_WIDTH));
  return Number(scale.toFixed(3));
};

export const PreviewVerificationStep: React.FC<PreviewVerificationStepProps> = ({
  certificate,
  onBackToEdit,
  onConfirmAndIssue,
  isSaving,
  startMbar,
  finishMbar,
}) => {
  const [zoom, setZoom] = useState<number>(() => calculateFitScale());
  const [confirmedCorrect, setConfirmedCorrect] = useState<boolean>(true);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-fit on mount and window resize
  useEffect(() => {
    const handleResize = () => setZoom(calculateFitScale());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleFit = () => {
    setZoom(calculateFitScale());
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
      containerRef.current.scrollLeft = 0;
    }
  };

  const scaledWidth = Math.round(CERT_WIDTH * zoom);
  const scaledHeight = Math.round(CERT_HEIGHT * zoom);

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-12">
      {/* 1. DOUBLE-CHECK DETAILS NOTICE BANNER */}
      <div className="bg-amber-500/10 border-2 border-amber-500/40 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-amber-500 text-slate-950 rounded-xl mt-0.5 flex-shrink-0 shadow-2xs">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <span>Preview &amp; Double-Check Details</span>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded-md">
                Step 2 of 3
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
              Please double-check that all recorded inspection details and test results are correct before issuing.
              If anything needs updating, click <strong className="text-slate-950 font-bold">Go Back to Edit</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* 2. PREVIEW TOOLBAR */}
      <div className="bg-slate-900 text-white p-2.5 sm:p-3.5 rounded-xl border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onBackToEdit}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg text-xs font-bold transition shadow-2xs active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>Back to Edit</span>
          </button>
          <span className="hidden sm:inline text-xs text-slate-400 font-mono">
            Ref: {certificate.report_ref_no || '45C'} - {certificate.serial_no}
          </span>
        </div>

        {/* Zoom & Fit Controls */}
        <div className="flex items-center space-x-1.5 bg-slate-800 px-2 py-1 rounded-lg border border-slate-700">
          <button
            type="button"
            onClick={() => setZoom((prev) => Math.max(0.2, Number((prev - 0.08).toFixed(2))))}
            className="p-1 text-slate-300 hover:text-white transition cursor-pointer"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono font-bold text-slate-200 w-12 text-center select-none">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((prev) => Math.min(1.4, Number((prev + 0.08).toFixed(2))))}
            className="p-1 text-slate-300 hover:text-white transition cursor-pointer"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <div className="h-4 w-[1px] bg-slate-700 mx-1" />
          <button
            type="button"
            onClick={handleFit}
            className="p-1 text-slate-300 hover:text-white transition cursor-pointer"
            title="Fit to window"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1.0)}
            className="hidden sm:inline-block text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-700 text-slate-200 hover:text-white transition cursor-pointer"
          >
            100%
          </button>
        </div>
      </div>

      {/* 3. DOCUMENT DISPLAY CONTAINER */}
      <div
        ref={containerRef}
        className="w-full overflow-x-auto bg-slate-950/95 rounded-2xl p-2 sm:p-6 border border-slate-800 shadow-2xl flex justify-center items-start min-h-[440px]"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div
          style={{
            width: scaledWidth,
            height: scaledHeight,
            transition: 'width 0.15s ease-out, height 0.15s ease-out',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              width: CERT_WIDTH,
              height: CERT_HEIGHT,
            }}
          >
            <CertificateTemplate
              certificate={certificate}
              id="preview-page-cert-template"
            />
          </div>
        </div>
      </div>

      {/* 4. CONFIRMATION & ISSUE ACTIONS */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
        {/* Verification Checkbox */}
        <label className="flex items-start space-x-3 cursor-pointer select-none bg-slate-50 p-3 rounded-xl border border-slate-200 hover:border-slate-300 transition">
          <input
            type="checkbox"
            checked={confirmedCorrect}
            onChange={(e) => setConfirmedCorrect(e.target.checked)}
            className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
          />
          <div className="text-xs sm:text-sm text-slate-800">
            <span className="font-bold text-slate-950 block">I confirm details are correct</span>
            <span className="text-slate-600 text-xs">
              All appliance inspection checks, tightness test pressures, and property details shown on the certificate are accurate.
            </span>
          </div>
        </label>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onBackToEdit}
            disabled={isSaving}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold shadow-2xs transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="w-4 h-4 text-slate-700" />
            <span>Go Back to Edit</span>
          </button>

          <button
            type="button"
            onClick={onConfirmAndIssue}
            disabled={!confirmedCorrect || isSaving}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white rounded-xl text-xs sm:text-sm font-black shadow-md transition active:scale-95 cursor-pointer disabled:cursor-not-allowed disabled:shadow-none"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Issuing Certificate...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>Confirm &amp; Issue Gas Safety Record</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
