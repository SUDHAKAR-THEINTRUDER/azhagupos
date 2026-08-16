import React, { useState } from 'react';
import { ActivityLog } from '../types';
import { 
  Activity, Search, Calendar, Filter, ShoppingBag, Edit, PlusCircle, 
  PackagePlus, FileSpreadsheet, CheckCircle2, DollarSign, Trash2, 
  Download, ArrowUpDown, Clock, Tag, RefreshCw
} from 'lucide-react';
import { 
  isDateToday, isDateCurrentMonth, isDateCurrentYear, isDateInRange,
  formatToDDMMYYYY, formatIsoToDisplay 
} from '../utils/dateUtils';

interface ActivityLogViewProps {
  activities: ActivityLog[];
  onClearLogs?: () => void;
}

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({ 
  activities = [],
  onClearLogs
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<'all' | 'today' | 'month' | 'year' | 'custom'>('today');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Filtering activities
  const filteredActivities = activities.filter((act) => {
    // 1. Period Filter
    if (periodFilter === 'today') {
      if (!isDateToday(act.date)) return false;
    } else if (periodFilter === 'month') {
      if (!isDateCurrentMonth(act.date)) return false;
    } else if (periodFilter === 'year') {
      if (!isDateCurrentYear(act.date)) return false;
    } else if (periodFilter === 'custom' && startDate && endDate) {
      if (!isDateInRange(act.date, startDate, endDate)) return false;
    }

    // 2. Type Filter
    if (typeFilter !== 'ALL') {
      if (act.type !== typeFilter) return false;
    }

    // 3. Search Term
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchTitle = (act.title || '').toLowerCase().includes(q);
      const matchDetail = (act.detail || '').toLowerCase().includes(q);
      const matchInv = (act.invId || '').toLowerCase().includes(q);
      const matchExtra = (act.extra || '').toLowerCase().includes(q);
      const matchDate = (act.date || '').toLowerCase().includes(q);
      if (!matchTitle && !matchDetail && !matchInv && !matchExtra && !matchDate) {
        return false;
      }
    }

    return true;
  });

  const getActivityIcon = (act: ActivityLog) => {
    switch (act.type) {
      case 'SALE_COMPLETED':
        return <ShoppingBag className="w-4 h-4 text-emerald-600" />;
      case 'BILL_MODIFIED':
        return <Edit className="w-4 h-4 text-amber-600" />;
      case 'CATEGORY_ADDED':
        return <Tag className="w-4 h-4 text-purple-600" />;
      case 'STOCK_ADDED':
        return <PackagePlus className="w-4 h-4 text-blue-600" />;
      case 'SUPPLIER_BILL_ADDED':
        return <FileSpreadsheet className="w-4 h-4 text-indigo-600" />;
      case 'DUE_PAID':
        return <CheckCircle2 className="w-4 h-4 text-teal-600" />;
      case 'SUPPLIER_PAID':
        return <DollarSign className="w-4 h-4 text-sky-600" />;
      case 'EXPENSE_ADDED':
        return <DollarSign className="w-4 h-4 text-rose-600" />;
      case 'DELETION':
        return <Trash2 className="w-4 h-4 text-red-600" />;
      default:
        return <Activity className="w-4 h-4 text-slate-600" />;
    }
  };

  const getBadgeStyle = (tone?: string) => {
    switch (tone) {
      case 'green':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'blue':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'red':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'purple':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Header Panel */}
      <div className="panel-surface p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border border-slate-200">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#0A2540] flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#0B5ED7]" /> 
            <span className="sm:hidden">System Activity</span>
            <span className="hidden sm:inline">System Activity & Audit Trail</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-blue-50 text-[#0B5ED7] border border-blue-200 rounded-xl text-xs font-black">
            {filteredActivities.length} Activities
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="panel-surface p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by action, invoice ID (INV-...), product, customer, supplier, amount..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#0B5ED7] focus:bg-white"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Date Filter & Category Filter Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1 border-t border-slate-100">
          {/* Period Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Period:
            </span>
            <button
              onClick={() => setPeriodFilter('today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                periodFilter === 'today'
                  ? 'bg-[#0B5ED7] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setPeriodFilter('month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                periodFilter === 'month'
                  ? 'bg-[#0B5ED7] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setPeriodFilter('year')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                periodFilter === 'year'
                  ? 'bg-[#0B5ED7] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              This Year
            </button>
            <button
              onClick={() => setPeriodFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                periodFilter === 'all'
                  ? 'bg-[#0B5ED7] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setPeriodFilter('custom')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                periodFilter === 'custom'
                  ? 'bg-[#0B5ED7] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Custom Range
            </button>
          </div>

          {/* Action Type Dropdown Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Event Type:
            </span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-[#0B5ED7]"
            >
              <option value="ALL">All Events</option>
              <option value="SALE_COMPLETED">Sales Invoices Completed</option>
              <option value="BILL_MODIFIED">Bill Modifications</option>
              <option value="DUE_PAID">Customer Dues Paid</option>
              <option value="STOCK_ADDED">Internal Stock Added</option>
              <option value="SUPPLIER_BILL_ADDED">Supplier Invoices Added</option>
              <option value="SUPPLIER_PAID">Supplier Dues Paid</option>
              <option value="CATEGORY_ADDED">Categories Added</option>
              <option value="EXPENSE_ADDED">Expenses Logged</option>
              <option value="DELETION">Records Deleted</option>
            </select>
          </div>
        </div>

        {/* Custom Date Pickers */}
        {periodFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100 animate-fadeIn">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700"
              />
            </div>
          </div>
        )}
      </div>

      {/* Activity Table */}
      <div className="panel-surface rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-[#0A2540] uppercase tracking-wider">
              Activity & Audit Records
            </span>
            <span className="px-2 py-0.5 bg-blue-100 text-[#0B5ED7] rounded-full text-[10px] font-black">
              {filteredActivities.length} rows
            </span>
          </div>
          <span className="text-[11px] font-bold text-slate-500">
            Sorted newest first
          </span>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/90 text-slate-600 font-black border-b border-slate-200 text-[11px] uppercase tracking-wider">
                <th className="p-3.5 whitespace-nowrap">Date & Time</th>
                <th className="p-3.5 whitespace-nowrap">Event / Action</th>
                <th className="p-3.5 whitespace-nowrap">Ref / Inv ID</th>
                <th className="p-3.5 min-w-[220px]">Description</th>
                <th className="p-3.5 text-right whitespace-nowrap">Amount</th>
                <th className="p-3.5 min-w-[180px]">Extra Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredActivities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400">
                    <Activity className="w-10 h-10 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
                    <p className="font-bold text-sm text-slate-500">No activity logs found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try selecting a broader date range or clearing the search query.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredActivities.map((act) => (
                  <tr 
                    key={act.id} 
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    {/* 1. Date & Time */}
                    <td className="p-3.5 whitespace-nowrap align-top">
                      <div className="font-extrabold text-slate-800 text-xs">
                        {formatIsoToDisplay(act.date)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {act.date.includes('•') ? act.date.split('•')[1]?.trim() : act.date.split(',')[1]?.trim() || ''}
                      </div>
                    </td>

                    {/* 2. Event / Action */}
                    <td className="p-3.5 whitespace-nowrap align-top">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-tight shadow-2xs"
                        style={{
                          backgroundColor: act.tone === 'green' ? '#f0fdf4' : act.tone === 'amber' ? '#fffbeb' : act.tone === 'red' ? '#fff1f2' : act.tone === 'purple' ? '#faf5ff' : '#eff6ff',
                          borderColor: act.tone === 'green' ? '#bbf7d0' : act.tone === 'amber' ? '#fde68a' : act.tone === 'red' ? '#fecdd3' : act.tone === 'purple' ? '#e9d5ff' : '#bfdbfe',
                          color: act.tone === 'green' ? '#15803d' : act.tone === 'amber' ? '#b45309' : act.tone === 'red' ? '#be123c' : act.tone === 'purple' ? '#7e22ce' : '#1d4ed8',
                        }}
                      >
                        {getActivityIcon(act)}
                        <span>{act.title}</span>
                      </div>
                    </td>

                    {/* 3. Ref / Inv ID */}
                    <td className="p-3.5 whitespace-nowrap align-top">
                      {act.invId ? (
                        <span className="px-2 py-0.5 bg-blue-50 text-[#0B5ED7] border border-blue-200 rounded font-mono text-[11px] font-black">
                          {act.invId}
                        </span>
                      ) : (
                        <span className="text-slate-300 font-bold">—</span>
                      )}
                    </td>

                    {/* 4. Description */}
                    <td className="p-3.5 text-xs text-slate-800 font-semibold align-top leading-relaxed">
                      {act.detail}
                    </td>

                    {/* 5. Amount */}
                    <td className="p-3.5 text-right whitespace-nowrap align-top">
                      {act.amount !== undefined && act.amount > 0 ? (
                        <span className="font-black text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                          ₹{act.amount.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-slate-300 font-bold">—</span>
                      )}
                    </td>

                    {/* 6. Extra Details */}
                    <td className="p-3.5 text-xs text-slate-600 font-medium align-top">
                      {act.extra ? (
                        <span className="inline-block bg-slate-100/90 text-slate-700 px-2 py-0.5 rounded border border-slate-200/80 text-[11px] font-medium leading-normal">
                          {act.extra}
                        </span>
                      ) : (
                        <span className="text-slate-300 font-bold">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
