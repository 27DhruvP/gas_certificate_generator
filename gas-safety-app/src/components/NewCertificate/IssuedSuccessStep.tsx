import React, { useState, useRef, useEffect } from 'react';
import { Certificate } from '../../types';
import { CertificateTemplate } from '../CertificateTemplate';
import { generateCertificatePDF, shareCertificatePDF } from '../../utils/pdfGenerator';
import { Download, Share2, Printer, CheckCircle, PlusCircle, ListFilter, ZoomIn, ZoomOut, Maximize2, Loader2, Sparkles, FileCheck } from 'lucide-react';

interface IssuedSuccessStepProps {
  certificate: Certificate;
  onResetForNewCertificate: () => void;
  onViewCertificatesList?: () => void;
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

export const IssuedSuccessStep: React.FC<IssuedSuccessStepProps> = ({
  certificate,
  onResetForNewCertificate,
  onViewCertificatesList,
}) => {
  const [zoom, setZoom] = useState<number>(() => calculateFitScale());
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      setCanShare(true);
    }
  }, []);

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

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      const blob = await generateCertificatePDF({
        elementId: 'issued-page-cert-template',
        serialNo: certificate.serial_no,
        customerName: certificate.customer_name,
        skipDownload: false,
      });
      setPdfBlob(blob);
    } catch (err) {
      console.error('Failed to download PDF:', err);
      alert('Failed to generate PDF. Please try using the Print button.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleSharePDF = async () => {
    try {
      setIsSharing(true);
      setShareFeedback(null);
      let blob = pdfBlob;
      if (!blob) {
        blob = await generateCertificatePDF({
          elementId: 'issued-page-cert-template',
          serialNo: certificate.serial_no,
          customerName: certificate.customer_name,
          skipDownload: true,
        });
        setPdfBlob(blob);
      }

      const shared = await shareCertificatePDF(
        blob,
        certificate.serial_no || 'CP12',
        certificate.customer_name || 'Customer'
      );
      if (shared) {
        setShareFeedback('Shared successfully!');
        setTimeout(() => setShareFeedback(null), 4000);
      }
    } catch (err: any) {
      console.error('Failed to share PDF:', err);
      if (err.name !== 'AbortError') {
        alert('Could not open share menu. Downloading PDF instead.');
        handleDownloadPDF();
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      {/* 1. SUCCESS HERO BANNER */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-5 sm:p-7 shadow-lg relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0 shadow-inner">
              <CheckCircle className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-emerald-100 text-xs font-mono font-bold uppercase mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Officially Issued &amp; Saved</span>
              </div>
              <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight">
                Gas Safety Record Issued!
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 mt-1">
                Saved for <strong className="text-white">{certificate.customer_name}</strong> &bull; {certificate.inspection_address}
              </p>
            </div>
          </div>

          <div className="bg-black/25 backdrop-blur-sm p-3.5 rounded-xl border border-white/20 text-center sm:text-right">
            <span className="text-[10px] uppercase font-bold text-emerald-200 block">Certificate Reference</span>
            <div className="font-mono font-black text-lg sm:text-xl text-white tracking-wider">
              {certificate.report_ref_no || '45C'} - {certificate.serial_no}
            </div>
            <span className="text-[10px] text-emerald-200 block mt-0.5">
              Due Before: {certificate.next_inspection_date || 'In 12 Months'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. PRIMARY ACTIONS: DOWNLOAD & SHARE (NOW UNLOCKED) */}
      <div className="bg-white border-2 border-emerald-500/30 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-black text-slate-950 uppercase tracking-wide flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-emerald-600" />
              <span>Download or Share Record</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              The record is committed to database. You can now download the official high-resolution PDF or share it with the customer or landlord.
            </p>
          </div>
          {shareFeedback && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 animate-fade-in">
              {shareFeedback}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Download PDF Button */}
          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={isGeneratingPDF}
            className="flex items-center justify-center space-x-2 px-5 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-black text-sm shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isGeneratingPDF ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Download className="w-5 h-5" />
            )}
            <span>Download PDF</span>
          </button>

          {/* Share PDF Button */}
          <button
            type="button"
            onClick={handleSharePDF}
            disabled={isSharing || isGeneratingPDF}
            className="flex items-center justify-center space-x-2 px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-sm shadow-md transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isSharing ? (
              <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
            ) : (
              <Share2 className="w-5 h-5 text-amber-400" />
            )}
            <span>Share PDF</span>
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center space-x-2 px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm border border-slate-300 transition active:scale-95 cursor-pointer"
          >
            <Printer className="w-5 h-5 text-slate-700" />
            <span>Print Record</span>
          </button>
        </div>

        {/* Secondary Navigation */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onResetForNewCertificate}
            className="flex items-center space-x-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 py-1 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Another Certificate</span>
          </button>

          {onViewCertificatesList && (
            <button
              type="button"
              onClick={onViewCertificatesList}
              className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 py-1 cursor-pointer"
            >
              <ListFilter className="w-4 h-4" />
              <span>View All Saved Certificates</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. DOCUMENT VIEWER TOOLBAR */}
      <div className="bg-slate-900 text-white p-2.5 sm:p-3.5 rounded-xl border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono font-bold text-amber-400">
            OFFICIAL RECORD PREVIEW
          </span>
          <span className="text-xs text-slate-400">
            (Ref: {certificate.serial_no})
          </span>
        </div>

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
            className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            title="Fit to screen width"
          >
            Fit Mobile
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

      {/* 4. DOCUMENT DISPLAY CONTAINER */}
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
              id="issued-page-cert-template"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
