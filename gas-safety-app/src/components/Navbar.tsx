import React from 'react';
import { PlusCircle, Users, FileText, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';

export type NavTab = 'new-certificate' | 'customers' | 'certificates' | 'settings';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  certCount?: number;
  customerCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  certCount,
  customerCount,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md text-white border-b border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-2 md:py-0 md:h-16 gap-2 md:gap-0">
          {/* Logo / Brand */}
          <div
            onClick={() => onSelectTab('new-certificate')}
            className="flex items-center space-x-2.5 cursor-pointer select-none group"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-2xs group-hover:bg-amber-400 transition-colors flex-shrink-0">
              <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                  Gas Safety CP12
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase font-mono font-bold tracking-wider px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Utility
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden lg:block font-medium">
                UK Landlord Gas Safety Questionnaire &amp; CP12 Engine
              </p>
            </div>
          </div>

          {/* Navigation Bar: 4-column grid on mobile, inline row on desktop */}
          <nav className="w-full md:w-auto bg-slate-950/70 p-1 rounded-xl border border-slate-800/80">
            <div className="grid grid-cols-4 md:flex md:items-center md:space-x-1 gap-1">
              <button
                type="button"
                onClick={() => onSelectTab('new-certificate')}
                className={`flex items-center justify-center space-x-1 sm:space-x-1.5 px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition duration-150 cursor-pointer whitespace-nowrap ${
                  currentTab === 'new-certificate'
                    ? 'bg-amber-500 text-slate-950 shadow-2xs'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="text-[11px] sm:text-xs md:text-sm tracking-tight">New Cert</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('certificates')}
                className={`flex items-center justify-center space-x-1 sm:space-x-1.5 px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition duration-150 cursor-pointer whitespace-nowrap ${
                  currentTab === 'certificates'
                    ? 'bg-slate-800 text-white shadow-2xs border border-slate-700'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="text-[11px] sm:text-xs md:text-sm tracking-tight">Records</span>
                {certCount !== undefined && certCount > 0 && (
                  <span className="text-[9px] sm:text-[10px] bg-slate-700 px-1 py-0.2 rounded font-mono font-bold text-slate-200 ml-0.5">
                    {certCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('customers')}
                className={`flex items-center justify-center space-x-1 sm:space-x-1.5 px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition duration-150 cursor-pointer whitespace-nowrap ${
                  currentTab === 'customers'
                    ? 'bg-slate-800 text-white shadow-2xs border border-slate-700'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="text-[11px] sm:text-xs md:text-sm tracking-tight">Customers</span>
                {customerCount !== undefined && customerCount > 0 && (
                  <span className="text-[9px] sm:text-[10px] bg-slate-700 px-1 py-0.2 rounded font-mono font-bold text-slate-200 ml-0.5">
                    {customerCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('settings')}
                className={`flex items-center justify-center space-x-1 sm:space-x-1.5 px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition duration-150 cursor-pointer whitespace-nowrap ${
                  currentTab === 'settings'
                    ? 'bg-slate-800 text-white shadow-2xs border border-slate-700'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <SettingsIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="text-[11px] sm:text-xs md:text-sm tracking-tight">Settings</span>
              </button>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};
