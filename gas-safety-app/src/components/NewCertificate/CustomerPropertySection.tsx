import React, { useState, useEffect, useRef } from 'react';
import { Customer, Property, Certificate } from '../../types';
import { api } from '../../services/api';
import { Search, Building, User, Copy, CheckCircle2, MapPin, Phone, Home } from 'lucide-react';

interface CustomerPropertySectionProps {
  customerName: string;
  setCustomerName: (name: string) => void;
  customerId: string;
  setCustomerId: (id: string) => void;

  propertyId: string;
  setPropertyId: (id: string) => void;
  inspectionAddress: string;
  setInspectionAddress: (addr: string) => void;
  inspectionPostcode: string;
  setInspectionPostcode: (postcode: string) => void;
  inspectionTel: string;
  setInspectionTel: (tel: string) => void;
  inspectionNameTitle: string;
  setInspectionNameTitle: (nameTitle: string) => void;
  inspectionRented: 'Yes' | 'No';
  setInspectionRented: (rented: 'Yes' | 'No') => void;

  onCopyPreviousCertificate: (prevCert: Certificate) => void;
}

export const CustomerPropertySection: React.FC<CustomerPropertySectionProps> = ({
  customerName,
  setCustomerName,
  customerId,
  setCustomerId,
  propertyId,
  setPropertyId,
  inspectionAddress,
  setInspectionAddress,
  inspectionPostcode,
  setInspectionPostcode,
  inspectionTel,
  setInspectionTel,
  inspectionNameTitle,
  setInspectionNameTitle,
  inspectionRented,
  setInspectionRented,
  onCopyPreviousCertificate,
}) => {
  const [customerSuggestions, setCustomerSuggestions] = useState<Customer[]>([]);
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [customerProperties, setCustomerProperties] = useState<Property[]>([]);
  const [propertySuggestions, setPropertySuggestions] = useState<Property[]>([]);
  const [isPropertyDropdownOpen, setIsPropertyDropdownOpen] = useState(false);
  const [latestCert, setLatestCert] = useState<Certificate | null>(null);
  const [isLoadingLatestCert, setIsLoadingLatestCert] = useState(false);

  const customerInputRef = useRef<HTMLInputElement>(null);
  const propertyInputRef = useRef<HTMLInputElement>(null);
  const customerDropdownRef = useRef<HTMLDivElement>(null);
  const propertyDropdownRef = useRef<HTMLDivElement>(null);

  // Live autocomplete customer search as user types
  useEffect(() => {
    // If a customer is already linked or search text is empty, do NOT search or reopen dropdown
    if (customerId || !customerName || customerName.trim().length === 0) {
      setCustomerSuggestions([]);
      setIsCustomerDropdownOpen(false);
      return;
    }

    let isMounted = true;
    const fetchCustomers = async () => {
      try {
        const results = await api.getCustomers(customerName.trim(), false);
        if (isMounted) {
          setCustomerSuggestions(results);
          setIsCustomerDropdownOpen(results.length > 0);
        }
      } catch (err) {
        console.error('Error searching customers:', err);
      }
    };

    const timer = setTimeout(fetchCustomers, 100);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [customerName, customerId]);

  // Load customer's properties when a customerId is selected
  useEffect(() => {
    if (!customerId) {
      setCustomerProperties([]);
      return;
    }

    let isMounted = true;
    api.getProperties(customerId)
      .then((props) => {
        if (isMounted) {
          setCustomerProperties(props);
        }
      })
      .catch((err) => console.error('Error fetching customer properties:', err));

    return () => {
      isMounted = false;
    };
  }, [customerId]);

  // Live property search filtered ONLY to selected customer
  useEffect(() => {
    if (!customerId || !inspectionAddress || propertyId) {
      setPropertySuggestions([]);
      setIsPropertyDropdownOpen(false);
      return;
    }

    const q = inspectionAddress.toLowerCase().trim();
    const filtered = customerProperties.filter((p) =>
      p.address.toLowerCase().includes(q) ||
      p.postcode.toLowerCase().includes(q) ||
      (p.name_and_title && p.name_and_title.toLowerCase().includes(q))
    );

    setPropertySuggestions(filtered);
    setIsPropertyDropdownOpen(filtered.length > 0);
  }, [inspectionAddress, customerId, customerProperties, propertyId]);

  // Fetch latest certificate when propertyId changes
  useEffect(() => {
    if (!propertyId) {
      setLatestCert(null);
      return;
    }

    setIsLoadingLatestCert(true);
    api.getLatestCertificateForProperty(propertyId)
      .then((cert) => {
        setLatestCert(cert);
      })
      .catch(() => setLatestCert(null))
      .finally(() => setIsLoadingLatestCert(false));
  }, [propertyId]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(e.target as Node) &&
        !customerInputRef.current?.contains(e.target as Node)
      ) {
        setIsCustomerDropdownOpen(false);
      }
      if (
        propertyDropdownRef.current &&
        !propertyDropdownRef.current.contains(e.target as Node) &&
        !propertyInputRef.current?.contains(e.target as Node)
      ) {
        setIsPropertyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCustomer = (customer: Customer) => {
    setCustomerName(customer.name);
    setCustomerId(customer.id);
    setCustomerSuggestions([]);
    setIsCustomerDropdownOpen(false);
    // If customer has a default phone, autofill if empty
    if (customer.phone && !inspectionTel) {
      setInspectionTel(customer.phone);
    }
  };

  const handleCustomerInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCustomerName(value);
    // If the user modifies the text away from selected customer, clear the customer ID link
    if (customerId) {
      setCustomerId('');
      setPropertyId('');
    }
  };

  const handleSelectProperty = (prop: Property) => {
    setPropertyId(prop.id);
    setInspectionAddress(prop.address);
    setInspectionPostcode(prop.postcode);
    if (prop.tel) setInspectionTel(prop.tel);
    if (prop.name_and_title) setInspectionNameTitle(prop.name_and_title);
    setInspectionRented(prop.is_rented ? 'Yes' : 'No');
    setPropertySuggestions([]);
    setIsPropertyDropdownOpen(false);
  };

  const handlePropertyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInspectionAddress(value);
    if (propertyId) {
      setPropertyId('');
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. CUSTOMER NAME (First Field with Live Autocomplete) */}
      <div className="relative" ref={customerDropdownRef}>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="customer-name-input" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Customer / Landlord Name <span className="text-red-500">*</span>
          </label>
          {customerId ? (
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Existing Customer Linked
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              {customerName.trim() ? 'New Customer (Auto-saves on complete)' : 'Type to search or enter new'}
            </span>
          )}
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <User className="w-4 h-4" />
          </div>
          <input
            id="customer-name-input"
            ref={customerInputRef}
            type="text"
            value={customerName}
            onChange={handleCustomerInputChange}
            onFocus={() => {
              if (customerSuggestions.length > 0) setIsCustomerDropdownOpen(true);
            }}
            placeholder="e.g. Oakwood Lettings Ltd or Sarah Jenkins"
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 font-medium transition shadow-2xs hover:border-slate-400"
            autoComplete="off"
          />
        </div>

        {/* Customer Autocomplete Dropdown */}
        {isCustomerDropdownOpen && customerSuggestions.length > 0 && (
          <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100 animate-in fade-in-50 duration-75">
            <div className="px-3 py-1.5 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider bg-slate-50">
              Existing Customers:
            </div>
            {customerSuggestions.map((cust) => (
              <button
                key={cust.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectCustomer(cust);
                }}
                onClick={() => handleSelectCustomer(cust)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-amber-50/70 focus:bg-amber-50/70 transition flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 group-hover:text-amber-700">
                    {cust.name}
                  </div>
                  {(cust.phone || cust.email) && (
                    <div className="text-xs text-slate-500 flex items-center space-x-2 mt-0.5 font-mono text-[11px]">
                      {cust.phone && <span>{cust.phone}</span>}
                      {cust.email && <span>• {cust.email}</span>}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Customer's saved properties quick-chips (if customer is selected) */}
      {customerId && customerProperties.length > 0 && (
        <div className="bg-slate-50 border border-slate-200/90 rounded-lg p-3">
          <div className="text-xs font-bold text-slate-800 mb-2 flex items-center">
            <Building className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
            <span>Saved properties for {customerName} ({customerProperties.length}):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {customerProperties.map((prop) => {
              const isSelected = propertyId === prop.id;
              return (
                <button
                  key={prop.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectProperty(prop);
                  }}
                  onClick={() => handleSelectProperty(prop)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium text-left transition flex items-center space-x-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-amber-400 border-slate-900 shadow-2xs font-bold'
                      : 'bg-white text-slate-800 border-slate-300 hover:border-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <MapPin className="w-3 h-3 flex-shrink-0 text-slate-400" />
                  <span className="truncate max-w-[220px]">{prop.address}, {prop.postcode}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. INSPECTION PROPERTY ADDRESS */}
      <div className="relative" ref={propertyDropdownRef}>
        <div className="flex items-center justify-between mb-1">
          <label htmlFor="inspection-address-input" className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Inspection Address <span className="text-red-500">*</span>
          </label>
          {propertyId ? (
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Saved Property
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              {inspectionAddress.trim() ? 'New Property (Auto-saves)' : 'Search saved or enter new address'}
            </span>
          )}
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <MapPin className="w-4 h-4" />
          </div>
          <input
            id="inspection-address-input"
            ref={propertyInputRef}
            type="text"
            value={inspectionAddress}
            onChange={handlePropertyInputChange}
            onFocus={() => {
              if (propertySuggestions.length > 0) setIsPropertyDropdownOpen(true);
            }}
            placeholder="e.g. 28 Oakwood Road, Solihull"
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 font-medium transition shadow-2xs hover:border-slate-400"
            autoComplete="off"
          />
        </div>

        {/* Property Autocomplete Dropdown (filtered ONLY to selected customer's properties) */}
        {isPropertyDropdownOpen && propertySuggestions.length > 0 && (
          <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100 animate-in fade-in-50 duration-75">
            <div className="px-3 py-1.5 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider bg-slate-50">
              Saved properties for {customerName}:
            </div>
            {propertySuggestions.map((prop) => (
              <button
                key={prop.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectProperty(prop);
                }}
                onClick={() => handleSelectProperty(prop)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-amber-50/70 transition flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 group-hover:text-amber-700">
                    {prop.address}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono text-[11px]">
                    Postcode: <span className="font-bold text-slate-700">{prop.postcode}</span>
                    {prop.name_and_title && ` • Occupier: ${prop.name_and_title}`}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Copy Previous Certificate Banner (Requirement 7) */}
      {propertyId && latestCert && (
        <div className="bg-blue-50/90 border border-blue-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
          <div>
            <div className="text-xs font-bold text-blue-950 flex items-center">
              <Copy className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
              Previous Certificate Found (Serial No: #{latestCert.serial_no})
            </div>
            <div className="text-xs text-blue-800 mt-0.5">
              Issued {latestCert.certificate_date} • {latestCert.appliances.length} appliance(s) recorded
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCopyPreviousCertificate(latestCert)}
            className="inline-flex items-center justify-center space-x-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs transition active:scale-95"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Previous Certificate</span>
          </button>
        </div>
      )}

      {/* Address Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="inspection-postcode-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
            Postcode <span className="text-red-500">*</span>
          </label>
          <input
            id="inspection-postcode-input"
            type="text"
            value={inspectionPostcode}
            onChange={(e) => setInspectionPostcode(e.target.value.toUpperCase())}
            placeholder="e.g. B91 3AB"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono font-bold uppercase text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
          />
        </div>

        <div>
          <label htmlFor="inspection-name-title-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
            Occupier Name &amp; Title
          </label>
          <input
            id="inspection-name-title-input"
            type="text"
            value={inspectionNameTitle}
            onChange={(e) => setInspectionNameTitle(e.target.value)}
            placeholder="e.g. Mr & Mrs J. Evans"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
          />
        </div>

        <div>
          <label htmlFor="inspection-tel-input" className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
            Occupier Tel
          </label>
          <input
            id="inspection-tel-input"
            type="tel"
            value={inspectionTel}
            onChange={(e) => setInspectionTel(e.target.value)}
            placeholder="e.g. 0121 496 0123"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:ring-1 focus:ring-slate-900 focus:border-slate-900 shadow-2xs hover:border-slate-400"
          />
        </div>
      </div>

      {/* Rented Property Question Card */}
      <div id="rented-property-question-card" className="mt-4 p-4 bg-slate-50 border border-slate-200/90 rounded-xl shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
              <Home className="w-4 h-4 text-amber-500 flex-shrink-0" />
              Is this a rented property? <span className="text-rose-600">*</span>
            </span>
            <p className="text-xs text-slate-500">
              Landlord / Letting Agent address is required for rented tenancies. If No (Owner-Occupied), landlord address is skipped.
            </p>
          </div>
          <div className="inline-flex bg-slate-200/80 p-1 rounded-lg border border-slate-300 flex-shrink-0">
            <button
              id="rented-property-yes-btn"
              type="button"
              onClick={() => setInspectionRented('Yes')}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-md transition ${
                inspectionRented === 'Yes'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/60'
              }`}
            >
              Yes (Rented Property)
            </button>
            <button
              id="rented-property-no-btn"
              type="button"
              onClick={() => setInspectionRented('No')}
              className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-md transition ${
                inspectionRented === 'No'
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-300/60'
              }`}
            >
              No (Owner-Occupied)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
