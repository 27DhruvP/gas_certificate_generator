import React from 'react';
import { ArrowRight, FileText, Receipt, ShieldCheck } from 'lucide-react';

interface HomeViewProps {
  userName: string;
  onNewCertificate: () => void;
  onNewInvoice: () => void;
  onViewCertificates: () => void;
  onViewInvoices: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  userName,
  onNewCertificate,
  onNewInvoice,
  onViewCertificates,
  onViewInvoices,
}) => {
  const firstName = userName.trim().split(/\s+/)[0];

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 pt-4 sm:pt-10 pb-12">
      <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
        {firstName ? `Hi ${firstName}, what` : 'What'} would you like to do?
      </h1>

      <div className="mt-5 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onNewCertificate}
          className="group text-left p-5 sm:p-6 bg-white border-2 border-slate-200 hover:border-amber-400 rounded-2xl shadow-2xs hover:shadow-md transition active:scale-[0.99]"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="mt-4 text-lg font-black text-slate-900">Gas Safety Certificate</div>
          <p className="mt-1 text-sm text-slate-500">Fill in a CP12 inspection and produce the certificate PDF.</p>
          <div className="mt-4 flex items-center text-sm font-bold text-amber-700">
            Start certificate
            <ArrowRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition" />
          </div>
        </button>

        <button
          type="button"
          onClick={onNewInvoice}
          className="group text-left p-5 sm:p-6 bg-white border-2 border-slate-200 hover:border-amber-400 rounded-2xl shadow-2xs hover:shadow-md transition active:scale-[0.99]"
        >
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
          <div className="mt-4 text-lg font-black text-slate-900">Invoice</div>
          <p className="mt-1 text-sm text-slate-500">Bill a customer for work done, using their saved addresses.</p>
          <div className="mt-4 flex items-center text-sm font-bold text-amber-700">
            Start invoice
            <ArrowRight className="w-4 h-4 ml-1 transform group-hover:translate-x-1 transition" />
          </div>
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        <button
          type="button"
          onClick={onViewCertificates}
          className="inline-flex items-center px-3 py-2 bg-white border border-slate-300 hover:border-slate-400 rounded-lg font-bold text-slate-700"
        >
          <FileText className="w-4 h-4 mr-1.5 text-slate-500" />
          Past certificates
        </button>
        <button
          type="button"
          onClick={onViewInvoices}
          className="inline-flex items-center px-3 py-2 bg-white border border-slate-300 hover:border-slate-400 rounded-lg font-bold text-slate-700"
        >
          <Receipt className="w-4 h-4 mr-1.5 text-slate-500" />
          Past invoices
        </button>
      </div>
    </div>
  );
};
