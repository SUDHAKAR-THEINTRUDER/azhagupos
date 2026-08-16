import React from 'react';
import { Menu, RotateCw, Plus, LogOut } from 'lucide-react';
import { NavSection } from './SidebarNav';

interface HeaderProps {
  currentSection: NavSection;
  onToggleSidebar: () => void;
  onQuickNewBill: () => void;
  onRefreshData: () => void;
  isRefreshing?: boolean;
  todaySalesTotal: number;
  nextInvNum?: number;
  onLogout?: () => void;
}

const sectionTitles: Record<NavSection, string> = {
  billing: 'Azhagu Accessories & Mobiles POS Billing',
  dashboard: 'Business Dashboard',
  credit: 'Credit Logs',
  inventory: 'Inventory',
  'internal-stock': 'Internal Stock',
  suppliers: 'Supplier Purchases',
  expenses: 'Expenses',
  reports: 'Reports',
  history: 'Sales Log',
  customers: 'Customer Directory',
  categories: 'Categories',
  'activity-log': 'System Activity & Audit Logs',
};

export const Header: React.FC<HeaderProps> = ({
  currentSection,
  onToggleSidebar,
  onQuickNewBill,
  onRefreshData,
  isRefreshing = false,
  todaySalesTotal,
  nextInvNum,
  onLogout,
}) => {
  return (
    <header className="h-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-3 sm:px-6 lg:px-8 shrink-0 shadow-sm sticky top-0 z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="md:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs hover:bg-slate-50 active:scale-95 transition-all"
          title="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-base sm:text-xl font-extrabold text-[#0A2540] tracking-tight truncate">
            {currentSection === 'billing' ? (
              <>
                <span className="sm:hidden">POS Billing</span>
                <span className="hidden sm:inline">Azhagu Accessories & Mobiles POS Billing</span>
              </>
            ) : currentSection === 'customers' ? (
              <span>Customer Directory</span>
            ) : currentSection === 'activity-log' ? (
              <>
                <span className="sm:hidden">System Activity</span>
                <span className="hidden sm:inline">System Activity & Audit Logs</span>
              </>
            ) : (
              sectionTitles[currentSection] || 'Azhagu Accessories & Mobiles POS'
            )}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Inv ID Tag if in billing section */}
        {currentSection === 'billing' && nextInvNum && (
          <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-blue-50 border border-blue-100 text-[#0B5ED7] text-xs font-bold shadow-xs whitespace-nowrap shrink-0">
            <span className="text-slate-500 font-semibold text-[11px] sm:text-xs">Inv ID:</span>
            <span className="font-extrabold text-xs sm:text-sm text-[#0B5ED7] tracking-wide">
              AAM{nextInvNum.toString().padStart(3, '0')}
            </span>
          </div>
        )}

        {/* Today's Sales Quick Tag */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-800 text-xs font-bold">
          <span className="text-blue-500">Today:</span>
          <span className="font-extrabold text-sm text-[#0B5ED7]">₹{todaySalesTotal.toLocaleString('en-IN')}</span>
        </div>

        {/* Quick New Bill Button if not in billing section */}
        {currentSection !== 'billing' && (
          <button
            onClick={onQuickNewBill}
            className="flex items-center gap-1.5 bg-[#0B5ED7] hover:bg-blue-700 text-white px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Bill</span>
          </button>
        )}

        {/* Refresh Button */}
        <button
          onClick={onRefreshData}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-slate-600 shadow-xs hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-75 cursor-pointer"
          title="Refresh & Sync Data"
        >
          <RotateCw className={`w-4 h-4 text-slate-500 ${isRefreshing ? 'animate-spin text-[#0B5ED7]' : ''}`} />
          <span className="hidden sm:inline">{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
        </button>

        {/* Logout Button */}
        {onLogout && (
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-red-600 shadow-xs active:scale-95 transition-all"
            title="Log out of POS System"
          >
            <LogOut className="w-4 h-4 text-red-600" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        )}
      </div>
    </header>
  );
};
