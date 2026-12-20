import React, { useState, useEffect } from 'react';
import { Customer, Property, Certificate, Invoice } from '../../types';
import { api, CustomerDetails } from '../../services/api';
import { formatMoney } from '../Invoices/InvoiceTemplate';
import { Search, User, Building, FileText, Archive, Trash2, Plus, Phone, Mail, MapPin, ArrowRight, AlertTriangle, Check, RefreshCw, Receipt, Pencil, Home } from 'lucide-react';

interface CustomersViewProps {
  onStartCertificateForProperty?: (customer: Customer, property: Property) => void;
  onStartInvoice?: (customer: Customer, property: Property | null) => void;
  onViewCertificate?: (cert: Certificate) => void;
  onViewInvoice?: (invoice: Invoice) => void;
}

const formatBillingAddress = (c: Pick<Customer, 'address' | 'postcode'>) =>
  [c.address?.replace(/\s*\n\s*/g, ', '), c.postcode].filter(Boolean).join(', ');

export const CustomersView: React.FC<CustomersViewProps> = ({
  onStartCertificateForProperty,
  onStartInvoice,
  onViewCertificate,
  onViewInvoice,
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Selected customer for modal
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [selectedCustomerData, setSelectedCustomerData] = useState<CustomerDetails | null>(null);

  // Edit customer details form inside customer modal
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', email: '', address: '', postcode: '' });
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  // New property form inside customer modal
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  const [newPropAddress, setNewPropAddress] = useState('');
  const [newPropPostcode, setNewPropPostcode] = useState('');
  const [newPropTenant, setNewPropTenant] = useState('');
  const [newPropTel, setNewPropTel] = useState('');
  const [newPropRented, setNewPropRented] = useState(true);

  // Deletion feedback
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const data = await api.getCustomers(searchQuery, showArchived);
      setCustomers(data);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCustomers, 150);
    return () => clearTimeout(timer);
  }, [searchQuery, showArchived]);

  const loadCustomerDetails = async (id: string) => {
    setSelectedCustomerId(id);
    setIsLoadingDetails(true);
    setDeleteError(null);
    setIsEditingDetails(false);
    try {
      const details = await api.getCustomer(id);
      setSelectedCustomerData(details);
    } catch (err) {
      console.error('Error fetching customer details:', err);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleArchiveCustomer = async (id: string) => {
    try {
      await api.archiveCustomer(id);
      fetchCustomers();
      if (selectedCustomerId === id) {
        loadCustomerDetails(id);
      }
    } catch (err) {
      console.error('Error archiving customer:', err);
    }
  };

  const handleUnarchiveCustomer = async (id: string) => {
    try {
      await api.unarchiveCustomer(id);
      fetchCustomers();
      if (selectedCustomerId === id) {
        loadCustomerDetails(id);
      }
    } catch (err) {
      console.error('Error unarchiving customer:', err);
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this customer? This action cannot be undone.'
    );
    if (!confirmed) return;

    try {
      setDeleteError(null);
      await api.deleteCustomer(id);
      setSelectedCustomerId(null);
      setSelectedCustomerData(null);
      fetchCustomers();
    } catch (err: any) {
      setDeleteError(err.message || 'Could not delete customer');
    }
  };

  const startEditingDetails = () => {
    if (!selectedCustomerData) return;
    setEditForm({
      name: selectedCustomerData.name,
      phone: selectedCustomerData.phone || '',
      email: selectedCustomerData.email || '',
      address: selectedCustomerData.address || '',
      postcode: selectedCustomerData.postcode || '',
    });
    setIsEditingDetails(true);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || !editForm.name.trim()) return;
    try {
      setIsSavingDetails(true);
      await api.updateCustomer(selectedCustomerId, {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim(),
        address: editForm.address.trim(),
        postcode: editForm.postcode.trim().toUpperCase(),
      });
      setIsEditingDetails(false);
      loadCustomerDetails(selectedCustomerId);
      fetchCustomers();
    } catch (err: any) {
      alert(err.message || 'Could not save customer details');
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || !newPropAddress || !newPropPostcode) return;

    try {
      await api.createProperty({
        customer_id: selectedCustomerId,
        address: newPropAddress.trim(),
        postcode: newPropPostcode.trim().toUpperCase(),
        name_and_title: newPropTenant.trim(),
        tel: newPropTel.trim(),
        is_rented: newPropRented,
        notes: '',
      });
      // reset form
      setNewPropAddress('');
      setNewPropPostcode('');
      setNewPropTenant('');
      setNewPropTel('');
      setIsAddingProperty(false);
      // reload details
      loadCustomerDetails(selectedCustomerId);
    } catch (err) {
      console.error('Error creating property:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 px-2.5 sm:px-6">
      {/* Header */}
      <div className="pt-2 sm:pt-4 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 border-b border-slate-200 mb-4">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center">
            <User className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-amber-500 flex-shrink-0" />
            Customer &amp; Property Database
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            View landlord accounts, multiple owned properties, and certificate audit histories
          </p>
        </div>

        {/* Filter Toggle */}
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition flex items-center space-x-1.5 shadow-2xs ${
              showArchived
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{showArchived ? 'Showing Archived' : 'Show Archived'}</span>
          </button>
        </div>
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
          placeholder="Search by customer name, phone number, or email..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400 transition"
        />
      </div>

      {/* Customers List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <RefreshCw className="w-5 h-5 animate-spin mr-2 text-amber-500" />
          <span className="text-sm font-bold">Searching customers...</span>
        </div>
      ) : customers.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200/90 p-6 shadow-2xs">
          <User className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <h3 className="text-base font-bold text-slate-900">No customers found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `No customer matched "${searchQuery}".`
              : 'Customers are created automatically when you save a certificate or an invoice.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {customers.map((cust) => (
            <div
              key={cust.id}
              onClick={() => loadCustomerDetails(cust.id)}
              className={`p-4 bg-white border rounded-xl shadow-2xs hover:shadow-xs transition cursor-pointer flex flex-col justify-between group ${
                cust.is_archived
                  ? 'border-dashed border-slate-300 bg-slate-50/60 opacity-80'
                  : 'border-slate-200/90 hover:border-slate-400'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <h3 className="font-bold text-base text-slate-900 group-hover:text-amber-700 transition">
                    {cust.name}
                  </h3>
                  {cust.is_archived && (
                    <span className="text-[10px] uppercase font-mono font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded border border-slate-300">
                      Archived
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-1 text-xs text-slate-600 font-medium">
                  {cust.address || cust.postcode ? (
                    <div className="flex items-center space-x-1.5">
                      <Home className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{formatBillingAddress(cust)}</span>
                    </div>
                  ) : (
                    (cust.first_property_address || cust.first_property_postcode) && (
                      <div className="flex items-center space-x-1.5" title="Property address (no billing address saved)">
                        <Building className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="truncate">
                          {[cust.first_property_address, cust.first_property_postcode].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )
                  )}
                  {cust.phone && (
                    <div className="flex items-center space-x-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="font-mono">{cust.phone}</span>
                    </div>
                  )}
                  {cust.email && (
                    <div className="flex items-center space-x-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{cust.email}</span>
                    </div>
                  )}
                  {cust.notes && (
                    <p className="text-[11px] text-slate-500 italic mt-1 line-clamp-2">
                      "{cust.notes}"
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-amber-700">
                <span>View properties, certificates &amp; invoices</span>
                <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Customer Details Modal (Properties & Certificate History) */}
      {selectedCustomerId && selectedCustomerData && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-300 flex flex-col">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-start justify-between bg-slate-50/80">
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedCustomerData.name}
                  </h2>
                  {selectedCustomerData.is_archived && (
                    <span className="text-xs uppercase font-mono font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded border border-amber-200">
                      Archived
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1 font-medium">
                  {selectedCustomerData.phone && (
                    <span className="flex items-center font-mono">
                      <Phone className="w-3 h-3 mr-1 text-slate-400" />
                      {selectedCustomerData.phone}
                    </span>
                  )}
                  {selectedCustomerData.email && (
                    <span className="flex items-center">
                      <Mail className="w-3 h-3 mr-1 text-slate-400" />
                      {selectedCustomerData.email}
                    </span>
                  )}
                  <span className="font-mono">Created: {new Date(selectedCustomerData.created_at).toLocaleDateString()}</span>
                </div>
                <div className="text-xs text-slate-600 mt-1.5 font-medium flex items-start">
                  <Home className="w-3 h-3 mr-1 mt-0.5 text-slate-400 flex-shrink-0" />
                  <span>
                    <span className="text-slate-400">Invoice address: </span>
                    {formatBillingAddress(selectedCustomerData) || <em className="text-slate-400">not set</em>}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {onStartInvoice && (
                    <button
                      type="button"
                      onClick={() => {
                        onStartInvoice(selectedCustomerData, null);
                        setSelectedCustomerId(null);
                      }}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-2xs active:scale-95"
                    >
                      <Receipt className="w-3.5 h-3.5 text-amber-400" />
                      <span>New Invoice</span>
                    </button>
                  )}
                  {!isEditingDetails && (
                    <button
                      type="button"
                      onClick={startEditingDetails}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition border border-slate-300 shadow-2xs active:scale-95"
                    >
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                      <span>Edit Details</span>
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg text-lg leading-none transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 space-y-6 flex-1">
              {deleteError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Cannot delete customer</div>
                    <div>{deleteError}</div>
                  </div>
                </div>
              )}

              {isEditingDetails && (
                <form onSubmit={handleSaveDetails} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3 shadow-2xs">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700">Customer Details</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      placeholder="Name / Company"
                      required
                      className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                    />
                    <input
                      type="tel"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      placeholder="Phone"
                      className="font-mono px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                    />
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      placeholder="Email"
                      className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                    />
                    <textarea
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      placeholder="Invoice address (their home or office)"
                      rows={3}
                      className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                    />
                    <input
                      type="text"
                      value={editForm.postcode}
                      onChange={(e) => setEditForm({ ...editForm, postcode: e.target.value.toUpperCase() })}
                      placeholder="Postcode"
                      className="self-start uppercase font-mono px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingDetails(false)}
                      className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingDetails}
                      className="px-3.5 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-2xs transition active:scale-95 disabled:opacity-50"
                    >
                      Save Details
                    </button>
                  </div>
                </form>
              )}

              {/* Section 1: Customer's Properties (Requirement 5) */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center">
                    <Building className="w-4 h-4 mr-1.5 text-amber-600" />
                    Associated Properties ({selectedCustomerData.properties.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsAddingProperty(!isAddingProperty)}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAddingProperty ? 'Cancel' : 'Add Property'}</span>
                  </button>
                </div>

                {/* Add Property Subform */}
                {isAddingProperty && (
                  <form onSubmit={handleCreateProperty} className="mb-4 p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3 shadow-2xs">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-900">Add New Property to Customer</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={newPropAddress}
                        onChange={(e) => setNewPropAddress(e.target.value)}
                        placeholder="Address (e.g. 10 Victoria Road)"
                        required
                        className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                      />
                      <input
                        type="text"
                        value={newPropPostcode}
                        onChange={(e) => setNewPropPostcode(e.target.value.toUpperCase())}
                        placeholder="Postcode (e.g. B15 2TT)"
                        required
                        className="px-3 py-2 border border-slate-300 rounded-lg text-xs uppercase font-mono bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                      />
                      <input
                        type="text"
                        value={newPropTenant}
                        onChange={(e) => setNewPropTenant(e.target.value)}
                        placeholder="Tenant / Occupier Name"
                        className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                      />
                      <input
                        type="tel"
                        value={newPropTel}
                        onChange={(e) => setNewPropTel(e.target.value)}
                        placeholder="Tel Number"
                        className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs"
                      />
                    </div>
                    <div className="flex justify-end space-x-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingProperty(false)}
                        className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-800 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg shadow-2xs transition active:scale-95"
                      >
                        Save Property
                      </button>
                    </div>
                  </form>
                )}

                {selectedCustomerData.properties.length === 0 ? (
                  <div className="text-center py-4 bg-slate-50 rounded-xl text-xs text-slate-500 border border-slate-200/80 font-medium">
                    No properties linked yet. Properties are auto-created when certificates are saved.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomerData.properties.map((prop) => {
                      const propCerts = selectedCustomerData.certificates.filter(
                        (c) => c.property_id === prop.id
                      );
                      return (
                        <div
                          key={prop.id}
                          className="p-3 bg-white border border-slate-200/90 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs"
                        >
                          <div>
                            <div className="font-bold text-sm text-slate-900 flex items-center">
                              <MapPin className="w-3.5 h-3.5 mr-1 text-slate-500" />
                              {prop.address}, {prop.postcode}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 font-medium">
                              {prop.name_and_title && `Occupier: ${prop.name_and_title} • `}
                              {prop.is_rented ? 'Rented' : 'Owner-Occupied'} • <span className="font-mono">{propCerts.length}</span> certificate(s) on file
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2 self-start sm:self-center">
                            {onStartCertificateForProperty && (
                              <button
                                type="button"
                                onClick={() => {
                                  onStartCertificateForProperty(selectedCustomerData, prop);
                                  setSelectedCustomerId(null);
                                }}
                                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition shadow-2xs active:scale-95"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>New Cert</span>
                              </button>
                            )}
                            {onStartInvoice && (
                              <button
                                type="button"
                                onClick={() => {
                                  onStartInvoice(selectedCustomerData, prop);
                                  setSelectedCustomerId(null);
                                }}
                                className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-2xs active:scale-95"
                              >
                                <Receipt className="w-3.5 h-3.5 text-amber-400" />
                                <span>Invoice</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 2: Certificate History (Requirement 4) */}
              <div>
                <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center mb-3">
                  <FileText className="w-4 h-4 mr-1.5 text-amber-600" />
                  Gas Safety Certificate History ({selectedCustomerData.certificates.length})
                </h3>

                {selectedCustomerData.certificates.length === 0 ? (
                  <div className="text-center py-4 bg-slate-50 rounded-xl text-xs text-slate-500 border border-slate-200/80 font-medium">
                    No certificates issued for this customer yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomerData.certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-3 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between hover:bg-slate-50 transition shadow-2xs"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                            <span className="font-mono">CP12 #{cert.serial_no}</span>
                            <span className="text-xs text-slate-500 font-mono font-normal">
                              ({cert.certificate_date})
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5 font-medium">
                            {cert.inspection_address} • <span className="font-mono">{cert.appliances?.length || 0}</span> appliance(s)
                          </div>
                        </div>

                        {onViewCertificate && (
                          <button
                            type="button"
                            onClick={() => {
                              onViewCertificate(cert);
                              setSelectedCustomerId(null);
                            }}
                            className="text-xs font-bold text-slate-800 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-300 shadow-2xs transition"
                          >
                            View / Print
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Invoice History */}
            <div className="px-4 sm:px-5 pb-5">
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center mb-3">
                <Receipt className="w-4 h-4 mr-1.5 text-amber-600" />
                Invoice History ({selectedCustomerData.invoices.length})
              </h3>
              {selectedCustomerData.invoices.length === 0 ? (
                <div className="text-center py-4 bg-slate-50 rounded-xl text-xs text-slate-500 border border-slate-200/80 font-medium">
                  No invoices for this customer yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedCustomerData.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between gap-2 hover:bg-slate-50 transition shadow-2xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 flex flex-wrap items-center gap-x-2">
                          <span className="font-mono">Invoice #{inv.invoice_no}</span>
                          <span className="text-xs text-slate-500 font-mono font-normal">({inv.invoice_date?.slice(0, 10)})</span>
                          <span className="font-mono">{formatMoney(inv.total)}</span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 font-medium truncate">
                          {[inv.site_address, inv.site_postcode].filter(Boolean).join(', ') || 'At billing address'}
                        </div>
                      </div>
                      {onViewInvoice && (
                        <button
                          type="button"
                          onClick={() => {
                            onViewInvoice(inv);
                            setSelectedCustomerId(null);
                          }}
                          className="text-xs font-bold text-slate-800 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg border border-slate-300 shadow-2xs transition flex-shrink-0"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Footer (Archive / Delete with warnings) */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between">
              <div>
                {selectedCustomerData.is_archived ? (
                  <button
                    type="button"
                    onClick={() => handleUnarchiveCustomer(selectedCustomerData.id)}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center transition"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Restore Customer to Active
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleArchiveCustomer(selectedCustomerData.id)}
                    className="text-xs font-bold text-slate-600 hover:text-slate-800 flex items-center transition"
                  >
                    <Archive className="w-3.5 h-3.5 mr-1" />
                    Archive Customer
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleDeleteCustomer(selectedCustomerData.id)}
                className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center transition"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                Permanent Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
