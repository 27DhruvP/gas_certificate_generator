import React, { useState, useRef, useEffect } from 'react';
import { Certificate } from '../../types';
import { CertificateTemplate } from '../CertificateTemplate';
import { generateCertificatePDF, shareCertificatePDF } from '../../utils/pdfGenerator';
import { Download, Share2, Printer, ArrowLeft, ZoomIn, ZoomOut, Check, Loader2 } from 'lucide-react';

interface CertificatePreviewModalProps {
  certificate: Certificate;
  isOpen: boolean;
  onClose: () => void;
  onSaveAndGenerate: () => Promise<void>;
  isSaving: boolean;
  isSaved?: boolean;
  initialBlank?: boolean;
}

const CERT_WIDTH = 1123;
const CERT_HEIGHT = 794;

const calculateFitScale = () => {
  if (typeof window === 'undefined') return 0.65;
  const isMobile = window.innerWidth < 640;
  const padding = isMobile ? 24 : 64;
  const availableWidth = Math.max(280, window.innerWidth - padding);
  const scale = Math.min(1.0, Math.max(0.24, availableWidth / CERT_WIDTH));
  return Number(scale.toFixed(3));
};

export const CertificatePreviewModal: React.FC<CertificatePreviewModalProps> = ({
  certificate,
  isOpen,
  onClose,
  onSaveAndGenerate,
  isSaving,
  isSaved = false,
  initialBlank = false,
}) => {
  const [zoom, setZoom] = useState<number>(() => calculateFitScale());
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [lastPdfBlob, setLastPdfBlob] = useState<Blob | null>(null);
  const [canShare, setCanShare] = useState<boolean>(false);
  const [isViewBlank, setIsViewBlank] = useState<boolean>(initialBlank);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsViewBlank(initialBlank);
  }, [initialBlank, isOpen]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      setCanShare(true);
    }
  }, []);

  // Auto-fit scale on mobile open and reset scroll to top-left
  useEffect(() => {
    if (isOpen) {
      const fitScale = calculateFitScale();
      setZoom(fitScale);

      // Immediately reset scroll position so certificate is in view right away
      requestAnimationFrame(() => {
        if (previewContainerRef.current) {
          previewContainerRef.current.scrollTop = 0;
          previewContainerRef.current.scrollLeft = 0;
        }
      });
    }
  }, [isOpen]);

  // Adjust fit scale if device orientation changes or window resizes
  useEffect(() => {
    const handleResize = () => {
      if (isOpen) {
        setZoom(calculateFitScale());
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen]);

  if (!isOpen) return null;

  const scaledWidth = Math.round(CERT_WIDTH * zoom);
  const scaledHeight = Math.round(CERT_HEIGHT * zoom);

  const handleDownloadPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      const blob = await generateCertificatePDF({
        elementId: 'modal-cert-template',
        serialNo: isViewBlank ? 'BLANK-REGP45' : certificate.serial_no,
        customerName: isViewBlank ? 'Blank Template' : certificate.customer_name,
      });
      setLastPdfBlob(blob);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Failed to generate PDF. Please try again or use the Print button.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleShare = async () => {
    try {
      setIsGeneratingPDF(true);
      let blob = lastPdfBlob;
      if (!blob) {
        blob = await generateCertificatePDF({
          elementId: 'modal-cert-template',
          serialNo: isViewBlank ? 'BLANK-REGP45' : certificate.serial_no,
          customerName: isViewBlank ? 'Blank Template' : certificate.customer_name,
        });
        setLastPdfBlob(blob);
      }
      await shareCertificatePDF(
        blob,
        isViewBlank ? 'BLANK-REGP45' : certificate.serial_no,
        isViewBlank ? 'Blank Template' : certificate.customer_name
      );
    } catch (err) {
      console.error('Error sharing:', err);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleFit = () => {
    const fit = calculateFitScale();
    setZoom(fit);
    if (previewContainerRef.current) {
      previewContainerRef.current.scrollTop = 0;
      previewContainerRef.current.scrollLeft = 0;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/90 backdrop-blur-sm flex flex-col items-center p-2 sm:p-4">
      {/* Top Controls Bar */}
      <div className="w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-xl p-2.5 sm:p-3 mb-2 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-white flex-shrink-0">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition shadow-2xs active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Edit Form</span>
          </button>

          {/* Mode Switch: Completed vs Blank Template */}
          <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => setIsViewBlank(false)}
              className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                !isViewBlank
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Completed Record
            </button>
            <button
              type="button"
              onClick={() => setIsViewBlank(true)}
              className={`px-2.5 py-1 rounded-md font-bold transition cursor-pointer ${
                isViewBlank
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Blank REGP45 Template
            </button>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center space-x-1 bg-slate-800/90 border border-slate-700/80 px-1.5 py-1 rounded-lg shadow-2xs">
          <button
            type="button"
            onClick={() => setZoom((prev) => Math.max(0.2, Number((prev - 0.08).toFixed(2))))}
            className="p-1 hover:text-amber-400 text-slate-300 transition cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <span className="text-[11px] sm:text-xs font-mono font-bold text-slate-200 w-10 sm:w-12 text-center select-none">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((prev) => Math.min(1.3, Number((prev + 0.08).toFixed(2))))}
            className="p-1 hover:text-amber-400 text-slate-300 transition cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            onClick={handleFit}
            className="text-[10px] uppercase font-mono font-bold text-amber-400 hover:text-amber-300 px-1.5 py-0.5 rounded bg-slate-700/80 transition cursor-pointer"
            title="Fit to Screen"
          >
            Fit
          </button>
          <button
            type="button"
            onClick={() => setZoom(1.0)}
            className="hidden sm:inline-block text-[10px] uppercase font-mono font-bold text-slate-300 hover:text-white px-1.5 py-0.5 rounded bg-slate-700 transition cursor-pointer"
          >
            100%
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-1.5 sm:space-x-2">
          {canShare && (
            <button
              type="button"
              onClick={handleShare}
              disabled={isGeneratingPDF}
              className="flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition shadow-2xs active:scale-95 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Share</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition shadow-2xs active:scale-95 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Print</span>
          </button>

          {isViewBlank ? (
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isGeneratingPDF}
              className="flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold shadow-2xs transition active:scale-95 cursor-pointer"
            >
              {isGeneratingPDF ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Download Blank PDF</span>
            </button>
          ) : !isSaved ? (
            <button
              type="button"
              onClick={onSaveAndGenerate}
              disabled={isSaving || isGeneratingPDF}
              className="flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold shadow-2xs transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSaving || isGeneratingPDF ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Save &amp; PDF</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isGeneratingPDF}
              className="flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-2xs transition active:scale-95 cursor-pointer"
            >
              {isGeneratingPDF ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Download PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Certificate Sheet Display Box */}
      <div
        ref={previewContainerRef}
        className="w-full max-w-6xl flex-1 bg-slate-900/60 rounded-xl border border-slate-800 p-2 sm:p-4 overflow-auto"
      >
        <div className="min-w-full min-h-full flex items-start justify-center py-2">
          <div
            style={{
              width: `${scaledWidth}px`,
              height: `${scaledHeight}px`,
              position: 'relative',
              flexShrink: 0,
            }}
            className="shadow-2xl rounded-sm"
          >
            <div
              style={{
                width: `${CERT_WIDTH}px`,
                height: `${CERT_HEIGHT}px`,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                position: 'absolute',
                top: 0,
                left: 0,
              }}
            >
              <CertificateTemplate
                certificate={certificate}
                id="modal-cert-template"
                blank={isViewBlank}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info Notice */}
      <div className="text-center text-[11px] sm:text-xs text-slate-400 py-1 flex-shrink-0">
        UK CP12 Fixed Landscape Record (297mm × 210mm) • Ready for landlord/tenant signing
      </div>
    </div>
  );
};
