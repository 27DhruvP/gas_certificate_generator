/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Certificate, Customer, Property } from './types';
import { api, session, SessionUser } from './services/api';
import { AuthGate } from './components/AuthGate';
import { Navbar, NavTab } from './components/Navbar';
import { NewCertificateView } from './components/NewCertificate/NewCertificateView';
import { CertificatesListView } from './components/Certificates/CertificatesListView';
import { CustomersView } from './components/Customers/CustomersView';
import { SettingsView } from './components/Settings/SettingsView';

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(session.getUser());
  const [activeTab, setActiveTab] = useState<NavTab>('new-certificate');
  const [certCount, setCertCount] = useState<number>(0);
  const [customerCount, setCustomerCount] = useState<number>(0);
  const [prefillCertificate, setPrefillCertificate] = useState<Certificate | null>(null);

  if (!user) {
    return <AuthGate onAuthenticated={setUser} />;
  }

  const refreshCounts = async () => {
    try {
      const [certs, custs] = await Promise.all([
        api.getCertificates(),
        api.getCustomers(),
      ]);
      setCertCount(certs.length);
      setCustomerCount(custs.length);
    } catch (err) {
      console.error('Error loading counts:', err);
    }
  };

  useEffect(() => {
    refreshCounts();
  }, []);

  const handleCertificateSaved = (cert: Certificate) => {
    refreshCounts();
  };

  const handleCopyCertificate = (cert: Certificate) => {
    setPrefillCertificate(cert);
    setActiveTab('new-certificate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartCertForProperty = (customer: Customer, property: Property) => {
    // Construct a prefill template for this customer and property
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
    setPrefillCertificate(partialCert as Certificate);
    setActiveTab('new-certificate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-amber-400 selection:text-slate-950 flex flex-col antialiased">
      <Navbar
        currentTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          refreshCounts();
        }}
        certCount={certCount}
        customerCount={customerCount}
      />

      <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 pt-2 flex justify-end items-center gap-3 text-xs text-slate-500">
        <span>{user.name} ({user.role})</span>
        <button
          onClick={() => { session.clear(); setUser(null); }}
          className="underline hover:text-slate-800"
        >
          Log out
        </button>
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto py-2 sm:py-4">
        {activeTab === 'new-certificate' && (
          <NewCertificateView
            onCertificateSaved={handleCertificateSaved}
            prefillCertificate={prefillCertificate}
            onViewCertificatesList={() => {
              setActiveTab('certificates');
              refreshCounts();
            }}
          />
        )}

        {activeTab === 'certificates' && (
          <CertificatesListView
            onCopyCertificate={handleCopyCertificate}
            onNewCertificateClick={() => {
              setPrefillCertificate(null);
              setActiveTab('new-certificate');
            }}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersView
            onStartCertificateForProperty={handleStartCertForProperty}
            onViewCertificate={(cert) => {
              setActiveTab('certificates');
            }}
          />
        )}

        {activeTab === 'settings' && <SettingsView />}
      </main>
    </div>
  );
}
