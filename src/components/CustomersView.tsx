import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Trash2, 
  Edit, 
  CreditCard, 
  X, 
  Printer, 
  Download, 
  Calendar, 
  Filter, 
  TrendingUp, 
  ShoppingBag,
  DollarSign,
  UserCheck
} from 'lucide-react';
import { Customer, Bill, CreditRecord } from '../types';
import { generateCustomerReportPDF, CustomerReportRow } from '../utils/pdfGenerator';
import { 
  formatDisplayToIso, 
  formatIsoToDisplay, 
  isDateToday, 
  isDateCurrentMonth, 
  isDateCurrentYear, 
  getTodayIsoDate,
  formatToDDMMYYYY
} from '../utils/dateUtils';
import { matchesSearch } from '../utils/searchUtils';

interface CustomersViewProps {
  customers: Customer[];
  bills?: Bill[];
  creditLogs?: CreditRecord[];
  onEditCustomer?: (id: number, name: string, mobile: string, addr: string) => void;
  onDeleteCustomer: (id: number) => void;
  onNavigateToCredit: () => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  bills = [],
  creditLogs = [],
  onEditCustomer,
  onDeleteCustomer,
  onNavigateToCredit,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [period, setPeriod] = useState<'today' | 'month' | 'year' | 'custom' | 'all'>('month');
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [endDate, setEndDate] = useState(getTodayIsoDate());
  const [activityFilter, setActivityFilter] = useState<'all' | 'active' | 'dues'>('all');

  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [editName, setEditName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editAddr, setEditAddr] = useState('');

  // Date Labels
  const now = new Date();
  const todayStr = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const currentMonthStr = now.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
  const currentYearStr = now.getFullYear().toString();

  const getPeriodLabel = () => {
    if (period === 'today') return `Today (${todayStr})`;
    if (period === 'month') return `This Month (${currentMonthStr})`;
    if (period === 'year') return `This Year (${currentYearStr})`;
    if (period === 'custom') {
      const s = startDate ? formatIsoToDisplay(startDate) : 'Start';
      const e = endDate ? formatIsoToDisplay(endDate) : 'End';
      return `Custom Range (${s} to ${e})`;
    }
    return 'All Time';
  };

  // Filter bills by the selected period
  const filterBillByPeriod = (b: Bill): boolean => {
    if (!b.date) return false;
    if (period === 'today') return isDateToday(b.date);
    if (period === 'month') return isDateCurrentMonth(b.date);
    if (period === 'year') return isDateCurrentYear(b.date);
    if (period === 'custom') {
      const iso = formatDisplayToIso(b.date);
      if (startDate && iso < startDate) return false;
      if (endDate && iso > endDate) return false;
      return true;
    }
    return true; // 'all'
  };

  // Compile customer statistics for the selected period
  const customerStats = useMemo(() => {
    return customers.map((c, idx) => {
      // Find matching bills for this customer
      const cBills = bills.filter(
        (b) =>
          (b.customer && b.customer.id === c.id) ||
          (b.customer && b.customer.mobile && b.customer.mobile === c.mobile) ||
          (b.customer && b.customer.name.toLowerCase() === c.name.toLowerCase())
      );

      const periodBills = cBills.filter(filterBillByPeriod);
      const periodSpent = periodBills.reduce((sum, b) => sum + (b.total || 0), 0);
      const periodPurchasesCount = periodBills.length;

      // Find last visit date
      const sortedBills = [...cBills].sort((a, b) => {
        const da = formatDisplayToIso(a.date);
        const db = formatDisplayToIso(b.date);
        return db.localeCompare(da);
      });
      const lastVisitDate = sortedBills[0]?.date || '';

      const totalCreditDue = c.totalCreditDue || 0;
      const totalLifetimeSpent = c.totalSpent || 0;

      let status = 'Regular';
      if (totalCreditDue > 0) {
        status = 'Credit Due';
      } else if (periodPurchasesCount > 0) {
        status = 'Active';
      }

      return {
        sNo: idx + 1,
        id: c.id,
        customer: c,
        name: c.name,
        mobile: c.mobile,
        addr: c.addr || '',
        periodPurchasesCount,
        periodSpent,
        totalLifetimeSpent,
        totalCreditDue,
        lastVisitDate,
        status,
      };
    });
  }, [customers, bills, period, startDate, endDate]);

  // Overall Period Aggregates
  const totalPeriodRevenue = useMemo(() => {
    return customerStats.reduce((sum, c) => sum + c.periodSpent, 0);
  }, [customerStats]);

  const totalOutstandingDues = useMemo(() => {
    return customers.reduce((sum, c) => sum + (c.totalCreditDue || 0), 0);
  }, [customers]);

  const activeInPeriodCount = useMemo(() => {
    return customerStats.filter((c) => c.periodPurchasesCount > 0).length;
  }, [customerStats]);

  const customersWithDuesCount = useMemo(() => {
    return customers.filter((c) => (c.totalCreditDue || 0) > 0).length;
  }, [customers]);

  // Filtered List for Table Display
  const displayedCustomers = useMemo(() => {
    return customerStats.filter((item) => {
      const matchesSearchQuery =
        matchesSearch(item.name, searchTerm) ||
        matchesSearch(item.mobile, searchTerm) ||
        matchesSearch(item.addr, searchTerm);

      if (!matchesSearchQuery) return false;

      if (activityFilter === 'active') {
        return item.periodPurchasesCount > 0 || item.periodSpent > 0;
      }
      if (activityFilter === 'dues') {
        return item.totalCreditDue > 0;
      }
      return true;
    });
  }, [customerStats, searchTerm, activityFilter]);

  // Handle Print and PDF Download
  const handlePrintReport = () => {
    const reportRows: CustomerReportRow[] = displayedCustomers.map((d, index) => ({
      sNo: index + 1,
      name: d.name,
      mobile: d.mobile,
      addr: d.addr,
      periodPurchasesCount: d.periodPurchasesCount,
      periodSpent: d.periodSpent,
      totalLifetimeSpent: d.totalLifetimeSpent,
      totalCreditDue: d.totalCreditDue,
      lastVisitDate: d.lastVisitDate,
      status: d.status,
    }));

    generateCustomerReportPDF(
      getPeriodLabel(),
      reportRows,
      totalPeriodRevenue,
      totalOutstandingDues,
      'print'
    );
  };

  const handleDownloadPDF = () => {
    const reportRows: CustomerReportRow[] = displayedCustomers.map((d, index) => ({
      sNo: index + 1,
      name: d.name,
      mobile: d.mobile,
      addr: d.addr,
      periodPurchasesCount: d.periodPurchasesCount,
      periodSpent: d.periodSpent,
      totalLifetimeSpent: d.totalLifetimeSpent,
      totalCreditDue: d.totalCreditDue,
      lastVisitDate: d.lastVisitDate,
      status: d.status,
    }));

    generateCustomerReportPDF(
      getPeriodLabel(),
      reportRows,
      totalPeriodRevenue,
      totalOutstandingDues,
      'download'
    );
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setEditName(c.name);
    setEditMobile(c.mobile);
    setEditAddr(c.addr || '');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editName.trim()) return;
    if (onEditCustomer) {
      onEditCustomer(editingCustomer.id, editName.trim(), editMobile.trim(), editAddr.trim());
    }
    setEditingCustomer(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header Card */}
      <div className="panel-surface p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#0B5ED7]" />
          <h2 className="text-lg sm:text-xl font-black text-[#0A2540]">Customer Directory</h2>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handlePrintReport}
            className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-3 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all whitespace-nowrap"
            title="Print Customer Report"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" /> <span>Print</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all whitespace-nowrap"
            title="Download PDF"
          >
            <Download className="w-3.5 h-3.5 shrink-0" /> <span>PDF</span>
          </button>

          <button
            onClick={onNavigateToCredit}
            className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-2 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all whitespace-nowrap"
            title="View Customer Credit Dues"
          >
            <CreditCard className="w-3.5 h-3.5 shrink-0" /> <span>Dues</span>
          </button>
        </div>
      </div>

      {/* Date Filter & Quick Filter Bar - 2 Clean Rows */}
      <div className="panel-surface p-3.5 sm:p-4 rounded-2xl space-y-3">
        {/* Row 1: Period Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 w-full">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-blue-600" /> Period:
          </span>
          <button
            onClick={() => setPeriod('today')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              period === 'today'
                ? 'bg-[#0B5ED7] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setPeriod('month')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              period === 'month'
                ? 'bg-[#0B5ED7] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setPeriod('year')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              period === 'year'
                ? 'bg-[#0B5ED7] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Year
          </button>
          <button
            onClick={() => setPeriod('custom')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              period === 'custom'
                ? 'bg-[#0B5ED7] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Custom Range
          </button>
          <button
            onClick={() => setPeriod('all')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              period === 'all'
                ? 'bg-[#0B5ED7] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Time
          </button>
        </div>

        {/* Custom Date Pickers if 'custom' selected */}
        {period === 'custom' && (
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bill-input py-1 px-2 text-xs font-bold bg-white"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bill-input py-1 px-2 text-xs font-bold bg-white"
              />
            </div>
            <span className="text-slate-400 font-semibold text-[11px]">
              {formatIsoToDisplay(startDate)} - {formatIsoToDisplay(endDate)}
            </span>
          </div>
        )}

        {/* Row 2: Search Field + Activity Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, mobile, address..."
              className="bill-input !pl-9 w-full text-xs font-semibold py-2"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll shrink-0 text-xs">
            <button
              onClick={() => setActivityFilter('all')}
              className={`px-2.5 py-1.5 rounded-lg font-bold text-xs transition-colors whitespace-nowrap ${
                activityFilter === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Customers ({customers.length})
            </button>
            <button
              onClick={() => setActivityFilter('active')}
              className={`px-2.5 py-1.5 rounded-lg font-bold text-xs transition-colors whitespace-nowrap ${
                activityFilter === 'active' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Active ({activeInPeriodCount})
            </button>
            <button
              onClick={() => setActivityFilter('dues')}
              className={`px-2.5 py-1.5 rounded-lg font-bold text-xs transition-colors whitespace-nowrap ${
                activityFilter === 'dues' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Dues ({customersWithDuesCount})
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="panel-surface p-4 rounded-2xl flex items-center justify-between border-l-4 border-[#0A2540]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Registered</p>
            <p className="text-xl sm:text-2xl font-black text-[#0A2540]">{customers.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="panel-surface p-4 rounded-2xl flex items-center justify-between border-l-4 border-blue-600">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active in Period</p>
            <p className="text-xl sm:text-2xl font-black text-blue-600">{activeInPeriodCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="panel-surface p-4 rounded-2xl flex items-center justify-between border-l-4 border-emerald-600">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Period Sales</p>
            <p className="text-xl sm:text-2xl font-black text-emerald-600">₹{totalPeriodRevenue.toLocaleString('en-IN')}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="panel-surface p-4 rounded-2xl flex items-center justify-between border-l-4 border-amber-500">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Credit Dues</p>
            <p className="text-xl sm:text-2xl font-black text-amber-600">₹{totalOutstandingDues.toLocaleString('en-IN')}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Customer Directory Table */}
      <div className="panel-surface rounded-2xl overflow-hidden space-y-2">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0A2540] flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" /> Customer Profiles & History ({getPeriodLabel()})
            </h3>
          </div>
          <div className="text-xs font-bold text-slate-400">
            Showing {displayedCustomers.length} of {customers.length} records
          </div>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold min-w-[950px]">
            <thead className="bg-slate-50/90 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 w-12 text-center">S.No</th>
                <th className="p-4 min-w-[180px]">Customer Name</th>
                <th className="p-4 min-w-[120px]">Mobile Contact</th>
                <th className="p-4 min-w-[160px]">Billing Address</th>
                <th className="p-4 text-center min-w-[110px]">Period Orders</th>
                <th className="p-4 text-right min-w-[120px]">Period Spent (₹)</th>
                <th className="p-4 text-right min-w-[120px]">Lifetime (₹)</th>
                <th className="p-4 text-right min-w-[120px]">Credit Due (₹)</th>
                <th className="p-4 text-center min-w-[100px]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 italic">
                    No customer profiles matching the selected filter or date range.
                  </td>
                </tr>
              ) : (
                displayedCustomers.map((d, index) => (
                  <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-center font-extrabold text-slate-400">
                      {index + 1}
                    </td>
                    <td className="p-4 font-bold text-[#0A2540] text-sm">
                      <div>{d.name}</div>
                      {d.lastVisitDate && (
                        <div className="text-[10px] text-slate-400 font-medium">
                          Last: <span className="sm:hidden">{formatToDDMMYYYY(d.lastVisitDate, ' ')}</span><span className="hidden sm:inline">{d.lastVisitDate}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-4 font-semibold text-slate-600">{d.mobile || 'N/A'}</td>
                    <td className="p-4 text-slate-500 max-w-xs truncate" title={d.addr || 'N/A'}>
                      {d.addr || 'N/A'}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        d.periodPurchasesCount > 0
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {d.periodPurchasesCount} {d.periodPurchasesCount === 1 ? 'bill' : 'bills'}
                      </span>
                    </td>
                    <td className="p-4 text-right font-black text-emerald-600 text-sm">
                      ₹{d.periodSpent.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-right font-black text-[#0B5ED7] text-sm">
                      ₹{d.totalLifetimeSpent.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-right font-black text-amber-600 text-sm">
                      ₹{d.totalCreditDue.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEditModal(d.customer)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Customer Profile"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteCustomer(d.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Customer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Customer Profile Modal */}
      {editingCustomer && (
        <div
          onClick={() => setEditingCustomer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-[#0A2540]">Edit Customer Profile</h3>
              <button onClick={() => setEditingCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="bill-input font-bold"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Mobile Number
                </label>
                <input
                  type="text"
                  value={editMobile}
                  onChange={(e) => setEditMobile(e.target.value)}
                  className="bill-input font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={editAddr}
                  onChange={(e) => setEditAddr(e.target.value)}
                  className="bill-input font-bold"
                />
              </div>

              <div className="pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white font-bold text-xs uppercase shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
