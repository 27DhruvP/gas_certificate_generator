import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

export interface GeneratePDFOptions {
  elementId: string;
  fileName?: string;
  serialNo?: string;
  customerName?: string;
  skipDownload?: boolean;
}

interface RenderPageOptions {
  element: HTMLElement;
  orientation: 'landscape' | 'portrait';
  fileName: string;
  skipDownload?: boolean;
}

// A4 in millimetres
const A4 = {
  landscape: { width: 297, height: 210 },
  portrait: { width: 210, height: 297 },
};

/**
 * Renders an on-screen A4 template to a one-page A4 PDF.
 * The element is cloned into an off-screen container of exact A4 width so
 * the current screen size / zoom doesn't affect the output. If a portrait
 * page's content runs taller than A4, it is scaled down to fit one page.
 */
async function renderElementToPDF({ element, orientation, fileName, skipDownload }: RenderPageOptions): Promise<Blob> {
  const page = A4[orientation];
  const clone = element.cloneNode(true) as HTMLElement;
  clone.id = `${element.id}-render-clone`;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = `${page.width}mm`;
  if (orientation === 'landscape') {
    container.style.height = `${page.height}mm`;
    container.style.overflow = 'hidden';
  }
  container.style.zIndex = '-9999';
  container.style.backgroundColor = '#ffffff';

  container.appendChild(clone);
  document.body.appendChild(container);

  try {
    // Wait for fonts and images to load
    await new Promise((resolve) => setTimeout(resolve, 150));

    const pxWidth = clone.offsetWidth || Math.round(page.width * 3.7795);
    const pxHeight = clone.offsetHeight || Math.round(page.height * 3.7795);

    // Render high-resolution canvas with html2canvas-pro (native oklch & modern CSS color support)
    const canvas = await html2canvas(clone, {
      scale: 2.5,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: pxWidth,
      height: pxHeight,
      windowWidth: Math.max(1200, pxWidth + 50),
      windowHeight: Math.max(850, pxHeight + 50),
    });

    const pdf = new jsPDF({ orientation, unit: 'mm', format: 'a4', compress: true });

    // Fit the image to the page width; shrink further if it is taller than the page.
    let drawWidth = page.width;
    let drawHeight = (canvas.height / canvas.width) * page.width;
    if (drawHeight > page.height) {
      drawWidth = drawWidth * (page.height / drawHeight);
      drawHeight = page.height;
    }
    const offsetX = (page.width - drawWidth) / 2;

    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    pdf.addImage(imgData, 'JPEG', offsetX, 0, drawWidth, drawHeight, undefined, 'FAST');

    if (!skipDownload) {
      pdf.save(fileName);
    }
    return pdf.output('blob');
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

function certificateFileName(serialNo: string, customerName: string): string {
  const cleanCustomer = customerName ? customerName.replace(/[^a-zA-Z0-9]/g, '_') : 'Customer';
  const cleanSerial = serialNo ? serialNo.replace(/[^a-zA-Z0-9]/g, '') : 'CP12';
  return `Gas_Safety_Certificate_${cleanSerial}_${cleanCustomer}.pdf`;
}

export function invoiceFileName(invoiceNo: string, customerName: string): string {
  const cleanCustomer = customerName ? customerName.trim().replace(/[^a-zA-Z0-9]+/g, '_') : 'Customer';
  const cleanNo = invoiceNo ? invoiceNo.replace(/[^a-zA-Z0-9]/g, '') : 'Invoice';
  return `Invoice_${cleanNo}_${cleanCustomer}.pdf`;
}

export async function generateCertificatePDF(options: GeneratePDFOptions): Promise<Blob> {
  const { elementId, serialNo = 'cert', customerName = '' } = options;
  const sourceElement =
    document.getElementById(elementId) ||
    document.getElementById('preview-cert-template') ||
    document.getElementById('modal-cert-template');

  if (!sourceElement) {
    throw new Error(`Certificate template element with ID "${elementId}" not found`);
  }

  return renderElementToPDF({
    element: sourceElement,
    orientation: 'landscape',
    fileName: options.fileName || certificateFileName(serialNo, customerName),
    skipDownload: options.skipDownload,
  });
}

export async function generateInvoicePDF(options: {
  elementId: string;
  invoiceNo: string;
  customerName: string;
  skipDownload?: boolean;
}): Promise<Blob> {
  const element = document.getElementById(options.elementId);
  if (!element) {
    throw new Error(`Invoice template element with ID "${options.elementId}" not found`);
  }
  return renderElementToPDF({
    element,
    orientation: 'portrait',
    fileName: invoiceFileName(options.invoiceNo, options.customerName),
    skipDownload: options.skipDownload,
  });
}

/** Opens the phone's share sheet with the PDF attached. Returns false if sharing isn't available. */
export async function sharePDF(pdfBlob: Blob, fileName: string, title: string, text: string): Promise<boolean> {
  const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ title, text, files: [file] });
      return true;
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error sharing PDF:', err);
      }
      return false;
    }
  }
  return false;
}

export async function shareCertificatePDF(pdfBlob: Blob, serialNo: string, customerName: string): Promise<boolean> {
  return sharePDF(
    pdfBlob,
    certificateFileName(serialNo, customerName),
    `Gas Safety Certificate #${serialNo}`,
    `Gas Safety Certificate (CP12) for ${customerName} (Serial No: ${serialNo})`
  );
}
