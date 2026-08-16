import React from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Boxes,
  Truck, 
  Wallet, 
  History, 
  Users, 
  Layers, 
  CreditCard,
  BarChart3,
  Activity,
  X 
} from 'lucide-react';

export type NavSection = 
  | 'billing' 
  | 'dashboard' 
  | 'internal-stock'
  | 'inventory' 
  | 'credit' 
  | 'suppliers' 
  | 'expenses' 
  | 'history' 
  | 'reports'
  | 'customers' 
  | 'categories'
  | 'activity-log';

interface SidebarNavProps {
  currentSection: NavSection;
  onSelectSection: (sec: NavSection) => void;
  isOpen: boolean;
  onCloseMobile: () => void;
  creditDueCount?: number;
  lowStockCount?: number;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  currentSection,
  onSelectSection,
  isOpen,
  onCloseMobile,
  creditDueCount = 0,
  lowStockCount = 0,
}) => {
  const navItems: { id: NavSection; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'billing', label: 'New Billing', icon: <ShoppingCart className="w-5 h-5" /> },
    { id: 'credit', label: 'Credit Logs', icon: <CreditCard className="w-5 h-5" />, badge: creditDueCount > 0 ? creditDueCount : undefined, badgeColor: 'bg-amber-500' },
    { id: 'internal-stock', label: 'Internal Stock', icon: <Boxes className="w-5 h-5" /> },
    { id: 'inventory', label: 'Inventory', icon: <Package className="w-5 h-5" />, badge: lowStockCount > 0 ? lowStockCount : undefined, badgeColor: 'bg-red-500' },
    { id: 'suppliers', label: 'Suppliers', icon: <Truck className="w-5 h-5" /> },
    { id: 'expenses', label: 'Expenses', icon: <Wallet className="w-5 h-5" /> },
    { id: 'history', label: 'Sales Log', icon: <History className="w-5 h-5" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'customers', label: 'Customer Directory', icon: <Users className="w-5 h-5" /> },
    { id: 'categories', label: 'Categories', icon: <Layers className="w-5 h-5" /> },
    { id: 'activity-log', label: 'System Activity', icon: <Activity className="w-5 h-5" /> },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs md:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 md:w-64 bg-gradient-to-b from-[#071c30] to-[#0A2540] text-white flex flex-col shrink-0 transition-transform duration-300 ease-in-out shadow-2xl md:static md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Branding */}
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <img 
              src="/logo.png" 
              alt="Azhagu Accessories & Mobiles Logo" 
              className="w-16 h-16 shrink-0 rounded-2xl object-contain ring-2 ring-blue-500/30 shadow-lg bg-white p-1" 
              onError={(e) => {
                // Fallback icon if logo image fails
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div>
              <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-white leading-tight">
                Azhagu Accessories & Mobiles
              </h1>
            </div>
          </div>
          <button 
            onClick={onCloseMobile} 
            className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto custom-scroll">
          {navItems.map((item) => {
            const isActive = currentSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0B5ED7] to-[#2563eb] text-white shadow-lg shadow-blue-600/30 translate-x-1'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-white' : 'text-slate-400'}>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={`px-2 py-0.5 text-[10px] font-extrabold text-white rounded-full ${item.badgeColor || 'bg-blue-600'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>
    </>
  );
};
