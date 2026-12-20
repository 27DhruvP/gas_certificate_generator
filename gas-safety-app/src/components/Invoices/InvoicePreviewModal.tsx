import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, Loader2, Share2 } from 'lucide-react';
import { InvoiceTemplate, InvoiceTemplateData, INVOICE_PAGE_HEIGHT, INVOICE_PAGE_WIDTH } from './InvoiceTemplate';
import { generateInvoicePDF, invoiceFileName, sharePDF } from '../../utils/pdfGenerator';

interface InvoicePreviewModalProps {
  invoice: InvoiceTemplateData;
  logoData?: string;
  gasSafeLogoData?: string;
  onClose: () => void;
  /** Present for an unsaved invoice: saves it, then the PDF is downloaded. Returns the saved invoice data. */
  onSave?: () => Promise<InvoiceTemplateData | null>;
  isSaving?: boolean;
  closeLabel?: string;
}

const TEMPLATE_ID = 'modal-invoice-template';

const fitScale = () => {
  if (typeof window === 'undefined') return 0.6;
  const padding = window.innerWidth < 640 ? 24 : 64;
  return Number(Math.min(1, Math.max(0.3, (window.innerWidth - padding) / INVOICE_PAGE_WIDTH)).toFixed(3));
};

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  logoData,
  gasSafeLogoData,
  onClose,
  onSave,
  isSaving = false,
  closeLabel = 'Back',
}) => {
  const [zoom, setZoom] = useState(fitScale);
  const [busy, setBusy] = useState(false);
  const [pageHeight, setPageHeight] = useState(INVOICE_PAGE_HEIGHT);
  const [shown, setShown] = useState<InvoiceTemplateData>(invoice);
  const pageRef = useRef<HTMLDivElement>(null);
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  useEffect(() => setShown(invoice), [invoice]);

  useEffect(() => {
    const onResize = () => setZoom(fitScale());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Long invoices can run past one A4 page; size the preview box to the real height.
  useEffect(() => {
    if (pageRef.current) setPageHeight(Math.max(INVOICE_PAGE_HEIGHT, pageRef.current.offsetHeight));
  }, [shown, logoData, gasSafeLogoData]);

  const waitForRender = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const handleDownload = async () => {
    setBusy(true);
    try {
      let data = shown;
      if (onSave) {
        const saved = await onSave();
        if (!saved) return;
        data = saved;
        setShown(saved);
        await waitForRender(); // let the saved invoice number render before capturing
      }
      await generateInvoicePDF({ elementId: TEMPLATE_ID, invoiceNo: data.invoice_no, customerName: data.bill_to_name });
    } catch (err: any) {
      console.error('Failed to generate invoice PDF:', err);
      alert(err.message || 'Failed to generate the PDF. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const blob = await generateInvoicePDF({
        elementId: TEMPLATE_ID,
        invoiceNo: shown.invoice_no,
        customerName: shown.bill_to_name,
        skipDownload: true,
      });
      await sharePDF(
        blob,
        invoiceFileName(shown.invoice_no, shown.bill_to_name),
        `Invoice ${shown.invoice_no}`,
        `Invoice ${shown.invoice_no} for ${shown.bill_to_name}`
      );
    } catch (err) {
      console.error('Error sharing invoice:', err);
    } finally {
      setBusy(false);
    }
  };

  const working = busy || isSaving;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/90 backdrop-blur-sm flex flex-col items-center p-2 sm:p-4">
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl p-2.5 sm:p-3 mb-2 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-white flex-shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{closeLabel}</span>
        </button>

        <div className="flex items-center space-x-1.5 sm:space-x-2">
          {canShare && !onSave && (
            <button
              type="button"
              onClick={handleShare}
              disabled={working}
              className="flex items-center space-x-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition active:scale-95 disabled:opacity-50"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Share</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            disabled={working}
            className={`flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 disabled:opacity-50 ${
              onSave ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {working ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{onSave ? 'Save & Download PDF' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      <div className="w-full max-w-4xl flex-1 bg-slate-900/60 rounded-xl border border-slate-800 p-2 sm:p-4 overflow-auto">
        <div className="min-w-full flex justify-center py-2">
          <div
            style={{ width: INVOICE_PAGE_WIDTH * zoom, height: pageHeight * zoom, position: 'relative', flexShrink: 0 }}
            className="shadow-2xl"
          >
            <div
              ref={pageRef}
              style={{ width: INVOICE_PAGE_WIDTH, transform: `scale(${zoom})`, transformOrigin: 'top left', position: 'absolute', top: 0, left: 0 }}
            >
              <InvoiceTemplate invoice={shown} logoData={logoData} gasSafeLogoData={gasSafeLogoData} id={TEMPLATE_ID} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
