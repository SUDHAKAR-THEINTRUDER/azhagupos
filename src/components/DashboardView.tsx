import React, { useState } from 'react';
import { 
  BarChart3, 
  AlertTriangle, 
  CreditCard, 
  Wallet, 
  ShoppingCart, 
  TrendingUp, 
  Package, 
  Clock, 
  ArrowRight,
  Plus,
  CheckCircle2,
  Filter,
  X
} from 'lucide-react';
import { Bill, Product, Supplier, Expense, ActivityLogItem, Customer } from '../types';
import { isDateToday, isDateCurrentMonth, isDateCurrentYear, formatToDDMMYYYY, formatIsoToDisplay } from '../utils/dateUtils';

interface DashboardViewProps {
  bills: Bill[];
  products: Product[];
  suppliers: Supplier[];
  expenses: Expense[];
  activities: ActivityLogItem[];
  customers?: Customer[];
  onNavigate: (section: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  bills,
  products,
  suppliers,
  expenses,
  activities,
  customers = [],
  onNavigate,
}) => {
  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const currentMonthYear = new Date().toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });

  const safeFmt = (val: number) => {
    if (val === undefined || val === null || isNaN(val) || !isFinite(val)) return '0';
    return val.toLocaleString('en-IN');
  };

  const [activityFilter, setActivityFilter] = useState<'DAY' | 'MONTH' | 'YEAR' | 'ALL'>('ALL');
  const [isLowStockDismissed, setIsLowStockDismissed] = useState<boolean>(false);

  const dismissLowStockAlert = (event?: React.MouseEvent) => {
    event?.stopPropagation();
    event?.preventDefault();
    setIsLowStockDismissed(true);
  };

  const filteredActivities = activities.filter((act) => {
    if (activityFilter === 'DAY') return isDateToday(act.date);
    if (activityFilter === 'MONTH') return isDateCurrentMonth(act.date);
    if (activityFilter === 'YEAR') return isDateCurrentYear(act.date);
    return true;
  });

  const cycleActivityFilter = () => {
    if (activityFilter === 'ALL') setActivityFilter('DAY');
    else if (activityFilter === 'DAY') setActivityFilter('MONTH');
    else if (activityFilter === 'MONTH') setActivityFilter('YEAR');
    else setActivityFilter('ALL');
  };

  // Today Stats
  const todayBills = bills.filter((b) => isDateToday(b.date));
  const todaySales = todayBills.reduce((sum, b) => sum + (b.total || 0), 0);
  const todayCredits = todayBills.reduce((sum, b) => sum + (b.balance || 0), 0);
  const todayExpenses = expenses
    .filter((e) => isDateToday(e.date))
    .reduce((sum, e) => sum + (e.amount || 0), 0);
  const todayProfit = todaySales - todayExpenses;

  // Monthly Stats
  const monthBills = bills.filter((b) => isDateCurrentMonth(b.date));
  const monthSales = monthBills.reduce((sum, b) => sum + (b.total || 0), 0);
  const monthCredits = monthBills.reduce((sum, b) => sum + (b.balance || 0), 0);
  const monthExpenses = expenses
    .filter((e) => isDateCurrentMonth(e.date))
    .reduce((sum, e) => sum + (e.amount || 0), 0);
  const monthProfit = monthSales - monthExpenses;

  const lowStockItems = products.filter((p) => (p.stock || 0) < 3);
  const totalSupplierDues = suppliers.reduce((sum, s) => sum + Math.max(0, (s.billAmt || 0) - (s.paidAmt || 0)), 0);

  // Overall Customer Credit Log Dues Calculation
  const totalCustomerCreditDues = customers.reduce(
    (sum, c) => sum + Math.max(0, c.totalCreditDue || 0),
    0
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner with Quick Actions */}
      <div className="panel-surface p-5 sm:p-6 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0A2540]">
            Welcome to Azhagu Accessories & Mobiles POS
          </h2>
        </div>

        <div className="flex items-center justify-center gap-2 sm:gap-3 w-full sm:w-auto overflow-hidden">
          <button
            onClick={() => onNavigate('billing')}
            className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-3 sm:px-5 py-2.5 rounded-xl font-bold text-[10px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 shadow-lg shadow-blue-600/25 active:scale-95 transition-all whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>New Sale</span>
          </button>
          <button
            onClick={() => onNavigate('credit')}
            className="bg-amber-500 hover:bg-amber-600 text-white px-3 sm:px-4 py-2.5 rounded-xl font-bold text-[10px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md active:scale-95 transition-all whitespace-nowrap"
          >
            <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Credit Dues</span>
          </button>
        </div>
      </div>

      {/* Low Stock Banner Warning (Shown when stock is low) */}
      {!isLowStockDismissed && lowStockItems.length > 0 && (
        <div 
          onClick={() => onNavigate('inventory')}
          className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center justify-between gap-4 cursor-pointer hover:bg-red-100/70 transition-all"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-sm text-red-900">
                Low Stock Alert: {lowStockItems.length} Products Need Reordering!
              </h4>
              <p className="text-xs font-medium text-red-700">
                Items like {lowStockItems.slice(0, 3).map(i => i.name).join(', ')} have fallen below minimum stock limits.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-xl uppercase">
              Reorder Stock →
            </span>
            <button
              type="button"
              onClick={dismissLowStockAlert}
              aria-label="Close low stock alert"
              className="w-8 h-8 rounded-full bg-white/80 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center transition-colors shadow-sm"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ROW 1: TODAY STATS */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#0B5ED7]" /> Today's Performance
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
          {/* Today Sales */}
          <div 
            onClick={() => onNavigate('history')}
            className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start mb-2">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                Today
              </span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Today's Sales
            </p>
            <h3 className="text-xl sm:text-2xl font-black text-[#0A2540] tracking-tight mt-0.5">
              ₹{safeFmt(todaySales)}
            </h3>
          </div>

          {/* Today Expenses */}
          <div 
            onClick={() => onNavigate('expenses')}
            className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start mb-2">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                Today
              </span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Today's Expenses
            </p>
            <h3 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight mt-0.5">
              ₹{safeFmt(todayExpenses)}
            </h3>
          </div>

          {/* Today Profit */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
            <div className="flex justify-between items-start mb-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                Net Profit
              </span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Today's Profit
            </p>
            <h3 className={`text-xl sm:text-2xl font-black tracking-tight mt-0.5 ${todayProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              ₹{safeFmt(todayProfit)}
            </h3>
          </div>
        </div>
      </div>

      {/* ROW 2: MONTHLY STATS */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" /> Monthly Overview
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
          {/* Monthly Sales */}
          <div 
            onClick={() => onNavigate('history')}
            className="bg-indigo-900 text-white p-4 sm:p-5 rounded-2xl shadow-xs hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start mb-2">
              <div className="w-9 h-9 rounded-xl bg-white/10 text-indigo-200 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-bold text-indigo-200 bg-white/10 px-2 py-0.5 rounded-full">
                This Month
              </span>
            </div>
            <p className="text-[10px] font-black text-indigo-200 uppercase tracking-wider">
              Monthly Sales
            </p>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight mt-0.5">
              ₹{safeFmt(monthSales)}
            </h3>
          </div>

          {/* Monthly Expenses */}
          <div 
            onClick={() => onNavigate('expenses')}
            className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex justify-between items-start mb-2">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                This Month
              </span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Monthly Expenses
            </p>
            <h3 className="text-xl sm:text-2xl font-black text-rose-600 tracking-tight mt-0.5">
              ₹{safeFmt(monthExpenses)}
            </h3>
          </div>

          {/* Monthly Profit */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
            <div className="flex justify-between items-start mb-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                Monthly Net
              </span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Monthly Profit
            </p>
            <h3 className={`text-xl sm:text-2xl font-black tracking-tight mt-0.5 ${monthProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              ₹{safeFmt(monthProfit)}
            </h3>
          </div>
        </div>
      </div>

      {/* Two Column Grid: Low Stock Alert List & Recent Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Low Stock Items Column */}
        <div className="lg:col-span-5 panel-surface p-5 sm:p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#0A2540] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" /> Stock Reorder Warnings
            </h3>
            <button
              onClick={() => onNavigate('inventory')}
              className="text-[11px] font-bold text-[#0B5ED7] hover:underline"
            >
              View All
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs italic">
              All inventory stock levels are healthy!
            </div>
          ) : (
            <div className="space-y-2.5">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-red-50/60 border border-red-100 rounded-xl flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-xs text-[#0A2540]">{item.name}</p>
                    <p className="text-[10px] font-semibold text-slate-500">{item.category}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 bg-red-600 text-white rounded-lg text-xs font-black whitespace-nowrap">
                      {item.stock} left
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity Log Column */}
        <div className="lg:col-span-7 panel-surface p-5 sm:p-6 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
            <h3 className="text-xs font-black uppercase tracking-widest text-[#0A2540] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0B5ED7]" /> Recent System Activity
            </h3>

            {/* Single button filter with Day / Month / Year switcher */}
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setActivityFilter('DAY')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'DAY'
                    ? 'bg-[#0B5ED7] text-white shadow-xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Filter activities from today"
              >
                Day
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('MONTH')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'MONTH'
                    ? 'bg-[#0B5ED7] text-white shadow-xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Filter activities from this month"
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('YEAR')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'YEAR'
                    ? 'bg-[#0B5ED7] text-white shadow-xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Filter activities from this year"
              >
                Year
              </button>
              <button
                type="button"
                onClick={() => setActivityFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  activityFilter === 'ALL'
                    ? 'bg-[#0B5ED7] text-white shadow-xs font-extrabold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Show all activities"
              >
                All
              </button>
            </div>
          </div>

          {filteredActivities.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs italic">
              No recent transactions recorded {activityFilter !== 'ALL' ? `for this ${activityFilter.toLowerCase()}` : ''}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto custom-scroll pr-1">
              {filteredActivities.slice(0, 15).map((act) => (
                <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-[#0B5ED7] flex items-center justify-center shrink-0 font-bold text-xs">
                      ✓
                    </div>
                    <div>
                      <p className="font-bold text-xs text-[#0A2540] uppercase">{act.title}</p>
                      <p className="text-[11px] text-slate-500 font-medium">{act.detail}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                    <span className="sm:hidden">{formatToDDMMYYYY(act.date, ' ')}</span>
                    <span className="hidden sm:inline">{act.date}</span>
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 mt-2 border-t border-slate-100 text-center">
            <button
              onClick={() => onNavigate('activity-log' as any)}
              className="text-xs font-bold text-[#0B5ED7] hover:underline inline-flex items-center gap-1"
            >
              View Full Audit Trail & Activity Logs →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
