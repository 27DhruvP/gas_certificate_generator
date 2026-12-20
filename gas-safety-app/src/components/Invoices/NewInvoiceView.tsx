import React, { useEffect, useMemo, useState } from 'react';
import { BusinessSettings, Customer, Invoice, InvoiceDraft, InvoiceLineItem, Property } from '../../types';
import { api } from '../../services/api';
import { getTodayDateString } from '../../utils/dateUtils';
import { InvoicePreviewModal } from './InvoicePreviewModal';
import { InvoiceTemplateData, formatMoney } from './InvoiceTemplate';
import { AlertTriangle, Building, CheckCircle, Eye, FileText, Home, MapPin, Plus, Receipt, Trash2, User, X } from 'lucide-react';

export interface InvoicePrefill {
  customer?: Customer;
  property?: Property | null;
  invoice?: Invoice; // editing an existing invoice
}

interface NewInvoiceViewProps {
  prefill?: InvoicePrefill | null;
  onSaved?: (invoice: Invoice) => void;
  onViewInvoices: () => void;
}

type SiteMode = 'billing' | 'property' | 'new';

const ACTIVITY_SUGGESTIONS = [
  'Gas Certi', 'Service', 'Fixing', 'Repair', 'Installation', 'Supply and Install', 'Call out', 'Labour', 'Parts',
];

const QUICK_ADD: { activity: string; description: string }[] = [
  { activity: 'Gas Certi', description: 'Issued a Gas Safety Certificate' },
  { activity: 'Service', description: 'Serviced boiler' },
  { activity: 'Labour', description: '' },
  { activity: 'Parts', description: '' },
  { activity: 'Call out', description: '' },
];

const DEFAULT_TERMS = 'Due on receipt';

const inputClass =
  'w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 font-medium placeholder-slate-400 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition';
const labelClass = 'block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider';

let rowCounter = 0;
const newRow = (date: string, activity = '', description = ''): InvoiceLineItem & { amountText: string } => ({
  id: `row-${Date.now()}-${rowCounter++}`,
  date,
  activity,
  description,
  amount: null,
  amountText: '',
});

type Row = ReturnType<typeof newRow>;

const parseAmount = (text: string): number | null => {
  const cleaned = text.replace(/[£,\s]/g, '');
  if (!cleaned) return null;
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};

export const NewInvoiceView: React.FC<NewInvoiceViewProps> = ({ prefill, onSaved, onViewInvoices }) => {
  const editing = prefill?.invoice;

  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);

  const [invoiceId, setInvoiceId] = useState<string | undefined>(editing?.id);
  const [invoiceNo, setInvoiceNo] = useState(editing?.invoice_no || '');
  const [invoiceDate, setInvoiceDate] = useState(editing?.invoice_date?.slice(0, 10) || getTodayDateString());
  // New invoices default to "Due on receipt"; an existing invoice keeps what it was saved with (old ones have none).
  const [terms, setTerms] = useState(editing ? editing.terms || '' : DEFAULT_TERMS);

  const [customerId, setCustomerId] = useState(editing?.customer_id || prefill?.customer?.id || '');
  const [customerQuery, setCustomerQuery] = useState('');
  const [showCustomerList, setShowCustomerList] = useState(false);

  const [billToName, setBillToName] = useState(editing?.bill_to_name || prefill?.customer?.name || '');
  const [billToAddress, setBillToAddress] = useState(editing?.bill_to_address || prefill?.customer?.address || '');
  const [billToPostcode, setBillToPostcode] = useState(editing?.bill_to_postcode || prefill?.customer?.postcode || '');
  const [updateSavedAddress, setUpdateSavedAddress] = useState(true);

  const initialSiteMode: SiteMode = editing
    ? !editing.site_address ? 'billing' : editing.property_id ? 'property' : 'new'
    : prefill?.property ? 'property' : 'billing';
  const [siteMode, setSiteMode] = useState<SiteMode>(initialSiteMode);
  const [propertyId, setPropertyId] = useState<string>(editing?.property_id || prefill?.property?.id || '');
  const [siteAddress, setSiteAddress] = useState(editing?.site_address || '');
  const [sitePostcode, setSitePostcode] = useState(editing?.site_postcode || '');

  const [rows, setRows] = useState<Row[]>(() =>
    editing
      ? editing.items.map((item) => ({
          ...item,
          date: item.date?.slice(0, 10) || '',
          amountText: item.amount !== null && item.amount !== undefined ? item.amount.toFixed(2) : '',
        }))
      : [newRow(invoiceDate)]
  );
  const [notes, setNotes] = useState(editing?.notes || '');

  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [savedInvoice, setSavedInvoice] = useState<Invoice | null>(null);

  // Load settings, customers and (for a new invoice) the next invoice number
  useEffect(() => {
    api.getSettings().then(setSettings).catch((err) => console.error('Error loading settings:', err));
    api.getCustomers().then(setCustomers).catch((err) => console.error('Error loading customers:', err));
    if (!editing) {
      api.getNextInvoiceNo().then(setInvoiceNo).catch((err) => console.error('Error loading next invoice number:', err));
    }
  }, []);

  // Load the selected customer's properties (possible site addresses)
  useEffect(() => {
    if (!customerId) {
      setProperties([]);
      return;
    }
    api
      .getProperties(customerId)
      .then((props) => {
        setProperties(props);
        if (siteMode === 'property' && !props.some((p) => p.id === propertyId)) {
          if (siteAddress) {
            setSiteMode('new'); // the linked property no longer exists; keep the address as typed
          } else {
            setSiteMode(props.length > 0 ? 'property' : 'billing');
            setPropertyId(props[0]?.id || '');
          }
        }
      })
      .catch((err) => console.error('Error loading properties:', err));
  }, [customerId]);

  const selectedCustomer = customers.find((c) => c.id === customerId) || (prefill?.customer?.id === customerId ? prefill.customer : undefined);
  const selectedProperty = properties.find((p) => p.id === propertyId);

  const customerMatches = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    const list = q
      ? customers.filter((c) =>
          [c.name, c.address, c.postcode, c.phone].some((v) => (v || '').toLowerCase().includes(q))
        )
      : customers;
    return list.slice(0, 8);
  }, [customers, customerQuery]);

  const chooseCustomer = (customer: Customer) => {
    setCustomerId(customer.id);
    setBillToName(customer.name);
    setBillToAddress(customer.address || '');
    setBillToPostcode(customer.postcode || '');
    setCustomerQuery('');
    setShowCustomerList(false);
    setSiteMode('property'); // resolved to the first property (or billing) once properties load
    setPropertyId('');
  };

  const startNewCustomer = () => {
    setCustomerId('');
    setBillToName(customerQuery.trim());
    setBillToAddress('');
    setBillToPostcode('');
    setCustomerQuery('');
    setShowCustomerList(false);
    setSiteMode('billing');
    setPropertyId('');
  };

  const clearCustomer = () => {
    setCustomerId('');
    setBillToName('');
    setBillToAddress('');
    setBillToPostcode('');
    setSiteMode('billing');
    setPropertyId('');
  };

  const changeInvoiceDate = (date: string) => {
    // Keep line dates that matched the invoice date in step with it
    setRows((prev) => prev.map((r) => (r.date === invoiceDate ? { ...r, date } : r)));
    setInvoiceDate(date);
  };

  const updateRow = (id: string, patch: Partial<Row>) => setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeRow = (id: string) => setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  const addRow = (activity = '', description = '') => {
    setRows((prev) => {
      // Fill the first row if it's still empty, otherwise append
      if (prev.length === 1 && !prev[0].activity && !prev[0].description && !prev[0].amountText) {
        return [{ ...prev[0], activity, description }];
      }
      return [...prev, newRow(invoiceDate, activity, description)];
    });
  };

  const total = rows.reduce((sum, r) => sum + (parseAmount(r.amountText) || 0), 0);
  const addressChanged =
    !!selectedCustomer?.address &&
    (selectedCustomer.address.trim() !== billToAddress.trim() ||
      (selectedCustomer.postcode || '').trim().toUpperCase() !== billToPostcode.trim().toUpperCase());

  const effectiveSite =
    siteMode === 'billing'
      ? { address: '', postcode: '', property_id: null as string | null }
      : siteMode === 'property' && selectedProperty
      ? { address: selectedProperty.address, postcode: selectedProperty.postcode, property_id: selectedProperty.id }
      : { address: siteAddress, postcode: sitePostcode, property_id: null as string | null };

  const items: InvoiceLineItem[] = rows
    .map(({ amountText, ...r }) => ({ ...r, amount: parseAmount(amountText) }))
    .filter((r) => r.activity.trim() || r.description.trim() || r.amount !== null);

  const sender = {
    from_name: editing?.from_name || settings?.company_name || settings?.engineer_name || '',
    from_address: editing?.from_address || settings?.company_address || '',
    from_postcode: editing?.from_postcode || settings?.company_postcode || '',
    from_email: editing?.from_email || settings?.company_email || '',
    from_tel: editing?.from_tel || settings?.company_tel || '',
    gas_safe_reg_no: editing?.gas_safe_reg_no || settings?.reg_no || '',
    bank_account_name: editing?.bank_account_name || settings?.bank_account_name || '',
    bank_sort_code: editing?.bank_sort_code || settings?.bank_sort_code || '',
    bank_account_number: editing?.bank_account_number || settings?.bank_account_number || '',
  };

  const draft: InvoiceDraft = {
    id: invoiceId,
    invoice_no: invoiceNo.trim(),
    invoice_date: invoiceDate,
    customer_id: customerId,
    customer_name: billToName.trim(),
    bill_to_name: billToName.trim(),
    bill_to_address: billToAddress.trim(),
    bill_to_postcode: billToPostcode.trim().toUpperCase(),
    property_id: effectiveSite.property_id,
    site_address: effectiveSite.address.trim(),
    site_postcode: effectiveSite.postcode.trim().toUpperCase(),
    items,
    notes: notes.trim(),
    terms: terms.trim(),
    save_bill_to_on_customer: addressChanged && updateSavedAddress,
    ...sender,
  };

  const previewData: InvoiceTemplateData = { ...draft, total: Math.round(total * 100) / 100 };
  const draftKey = JSON.stringify(draft);
  const isSavedAndUnchanged = savedSnapshot === draftKey;

  const openPreview = () => {
    setError(null);
    if (!billToName.trim()) return setError('Enter who the invoice is to.');
    if (items.length === 0) return setError('Add at least one line to the invoice.');
    if (siteMode === 'new' && !siteAddress.trim()) return setError('Enter the site address, or choose "Same as Invoice To address".');
    setShowPreview(true);
  };

  const handleSave = async (): Promise<InvoiceTemplateData | null> => {
    setIsSaving(true);
    setError(null);
    try {
      const result = await api.saveInvoice(draft);
      const saved = result.invoice;
      // Adopt what the server resolved so re-saving updates this invoice instead of creating another
      setInvoiceId(saved.id);
      setInvoiceNo(saved.invoice_no);
      setCustomerId(result.customer.id);
      setCustomers((prev) => (prev.some((c) => c.id === result.customer.id) ? prev.map((c) => (c.id === result.customer.id ? result.customer : c)) : [...prev, result.customer]));
      if (result.property) {
        setProperties((prev) => (prev.some((p) => p.id === result.property!.id) ? prev : [result.property!, ...prev]));
        setPropertyId(result.property.id);
        setSiteMode('property');
      }
      setSavedSnapshot(
        JSON.stringify({
          ...draft,
          id: saved.id,
          invoice_no: saved.invoice_no,
          customer_id: result.customer.id,
          property_id: result.property?.id || null,
          save_bill_to_on_customer: false,
        })
      );
      setSavedInvoice(saved);
      onSaved?.(saved);
      return saved;
    } catch (err: any) {
      alert(err.message || 'Failed to save invoice');
      setError(err.message || 'Failed to save invoice');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const missingSettings = settings && (!settings.company_address || !settings.bank_account_number);

  return (
    <div className="max-w-3xl mx-auto pb-28 px-2.5 sm:px-6">
      <div className="pt-2 sm:pt-4 pb-3 border-b border-slate-200 mb-4">
        <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center">
          <Receipt className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-amber-500 flex-shrink-0" />
          {editing ? `Edit Invoice ${editing.invoice_no}` : 'New Invoice'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Sent from your business address to the customer, with the site address where the work was done
        </p>
      </div>

      {missingSettings && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            Your business address or bank details are missing, so they won't appear on the invoice. Add them under
            <strong> Settings → Invoice Details</strong>.
          </span>
        </div>
      )}

      {savedInvoice && isSavedAndUnchanged && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-300/80 rounded-xl text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-emerald-700 flex-shrink-0" />
            <span className="font-bold text-xs sm:text-sm">Invoice {savedInvoice.invoice_no} saved.</span>
          </div>
          <button
            type="button"
            onClick={onViewInvoices}
            className="text-xs font-bold text-emerald-800 underline self-start sm:self-auto"
          >
            View all invoices
          </button>
        </div>
      )}

      <div className="space-y-5">
        {/* Invoice number & date */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="invoice-no" className={labelClass}>Invoice No</label>
            <input
              id="invoice-no"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              placeholder="Auto"
              inputMode="numeric"
              className={`${inputClass} font-mono font-bold`}
            />
          </div>
          <div>
            <label htmlFor="invoice-date" className={labelClass}>Date</label>
            <input id="invoice-date" type="date" value={invoiceDate} onChange={(e) => changeInvoiceDate(e.target.value)} className={inputClass} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="invoice-terms" className={labelClass}>Terms</label>
            <input
              id="invoice-terms"
              list="invoice-terms-options"
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="Leave blank for none"
              className={inputClass}
            />
            <datalist id="invoice-terms-options">
              <option value="Due on receipt" />
              <option value="Due within 7 days" />
              <option value="Due within 14 days" />
              <option value="Due within 30 days" />
            </datalist>
          </div>
        </section>

        {/* Invoice To */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <User className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">Invoice To</h2>
          </div>

          {customerId || billToName ? (
            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-sm">
                <span className="font-bold text-slate-900">{billToName || 'New customer'}</span>
                <span className="ml-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {customerId ? 'Saved customer' : 'New customer'}
                </span>
              </div>
              <button type="button" onClick={clearCustomer} className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center">
                <X className="w-3.5 h-3.5 mr-0.5" />
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <label htmlFor="customer-search" className={labelClass}>Customer</label>
              <input
                id="customer-search"
                value={customerQuery}
                onChange={(e) => {
                  setCustomerQuery(e.target.value);
                  setShowCustomerList(true);
                }}
                onFocus={() => setShowCustomerList(true)}
                onBlur={() => setTimeout(() => setShowCustomerList(false), 150)}
                placeholder="Search saved customers, or type a new name"
                autoComplete="off"
                className={inputClass}
              />
              {showCustomerList && (
                <div className="absolute z-20 mt-1 w-full bg-white border border-slate-300 rounded-lg shadow-lg max-h-72 overflow-y-auto">
                  {customerMatches.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => chooseCustomer(c)}
                      className="w-full text-left px-3 py-2 hover:bg-amber-50 border-b border-slate-100 last:border-b-0"
                    >
                      <div className="text-sm font-bold text-slate-900">{c.name}</div>
                      {(c.address || c.postcode) && (
                        <div className="text-xs text-slate-500 truncate">
                          {[c.address?.replace(/\s*\n\s*/g, ', '), c.postcode].filter(Boolean).join(', ')}
                        </div>
                      )}
                    </button>
                  ))}
                  {customerQuery.trim() && (
                    <button
                      type="button"
                      onClick={startNewCustomer}
                      className="w-full text-left px-3 py-2.5 hover:bg-amber-50 text-sm font-bold text-amber-700 flex items-center"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      New customer "{customerQuery.trim()}"
                    </button>
                  )}
                  {!customerQuery.trim() && customerMatches.length === 0 && (
                    <div className="px-3 py-2.5 text-xs text-slate-500">No saved customers yet. Type a name to add one.</div>
                  )}
                </div>
              )}
            </div>
          )}

          {(customerId || billToName) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label htmlFor="bill-to-name" className={labelClass}>Name / Company <span className="text-rose-500">*</span></label>
                <input id="bill-to-name" value={billToName} onChange={(e) => setBillToName(e.target.value)} className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bill-to-address" className={labelClass}>Address</label>
                <textarea
                  id="bill-to-address"
                  value={billToAddress}
                  onChange={(e) => setBillToAddress(e.target.value)}
                  rows={3}
                  placeholder={'e.g. Unit 7\nAnderson Road\nWoodford Green'}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="bill-to-postcode" className={labelClass}>Postcode</label>
                <input
                  id="bill-to-postcode"
                  value={billToPostcode}
                  onChange={(e) => setBillToPostcode(e.target.value.toUpperCase())}
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              {addressChanged && (
                <label className="sm:col-span-3 flex items-center space-x-2 text-xs text-slate-700 font-medium">
                  <input type="checkbox" checked={updateSavedAddress} onChange={(e) => setUpdateSavedAddress(e.target.checked)} />
                  <span>Also update the saved address for {selectedCustomer?.name}</span>
                </label>
              )}
            </div>
          )}
        </section>

        {/* Site address */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <MapPin className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">Site Address</h2>
          </div>

          <label className={`flex items-start space-x-2.5 p-2.5 rounded-lg border cursor-pointer ${siteMode === 'billing' ? 'border-amber-400 bg-amber-50/60' : 'border-slate-200'}`}>
            <input type="radio" name="site-mode" className="mt-0.5" checked={siteMode === 'billing'} onChange={() => setSiteMode('billing')} />
            <span className="text-sm">
              <span className="font-bold text-slate-900 flex items-center"><Home className="w-3.5 h-3.5 mr-1 text-slate-500" />Same as Invoice To address</span>
              <span className="text-xs text-slate-500">Homeowner — the work was done at their own address</span>
            </span>
          </label>

          {properties.map((p) => (
            <label
              key={p.id}
              className={`flex items-start space-x-2.5 p-2.5 rounded-lg border cursor-pointer ${siteMode === 'property' && propertyId === p.id ? 'border-amber-400 bg-amber-50/60' : 'border-slate-200'}`}
            >
              <input
                type="radio"
                name="site-mode"
                className="mt-0.5"
                checked={siteMode === 'property' && propertyId === p.id}
                onChange={() => {
                  setSiteMode('property');
                  setPropertyId(p.id);
                }}
              />
              <span className="text-sm">
                <span className="font-bold text-slate-900 flex items-center"><Building className="w-3.5 h-3.5 mr-1 text-slate-500" />{p.address}</span>
                <span className="text-xs text-slate-500 font-mono">{p.postcode}{p.name_and_title ? ` • ${p.name_and_title}` : ''}</span>
              </span>
            </label>
          ))}

          <label className={`flex items-start space-x-2.5 p-2.5 rounded-lg border cursor-pointer ${siteMode === 'new' ? 'border-amber-400 bg-amber-50/60' : 'border-slate-200'}`}>
            <input type="radio" name="site-mode" className="mt-0.5" checked={siteMode === 'new'} onChange={() => setSiteMode('new')} />
            <span className="text-sm font-bold text-slate-900 flex items-center"><Plus className="w-3.5 h-3.5 mr-1 text-slate-500" />A different address</span>
          </label>

          {siteMode === 'new' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="sm:col-span-2">
                <label htmlFor="site-address" className={labelClass}>Address</label>
                <input
                  id="site-address"
                  value={siteAddress}
                  onChange={(e) => setSiteAddress(e.target.value)}
                  placeholder="e.g. Flat 2, 132 Pinner Road"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="site-postcode" className={labelClass}>Postcode</label>
                <input
                  id="site-postcode"
                  value={sitePostcode}
                  onChange={(e) => setSitePostcode(e.target.value.toUpperCase())}
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <p className="sm:col-span-3 text-[11px] text-slate-500">This address will be saved as one of the customer's properties.</p>
            </div>
          )}
        </section>

        {/* Line items */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <FileText className="w-4 h-4 text-amber-600" />
            <h2 className="font-bold text-xs sm:text-sm text-slate-900 uppercase tracking-wider">Work &amp; Charges</h2>
          </div>

          <datalist id="invoice-activities">
            {ACTIVITY_SUGGESTIONS.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>

          <div className="space-y-3">
            {rows.map((row, idx) => (
              <div key={row.id} className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Line {idx + 1}</span>
                  {rows.length > 1 && (
                    <button type="button" onClick={() => removeRow(row.id)} className="p-1 text-slate-400 hover:text-rose-600" title="Remove line">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="col-span-1">
                    <label className={labelClass}>Activity</label>
                    <input
                      list="invoice-activities"
                      value={row.activity}
                      onChange={(e) => updateRow(row.id, { activity: e.target.value })}
                      placeholder="e.g. Labour"
                      className={inputClass}
                    />
                  </div>
                  <div className="col-span-1">
                    <label className={labelClass}>Amount (£)</label>
                    <input
                      value={row.amountText}
                      onChange={(e) => updateRow(row.id, { amountText: e.target.value })}
                      onBlur={() => {
                        const n = parseAmount(row.amountText);
                        if (n !== null) updateRow(row.id, { amountText: n.toFixed(2) });
                      }}
                      inputMode="decimal"
                      placeholder="0.00"
                      className={`${inputClass} font-mono text-right`}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className={labelClass}>Date</label>
                    <input type="date" value={row.date} onChange={(e) => updateRow(row.id, { date: e.target.value })} className={inputClass} />
                  </div>
                  <div className="col-span-2 sm:col-span-4">
                    <label className={labelClass}>Description</label>
                    <textarea
                      value={row.description}
                      onChange={(e) => updateRow(row.id, { description: e.target.value })}
                      rows={2}
                      placeholder="e.g. Fixed boiler pressure"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => addRow()}
              className="inline-flex items-center space-x-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Add line</span>
            </button>
            {QUICK_ADD.map((q) => (
              <button
                key={q.activity}
                type="button"
                onClick={() => addRow(q.activity, q.description)}
                className="px-2.5 py-1.5 bg-white hover:bg-amber-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 transition active:scale-95"
              >
                + {q.activity}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="invoice-notes" className={labelClass}>Note (optional)</label>
            <textarea
              id="invoice-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g. Congestion charge and parking included"
              className={inputClass}
            />
          </div>
        </section>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span className="font-bold">{error}</span>
          </div>
        )}
      </div>

      {/* Sticky footer with total + preview */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-2px_8px_rgba(0,0,0,0.05)]">
        <div className="max-w-3xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total</div>
            <div className="text-xl font-black text-slate-900 font-mono">{formatMoney(total)}</div>
          </div>
          <button
            type="button"
            onClick={openPreview}
            className="inline-flex items-center space-x-2 px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-sm font-bold shadow-2xs transition active:scale-95"
          >
            <Eye className="w-4 h-4" />
            <span>{isSavedAndUnchanged ? 'View PDF' : 'Preview & Save'}</span>
          </button>
        </div>
      </div>

      {showPreview && (
        <InvoicePreviewModal
          invoice={previewData}
          logoData={settings?.invoice_logo_data}
          gasSafeLogoData={settings?.invoice_gas_safe_logo_data}
          onClose={() => setShowPreview(false)}
          onSave={isSavedAndUnchanged ? undefined : handleSave}
          isSaving={isSaving}
          closeLabel="Edit"
        />
      )}
    </div>
  );
};
