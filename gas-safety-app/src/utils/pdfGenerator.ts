import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

export interface GeneratePDFOptions {
  elementId: string;
  fileName?: string;
  serialNo?: string;
  customerName?: string;
  skipDownload?: boolean;
}

export async function generateCertificatePDF(options: GeneratePDFOptions): Promise<Blob> {
  const { elementId, serialNo = 'cert', customerName = '' } = options;
  let sourceElement = document.getElementById(elementId);

  if (!sourceElement) {
    sourceElement =
      document.getElementById('preview-cert-template') ||
      document.getElementById('modal-cert-template');
  }

  if (!sourceElement) {
    throw new Error(`Certificate template element with ID "${elementId}" not found`);
  }

  // Create an isolated container with exact physical A4 dimensions to eliminate any viewport/screen interference
  // A4 Landscape: 297mm x 210mm. At 96 DPI, 1mm = 3.7795px => 1122.5px x 793.7px
  const clone = sourceElement.cloneNode(true) as HTMLElement;
  clone.id = `${elementId}-render-clone`;
  
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-99999px';
  container.style.top = '0';
  container.style.width = '297mm';
  container.style.height = '210mm';
  container.style.overflow = 'hidden';
  container.style.zIndex = '-9999';
  container.style.backgroundColor = '#ffffff';

  container.appendChild(clone);
  document.body.appendChild(container);

  try {
    // Wait for fonts and images to load
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Render high-resolution canvas with html2canvas-pro (native oklch & modern CSS color support)
    const canvas = await html2canvas(clone, {
      scale: 2.5,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: clone.offsetWidth || 1123,
      height: clone.offsetHeight || 794,
      windowWidth: 1200,
      windowHeight: 850,
    });

    // Create jsPDF in exact A4 landscape format
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    // A4 dimensions: exactly 297mm width, 210mm height
    pdf.addImage(imgData, 'JPEG', 0, 0, 297, 210, undefined, 'FAST');

    const cleanCustomer = customerName ? customerName.replace(/[^a-zA-Z0-9]/g, '_') : 'Customer';
    const cleanSerial = serialNo ? serialNo.replace(/[^a-zA-Z0-9]/g, '') : 'CP12';
    const finalFileName = options.fileName || `Gas_Safety_Certificate_${cleanSerial}_${cleanCustomer}.pdf`;

    // Download PDF directly unless skipDownload is true
    if (!options.skipDownload) {
      pdf.save(finalFileName);
    }

    // Also return Blob for sharing
    const pdfBlob = pdf.output('blob');
    return pdfBlob;
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

export async function shareCertificatePDF(pdfBlob: Blob, serialNo: string, customerName: string): Promise<boolean> {
  const cleanCustomer = customerName ? customerName.replace(/[^a-zA-Z0-9]/g, '_') : 'Customer';
  const cleanSerial = serialNo ? serialNo.replace(/[^a-zA-Z0-9]/g, '') : 'CP12';
  const fileName = `Gas_Safety_Certificate_${cleanSerial}_${cleanCustomer}.pdf`;

  const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `Gas Safety Certificate #${serialNo}`,
        text: `Gas Safety Certificate (CP12) for ${customerName} (Serial No: ${serialNo})`,
        files: [file],
      });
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
