import React, { useState, useEffect } from 'react';
import { Certificate, Customer, Invoice, Property } from './types';
import { api, session, SessionUser } from './services/api';
import { AuthGate } from './components/AuthGate';
import { Navbar, NavTab } from './components/Navbar';
import { HomeView } from './components/Home/HomeView';
import { NewCertificateView } from './components/NewCertificate/NewCertificateView';
import { CertificatesListView } from './components/Certificates/CertificatesListView';
import { NewInvoiceView, InvoicePrefill } from './components/Invoices/NewInvoiceView';
import { InvoicesListView } from './components/Invoices/InvoicesListView';
import { CustomersView } from './components/Customers/CustomersView';
import { SettingsView } from './components/Settings/SettingsView';

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(session.getUser());

  if (!user) {
    return <AuthGate onAuthenticated={setUser} />;
  }

  return (
    <AuthedApp
      user={user}
      onLogout={() => {
        session.clear();
        setUser(null);
      }}
    />
  );
}

function AuthedApp({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [certCount, setCertCount] = useState<number>(0);
  const [invoiceCount, setInvoiceCount] = useState<number>(0);
  const [customerCount, setCustomerCount] = useState<number>(0);
  const [prefillCertificate, setPrefillCertificate] = useState<Certificate | null>(null);
  const [invoicePrefill, setInvoicePrefill] = useState<InvoicePrefill | null>(null);
  // Bumped each time an invoice is started so the form remounts with fresh state
  const [invoiceFormKey, setInvoiceFormKey] = useState(0);

  const refreshCounts = async () => {
    try {
      const [certs, invoices, custs] = await Promise.all([api.getCertificates(), api.getInvoices(), api.getCustomers()]);
      setCertCount(certs.length);
      setInvoiceCount(invoices.length);
      setCustomerCount(custs.length);
    } catch (err) {
      console.error('Error loading counts:', err);
    }
  };

  useEffect(() => {
    refreshCounts();
  }, []);

  const goTo = (tab: NavTab) => {
    setActiveTab(tab);
    refreshCounts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startCertificate = (prefill: Certificate | null = null) => {
    setPrefillCertificate(prefill);
    goTo('new-certificate');
  };

  const startInvoice = (prefill: InvoicePrefill | null = null) => {
    setInvoicePrefill(prefill);
    setInvoiceFormKey((k) => k + 1);
    goTo('new-invoice');
  };

  const handleStartCertForProperty = (customer: Customer, property: Property) => {
    const partialCert: Partial<Certificate> = {
      customer_id: customer.id,
      customer_name: customer.name,
      property_id: property.id,
      inspection_name_title: property.name_and_title || '',
      inspection_address: property.address,
      inspection_postcode: property.postcode,
      inspection_tel: property.tel || customer.phone || '',
      inspection_rented: property.is_rented ? 'Yes' : 'No',
    };
    startCertificate(partialCert as Certificate);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-amber-400 selection:text-slate-950 flex flex-col antialiased">
      <Navbar
        currentTab={activeTab}
        onSelectTab={goTo}
        certCount={certCount}
        invoiceCount={invoiceCount}
        customerCount={customerCount}
      />

      <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 pt-2 flex justify-end items-center gap-3 text-xs text-slate-500">
        <span>{user.name} ({user.role})</span>
        <button onClick={onLogout} className="underline hover:text-slate-800">
          Log out
        </button>
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto py-2 sm:py-4">
        {activeTab === 'home' && (
          <HomeView
            userName={user.name}
            onNewCertificate={() => startCertificate()}
            onNewInvoice={() => startInvoice()}
            onViewCertificates={() => goTo('certificates')}
            onViewInvoices={() => goTo('invoices')}
          />
        )}

        {activeTab === 'new-certificate' && (
          <NewCertificateView
            onCertificateSaved={() => refreshCounts()}
            prefillCertificate={prefillCertificate}
            onViewCertificatesList={() => goTo('certificates')}
          />
        )}

        {activeTab === 'certificates' && (
          <CertificatesListView
            onCopyCertificate={(cert) => startCertificate(cert)}
            onNewCertificateClick={() => startCertificate()}
          />
        )}

        {activeTab === 'new-invoice' && (
          <NewInvoiceView
            key={invoiceFormKey}
            prefill={invoicePrefill}
            onSaved={() => refreshCounts()}
            onViewInvoices={() => goTo('invoices')}
          />
        )}

        {activeTab === 'invoices' && (
          <InvoicesListView
            onNewInvoice={() => startInvoice()}
            onEditInvoice={(invoice: Invoice) => startInvoice({ invoice })}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersView
            onStartCertificateForProperty={handleStartCertForProperty}
            onStartInvoice={(customer, property) => startInvoice({ customer, property })}
            onViewCertificate={() => goTo('certificates')}
            onViewInvoice={(invoice) => startInvoice({ invoice })}
          />
        )}

        {activeTab === 'settings' && <SettingsView />}
      </main>
    </div>
  );
}
