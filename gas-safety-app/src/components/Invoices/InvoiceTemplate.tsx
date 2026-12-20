import React, { useMemo } from 'react';
import { Invoice } from '../../types';
import { formatUKPadDate } from '../../utils/dateUtils';

export type InvoiceTemplateData = Omit<Invoice, 'id' | 'created_at' | 'updated_at'>;

interface InvoiceTemplateProps {
  invoice: InvoiceTemplateData;
  /** Company logo (Settings → Invoice Details), centred at the top. */
  logoData?: string;
  /** Gas Safe Register logo (Settings → Invoice Details), top left. */
  gasSafeLogoData?: string;
  id?: string;
}

export const INVOICE_PAGE_WIDTH = 794; // 210mm at 96 DPI
export const INVOICE_PAGE_HEIGHT = 1123; // 297mm at 96 DPI

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
export const formatMoney = (amount: number) => gbp.format(amount);

const formatDate = (date?: string) => (date ? formatUKPadDate(date.slice(0, 10), 'full') : '');

const lines = (...parts: (string | undefined)[]) =>
  parts
    .flatMap((p) => (p || '').split(/\r?\n/))
    .map((p) => p.trim())
    .filter(Boolean);

const BRAND_YELLOW = '#fcc419';
const BRAND_BLACK = '#111111';
const GREY = '#8a929c';
const TEXT = '#1f2933';

/**
 * Yellow/black hazard stripe, drawn once to an image. An <img> is used rather
 * than a CSS gradient so the PDF capture (html2canvas) reproduces it exactly.
 */
let stripeCache: string | null = null;
function hazardStripe(): string {
  if (stripeCache) return stripeCache;
  if (typeof document === 'undefined') return '';
  const scale = 3; // crisp when the PDF is rendered at high resolution
  const width = INVOICE_PAGE_WIDTH * scale;
  const height = 10 * scale;
  const band = 12 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = BRAND_YELLOW;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = BRAND_BLACK;
  for (let x = -height; x < width + height; x += band * 2) {
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x + band, height);
    ctx.lineTo(x + band + height, 0);
    ctx.lineTo(x + height, 0);
    ctx.closePath();
    ctx.fill();
  }
  stripeCache = canvas.toDataURL('image/png');
  return stripeCache;
}

const labelStyle: React.CSSProperties = {
  fontSize: '10.5px',
  letterSpacing: '1.2px',
  color: GREY,
  textTransform: 'uppercase',
};

const paymentNote = (terms: string) => {
  const t = terms.trim();
  if (!t) return '';
  return /^due on receipt$/i.test(t) ? 'Payment due on receipt' : `Payment terms: ${t}`;
};

export const InvoiceTemplate: React.FC<InvoiceTemplateProps> = ({ invoice, logoData, gasSafeLogoData, id = 'invoice-template' }) => {
  const stripe = useMemo(hazardStripe, []);
  const fromLines = lines(invoice.from_address, invoice.from_postcode);
  const billToLines = lines(invoice.bill_to_address, invoice.bill_to_postcode);
  const siteText = lines(invoice.site_address, invoice.site_postcode).join(', ');
  const terms = (invoice.terms || '').trim();
  const note = paymentNote(terms);
  const hasBank = invoice.bank_account_name || invoice.bank_sort_code || invoice.bank_account_number;

  const stripeEl = stripe ? (
    <img src={stripe} alt="" style={{ display: 'block', width: '100%', height: '10px' }} />
  ) : (
    <div style={{ height: '10px', backgroundColor: BRAND_YELLOW }} />
  );

  const paymentRows: [string, string][] = [
    ['Account name', invoice.bank_account_name],
    ['Sort code', invoice.bank_sort_code],
    ['Account number', invoice.bank_account_number],
  ].filter((row): row is [string, string] => !!row[1]);
  paymentRows.push(['Reference', `Invoice ${invoice.invoice_no}`]);

  return (
    <div
      id={id}
      style={{
        width: '210mm',
        minHeight: '297mm',
        boxSizing: 'border-box',
        backgroundColor: '#ffffff',
        color: TEXT,
        fontFamily: 'Arial, Helvetica, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {stripeEl}

      <div style={{ padding: '12mm 16mm 10mm', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header: Gas Safe logo left, company logo centred, sender details right */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'end', gap: '16px' }}>
          <div style={{ justifySelf: 'start' }}>
            {gasSafeLogoData && (
              <img src={gasSafeLogoData} alt="Gas Safe Register" style={{ display: 'block', maxHeight: '118px', maxWidth: '130px', objectFit: 'contain' }} />
            )}
          </div>
          <div style={{ justifySelf: 'center' }}>
            {logoData ? (
              <img src={logoData} alt="" style={{ display: 'block', maxHeight: '190px', maxWidth: '240px', objectFit: 'contain' }} />
            ) : (
              <div style={{ fontSize: '20px', fontWeight: 800, color: BRAND_BLACK, textAlign: 'center', maxWidth: '260px', lineHeight: 1.2 }}>{invoice.from_name}</div>
            )}
          </div>
          <div style={{ justifySelf: 'end', textAlign: 'right', fontSize: '13.5px', lineHeight: 1.55 }}>
            {fromLines.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
            {invoice.from_tel && <div>{invoice.from_tel}</div>}
            {invoice.from_email && <div>{invoice.from_email}</div>}
          </div>
        </div>

        {/* Invoice To + invoice details */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '24px', marginTop: '30px', fontSize: '13px', lineHeight: 1.6 }}>
          <div>
            <div style={labelStyle}>Invoice to</div>
            <div style={{ fontWeight: 700, marginTop: '4px' }}>{invoice.bill_to_name}</div>
            {billToLines.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
          <table style={{ borderCollapse: 'collapse', borderLeft: `4px solid ${BRAND_YELLOW}`, flexShrink: 0 }}>
            <tbody>
              <tr>
                <td style={{ ...labelStyle, padding: '2px 18px 2px 14px' }}>Invoice</td>
                <td style={{ fontWeight: 700, fontSize: '16px', padding: '2px 0' }}>{invoice.invoice_no}</td>
              </tr>
              <tr>
                <td style={{ ...labelStyle, padding: '2px 18px 2px 14px' }}>Date</td>
                <td style={{ padding: '2px 0' }}>{formatDate(invoice.invoice_date)}</td>
              </tr>
              <tr>
                <td style={{ ...labelStyle, padding: '2px 18px 2px 14px' }}>Terms</td>
                <td style={{ padding: '2px 0' }}>{terms || '—'}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Site address */}
        {siteText && (
          <div style={{ marginTop: '18px', fontSize: '13px', backgroundColor: '#fff8db', padding: '8px 10px', borderRadius: '4px' }}>
            <span style={{ ...labelStyle, color: '#7a6200' }}>Site address</span>
            <span style={{ marginLeft: '12px' }}>{siteText}</span>
          </div>
        )}

        {/* Line items */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '18px', fontSize: '12.5px' }}>
          <thead>
            <tr style={{ backgroundColor: BRAND_BLACK }}>
              {['DATE', 'ACTIVITY', 'DESCRIPTION', 'AMOUNT'].map((h, i) => (
                <th
                  key={h}
                  style={{
                    color: BRAND_YELLOW,
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                    padding: '6px 8px',
                    textAlign: i === 3 ? 'right' : 'left',
                    width: i === 0 ? '92px' : i === 1 ? '150px' : i === 3 ? '96px' : undefined,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, idx) => {
              const prev = invoice.items[idx - 1];
              const showDate = !prev || prev.date !== item.date;
              const cell: React.CSSProperties = {
                padding: '6px 8px',
                verticalAlign: 'top',
                borderTop: idx > 0 ? '1px dashed #c9cdd2' : undefined,
              };
              return (
                <tr key={item.id || idx}>
                  <td style={{ ...cell, whiteSpace: 'nowrap' }}>{showDate ? formatDate(item.date) : ''}</td>
                  <td style={cell}>{item.activity}</td>
                  <td style={{ ...cell, whiteSpace: 'pre-line' }}>{item.description}</td>
                  <td style={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    {item.amount !== null && item.amount !== undefined ? formatMoney(item.amount) : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {invoice.notes && (
          <div style={{ marginTop: '12px', fontSize: '12px', color: '#4b535c', whiteSpace: 'pre-line' }}>{invoice.notes}</div>
        )}

        {/* Totals */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '26px' }}>
          <div style={{ width: '300px', border: '1px solid #d5d8dc', borderRadius: '6px', overflow: 'hidden', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px' }}>
              <span style={{ color: GREY }}>TOTAL</span>
              <span>{formatMoney(invoice.total)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 14px',
                backgroundColor: BRAND_YELLOW,
                color: BRAND_BLACK,
                fontWeight: 700,
                fontSize: '18px',
              }}
            >
              <span>BALANCE DUE</span>
              <span>{formatMoney(invoice.total)}</span>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: '24px' }} />

        {/* Payment details */}
        {hasBank && (
          <div style={{ border: `2px solid ${BRAND_BLACK}`, borderRadius: '6px', overflow: 'hidden', fontSize: '13px', marginTop: '24px' }}>
            <div style={{ backgroundColor: BRAND_BLACK, color: BRAND_YELLOW, padding: '7px 14px', fontWeight: 700, letterSpacing: '1.5px', fontSize: '12px' }}>
              PAYMENT DETAILS
              <span style={{ color: '#ffffff', fontWeight: 400, letterSpacing: 0, marginLeft: '8px' }}>— bank transfer</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', padding: '10px 14px' }}>
              <table style={{ borderCollapse: 'collapse' }}>
                <tbody>
                  {paymentRows.map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ color: '#6b737d', width: '130px', padding: '4px 0' }}>{k}</td>
                      <td style={{ fontWeight: 700, color: BRAND_BLACK, padding: '4px 0' }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ textAlign: 'right', fontSize: '11.5px', color: '#6b737d', lineHeight: 1.5 }}>
                {note && <div>{note}</div>}
                <div>Thank you for your business</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {stripeEl}
    </div>
  );
};
