import React from 'react';
import { Home, Users, FileText, Receipt, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';

export type NavTab =
  | 'home'
  | 'new-certificate'
  | 'certificates'
  | 'new-invoice'
  | 'invoices'
  | 'customers'
  | 'settings';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  certCount?: number;
  invoiceCount?: number;
  customerCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab, certCount, invoiceCount, customerCount }) => {
  const items: { tab: NavTab; label: string; icon: React.ElementType; count?: number; activeFor: NavTab[] }[] = [
    { tab: 'home', label: 'Home', icon: Home, activeFor: ['home'] },
    { tab: 'certificates', label: 'Certs', icon: FileText, count: certCount, activeFor: ['certificates', 'new-certificate'] },
    { tab: 'invoices', label: 'Invoices', icon: Receipt, count: invoiceCount, activeFor: ['invoices', 'new-invoice'] },
    { tab: 'customers', label: 'Customers', icon: Users, count: customerCount, activeFor: ['customers'] },
    { tab: 'settings', label: 'Settings', icon: SettingsIcon, activeFor: ['settings'] },
  ];

  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-2 md:py-0 md:h-16 gap-2 md:gap-0">
          {/* Logo / Brand */}
          <div onClick={() => onSelectTab('home')} className="flex items-center space-x-2.5 cursor-pointer select-none group">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-2xs group-hover:bg-amber-400 transition-colors flex-shrink-0">
              <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">Gas Safety &amp; Invoices</span>
              <p className="text-[10px] text-slate-400 hidden lg:block font-medium">CP12 certificates and customer invoicing</p>
            </div>
          </div>

          <nav className="w-full md:w-auto bg-slate-950/70 p-1 rounded-xl border border-slate-800/80">
            <div className="grid grid-cols-5 md:flex md:items-center md:space-x-1 gap-1">
              {items.map(({ tab, label, icon: Icon, count, activeFor }) => {
                const active = activeFor.includes(currentTab);
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onSelectTab(tab)}
                    className={`flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-1.5 px-1 md:px-3 py-1.5 md:py-2 rounded-lg font-bold transition duration-150 cursor-pointer whitespace-nowrap ${
                      active ? 'bg-amber-500 text-slate-950 shadow-2xs' : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="text-[10px] sm:text-xs md:text-sm tracking-tight">{label}</span>
                    {count !== undefined && count > 0 && (
                      <span
                        className={`hidden md:inline text-[10px] px-1 rounded font-mono font-bold ${
                          active ? 'bg-slate-950/15 text-slate-900' : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};
