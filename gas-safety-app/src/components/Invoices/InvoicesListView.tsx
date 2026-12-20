import React, { useEffect, useState } from 'react';
import { Invoice } from '../../types';
import { api } from '../../services/api';
import { formatUKPadDate } from '../../utils/dateUtils';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { formatMoney } from './InvoiceTemplate';
import { Calendar, Eye, MapPin, Pencil, Plus, Receipt, RefreshCw, Search, Trash2, User } from 'lucide-react';

interface InvoicesListViewProps {
  onNewInvoice: () => void;
  onEditInvoice: (invoice: Invoice) => void;
}

export const InvoicesListView: React.FC<InvoicesListViewProps> = ({ onNewInvoice, onEditInvoice }) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [logoData, setLogoData] = useState<string | undefined>();
  const [gasSafeLogoData, setGasSafeLogoData] = useState<string | undefined>();

  const fetchInvoices = async () => {
    setIsLoading(true);
    try {
      setInvoices(await api.getInvoices(undefined, searchQuery));
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchInvoices, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    api
      .getSettings()
      .then((s) => {
        setLogoData(s.invoice_logo_data);
        setGasSafeLogoData(s.invoice_gas_safe_logo_data);
      })
      .catch(() => {});
  }, []);

  const handleDelete = async (invoice: Invoice) => {
    if (!window.confirm(`Delete invoice ${invoice.invoice_no} for ${invoice.bill_to_name}? This cannot be undone.`)) return;
    try {
      await api.deleteInvoice(invoice.id);
      fetchInvoices();
    } catch (err: any) {
      alert(err.message || 'Could not delete invoice');
    }
  };

  const total = invoices.reduce((sum, inv) => sum + inv.total, 0);

  return (
    <div className="max-w-6xl mx-auto pb-12 px-2.5 sm:px-6">
      <div className="pt-2 sm:pt-4 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-b border-slate-200 mb-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center">
            <Receipt className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-amber-500 flex-shrink-0" />
            Invoices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">View, download, share or edit the invoices you've sent</p>
        </div>
        <button
          type="button"
          onClick={onNewInvoice}
          className="w-full sm:w-auto inline-flex items-center justify-center space-x-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-2xs transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>New Invoice</span>
        </button>
      </div>

      <div className="relative mb-5">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by invoice no, customer, site address or postcode..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mr-2 text-amber-500" />
          <span className="text-sm font-bold">Loading invoices...</span>
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200/90 p-6 shadow-2xs">
          <Receipt className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <h3 className="text-base font-bold text-slate-900">No invoices found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery ? `No invoice matched "${searchQuery}".` : 'Invoices you create will be listed here.'}
          </p>
          <button
            type="button"
            onClick={onNewInvoice}
            className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs shadow-2xs transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>Create First Invoice</span>
          </button>
        </div>
      ) : (
        <>
          <div className="text-xs text-slate-500 font-medium mb-2">
            {invoices.length} invoice{invoices.length === 1 ? '' : 's'} • <span className="font-mono font-bold text-slate-700">{formatMoney(total)}</span> invoiced
          </div>
          <div className="space-y-3">
            {invoices.map((inv) => {
              const site = [inv.site_address, inv.site_postcode].filter(Boolean).join(', ');
              return (
                <div
                  key={inv.id}
                  className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs hover:shadow-xs hover:border-slate-400 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2.5">
                      <span className="font-mono font-bold text-sm text-slate-900 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-md">
                        #{inv.invoice_no}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-500 flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        {formatUKPadDate(inv.invoice_date?.slice(0, 10), 'full')}
                      </span>
                      <span className="text-sm font-mono font-black text-slate-900">{formatMoney(inv.total)}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 flex items-center">
                      <User className="w-3.5 h-3.5 mr-1 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{inv.bill_to_name}</span>
                    </div>
                    <div className="text-xs text-slate-600 font-medium flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{site || 'At billing address'}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium truncate">
                      {inv.items.map((i) => i.activity || i.description).filter(Boolean).join(' • ')}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-2xs active:scale-95"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                      <span>View / PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditInvoice(inv)}
                      className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition border border-slate-300 shadow-2xs active:scale-95"
                    >
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(inv)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition active:scale-95"
                      title="Delete invoice"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {previewInvoice && (
        <InvoicePreviewModal invoice={previewInvoice} logoData={logoData} gasSafeLogoData={gasSafeLogoData} onClose={() => setPreviewInvoice(null)} closeLabel="Close" />
      )}
    </div>
  );
};
