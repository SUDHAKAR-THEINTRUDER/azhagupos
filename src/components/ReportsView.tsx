import React, { useState } from 'react';
import { Bill, Expense, Supplier, CreditRecord, Customer } from '../types';
import { FileText, Download, Printer, Calendar, TrendingUp, Wallet, ShoppingCart, CreditCard, DollarSign, CheckCircle2 } from 'lucide-react';
import { generateFinancialReportPDF } from '../utils/pdfGenerator';
import { formatDisplayToIso, isDateToday, isDateCurrentMonth, getTodayIsoDate, formatToDDMMYYYY, formatIsoToDisplay } from '../utils/dateUtils';

interface ReportsViewProps {
  bills: Bill[];
  expenses: Expense[];
  suppliers?: Supplier[];
  creditLogs?: CreditRecord[];
  customers?: Customer[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ 
  bills, 
  expenses, 
  suppliers = [],
  creditLogs = [],
  customers = []
}) => {
  const [period, setPeriod] = useState<'today' | 'this_month' | 'last_month' | 'all' | 'custom'>('this_month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeTab, setActiveTab] = useState<'sales' | 'dues' | 'expenses'>('sales');

  const now = new Date();
  const todayStr = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const currentMonthYear = now.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });

  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthYear = lastMonthDate.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
  const lastMonthIsoPrefix = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

  // Filter items by period
  const filterByPeriod = <T extends { date: string }>(items: T[]): T[] => {
    if (period === 'today') {
      return items.filter((i) => isDateToday(i.date));
    }
    if (period === 'this_month') {
      return items.filter((i) => isDateCurrentMonth(i.date));
    }
    if (period === 'last_month') {
      return items.filter((i) => {
        const iso = formatDisplayToIso(i.date);
        return iso.startsWith(lastMonthIsoPrefix);
      });
    }
    if (period === 'custom') {
      if (!startDate && !endDate) return items;
      return items.filter((i) => {
        const itemIso = formatDisplayToIso(i.date);
        if (startDate && itemIso < startDate) return false;
        if (endDate && itemIso > endDate) return false;
        return true;
      });
    }
    return items;
  };

  const filteredBills = filterByPeriod(bills);
  const filteredExpenses = filterByPeriod(expenses);
  const filteredCreditLogs = filterByPeriod(creditLogs);
  const filteredDuesCollected = filteredCreditLogs.filter((l) => l.type === 'PAYMENT_COLLECTED');

  // Financial Metric Totals
  const totalSales = filteredBills.reduce((sum, b) => sum + (b.total || 0), 0);
  const totalDuesCleared = filteredDuesCollected.reduce((sum, l) => sum + (l.amount || 0), 0);
  const totalCreditPending = filteredBills.reduce((sum, b) => sum + (b.balance || 0), 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const netProfit = totalSales - totalExpenses;

  const getPeriodLabel = () => {
    if (period === 'today') return `Today (${todayStr})`;
    if (period === 'this_month') return `This Month (${currentMonthYear})`;
    if (period === 'last_month') return `Last Month (${lastMonthYear})`;
    if (period === 'custom') return `Custom Period (${startDate || 'Start'} to ${endDate || 'End'})`;
    return 'All Time';
  };

  const handleDownloadPDF = () => {
    generateFinancialReportPDF(getPeriodLabel(), filteredBills, filteredExpenses, filteredDuesCollected, 'download');
  };

  const handlePrint = () => {
    generateFinancialReportPDF(getPeriodLabel(), filteredBills, filteredExpenses, filteredDuesCollected, 'print');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner & Control Bar */}
      <div className="panel-surface p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border border-slate-200">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#0A2540] flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#0B5ED7]" /> Reports & Financial Analytics
          </h2>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            onClick={handleDownloadPDF}
            className="flex-1 sm:flex-none bg-[#0B5ED7] hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" /> <span>Download</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 sm:flex-none bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" /> <span>Print</span>
          </button>
        </div>
      </div>

      {/* Date Filter Panel */}
      <div className="panel-surface p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
          <Calendar className="w-4 h-4 text-[#0B5ED7]" /> Select Time Period
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPeriod('today')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
              period === 'today'
                ? 'bg-[#0E0E95] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setPeriod('this_month')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
              period === 'this_month'
                ? 'bg-[#0E0E95] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            This Month
          </button>
          <button
            onClick={() => setPeriod('last_month')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
              period === 'last_month'
                ? 'bg-[#0E0E95] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Last Month
          </button>
          <button
            onClick={() => setPeriod('all')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
              period === 'all'
                ? 'bg-[#0E0E95] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Time
          </button>
          <button
            onClick={() => setPeriod('custom')}
            className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all ${
              period === 'custom'
                ? 'bg-[#0E0E95] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Custom Date Range
          </button>
        </div>

        {period === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bill-input text-xs font-semibold"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bill-input text-xs font-semibold"
              />
            </div>
          </div>
        )}
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Sales */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex justify-between items-start mb-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0B5ED7] flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Sales</p>
          <h3 className="text-lg sm:text-xl font-black text-[#0A2540] mt-0.5">
            ₹{totalSales.toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">{filteredBills.length} Invoices</p>
        </div>

        {/* Dues Cleared */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex justify-between items-start mb-2">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Dues Cleared</p>
          <h3 className="text-lg sm:text-xl font-black text-teal-600 mt-0.5">
            ₹{totalDuesCleared.toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">{filteredDuesCollected.length} Clearances</p>
        </div>

        {/* Credit Dues Pending */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex justify-between items-start mb-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Credit Dues</p>
          <h3 className="text-lg sm:text-xl font-black text-amber-600 mt-0.5">
            ₹{totalCreditPending.toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Period Invoices Due</p>
        </div>

        {/* Expenses */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex justify-between items-start mb-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Expenses</p>
          <h3 className="text-lg sm:text-xl font-black text-rose-600 mt-0.5">
            ₹{totalExpenses.toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">{filteredExpenses.length} Expense Logs</p>
        </div>

        {/* Net Profit */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex justify-between items-start mb-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Net Store Profit</p>
          <h3 className={`text-lg sm:text-xl font-black mt-0.5 ${netProfit >= 0 ? 'text-indigo-900' : 'text-red-600'}`}>
            ₹{netProfit.toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">Sales - Operational Costs</p>
        </div>
      </div>

      {/* Tabs & Table */}
      <div className="panel-surface rounded-2xl overflow-hidden border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 border-b border-slate-200 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('sales')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'sales'
                  ? 'bg-white text-[#0B5ED7] shadow-sm border border-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sales Bills ({filteredBills.length})
            </button>
            <button
              onClick={() => setActiveTab('dues')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'dues'
                  ? 'bg-white text-teal-700 shadow-sm border border-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Due Clearances ({filteredDuesCollected.length})
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'expenses'
                  ? 'bg-white text-rose-600 shadow-sm border border-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Operational Expenses ({filteredExpenses.length})
            </button>
          </div>

          <span className="text-xs font-bold text-slate-500">
            Showing report for: <strong className="text-[#0A2540]">{getPeriodLabel()}</strong>
          </span>
        </div>

        <div className="overflow-x-auto custom-scroll">
          {activeTab === 'sales' && (
            <table className="w-full text-left text-xs font-semibold">
              <thead className="bg-slate-100 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5 text-center whitespace-nowrap">S.No</th>
                  <th className="p-3.5 text-center whitespace-nowrap">Date</th>
                  <th className="p-3.5 whitespace-nowrap">Invoice #</th>
                  <th className="p-3.5 whitespace-nowrap">Customer</th>
                  <th className="p-3.5 text-center whitespace-nowrap">Mode</th>
                  <th className="p-3.5 text-right whitespace-nowrap">Total (₹)</th>
                  <th className="p-3.5 text-right whitespace-nowrap">Paid (₹)</th>
                  <th className="p-3.5 text-right whitespace-nowrap">Due (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBills.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 italic">
                      No sales records found for this period.
                    </td>
                  </tr>
                ) : (
                  filteredBills.map((b, idx) => {
                    const paidAmt = b.paidAmount !== undefined ? b.paidAmount : ((b.total || 0) - (b.balance || 0));
                    return (
                      <tr key={b.id || idx} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3.5 text-center text-slate-400 text-[11px] font-bold">{idx + 1}</td>
                        <td className="p-3.5 text-center text-slate-500 font-semibold text-[11px] whitespace-nowrap">
                          <span className="sm:hidden">{formatToDDMMYYYY(b.date, ' ')}</span>
                          <span className="hidden sm:inline">{formatIsoToDisplay(b.date)}</span>
                        </td>
                        <td className="p-3.5 font-black text-[#0B5ED7]">{b.invId}</td>
                        <td className="p-3.5 font-bold text-[#0A2540]">
                          {b.customer?.name || 'Cash Customer'}
                          {b.customer?.mob && <span className="block text-[10px] text-slate-400 font-semibold">{b.customer.mob}</span>}
                        </td>
                        <td className="p-3.5 text-center whitespace-nowrap">
                          <span className="inline-block px-2.5 py-0.5 bg-blue-50 text-blue-800 rounded-full text-[10px] font-bold border border-blue-100 whitespace-nowrap">
                            {b.paymentMethod || (b as any).paymentMode || 'Cash'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right font-black text-[#0A2540]">
                          ₹{(b.total || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="p-3.5 text-right font-bold text-emerald-600">
                          ₹{paidAmt.toLocaleString('en-IN')}
                        </td>
                        <td className="p-3.5 text-right font-bold text-amber-600">
                          ₹{(b.balance || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'dues' && (
            <table className="w-full text-left text-xs font-semibold">
              <thead className="bg-slate-100 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5 text-center whitespace-nowrap">S.No</th>
                  <th className="p-3.5 text-center whitespace-nowrap">Date</th>
                  <th className="p-3.5 whitespace-nowrap">Customer</th>
                  <th className="p-3.5 text-center whitespace-nowrap">Mobile</th>
                  <th className="p-3.5 whitespace-nowrap">Payment Note / Receipt</th>
                  <th className="p-3.5 text-right whitespace-nowrap">Amount Cleared (₹)</th>
                  <th className="p-3.5 text-right whitespace-nowrap">Remaining Due (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDuesCollected.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 italic">
                      No due clearances or credit settlements recorded in this period.
                    </td>
                  </tr>
                ) : (
                  filteredDuesCollected.map((l, idx) => (
                    <tr key={l.id || idx} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 text-center text-slate-400 text-[11px] font-bold">{idx + 1}</td>
                      <td className="p-3.5 text-center text-slate-500 font-semibold text-[11px] whitespace-nowrap">
                        <span className="sm:hidden">{formatToDDMMYYYY(l.date, ' ')}</span>
                        <span className="hidden sm:inline">{formatIsoToDisplay(l.date)}</span>
                      </td>
                      <td className="p-3.5 font-bold text-[#0A2540]">{l.customerName || 'Customer'}</td>
                      <td className="p-3.5 text-center font-semibold text-slate-600">{l.customerMobile || 'N/A'}</td>
                      <td className="p-3.5 font-medium text-slate-600">{l.note || 'Dues payment received'}</td>
                      <td className="p-3.5 text-right font-black text-emerald-600">
                        ₹{(l.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3.5 text-right font-bold text-amber-600">
                        ₹{(l.remainingBalance !== undefined ? l.remainingBalance : 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'expenses' && (
            <table className="w-full text-left text-xs font-semibold">
              <thead className="bg-slate-100 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5 text-center whitespace-nowrap">S.No</th>
                  <th className="p-3.5 text-center whitespace-nowrap">Date</th>
                  <th className="p-3.5 whitespace-nowrap">Description</th>
                  <th className="p-3.5 text-center whitespace-nowrap">Mode</th>
                  <th className="p-3.5 text-right whitespace-nowrap">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 italic">
                      No operational expense records found for this period.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((e, idx) => (
                    <tr key={e.id || idx} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 text-center text-slate-400 text-[11px] font-bold">{idx + 1}</td>
                      <td className="p-3.5 text-center text-slate-500 font-semibold text-[11px] whitespace-nowrap">
                        <span className="sm:hidden">{formatToDDMMYYYY(e.date, ' ')}</span>
                        <span className="hidden sm:inline">{formatIsoToDisplay(e.date)}</span>
                      </td>
                      <td className="p-3.5 font-bold text-[#0A2540]">{e.desc}</td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[10px] font-bold border border-slate-200 whitespace-nowrap">
                          {e.paymentMode || 'Cash'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-black text-rose-600">
                        ₹{(e.amount || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
