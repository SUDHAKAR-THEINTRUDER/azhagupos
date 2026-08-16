import React, { useState, useRef, useEffect } from 'react';
import { 
  CreditCard, 
  Plus, 
  Search, 
  CheckCircle, 
  AlertTriangle, 
  ArrowUpRight, 
  ArrowDownLeft, 
  User, 
  Trash2,
  X,
  Filter,
  Calendar
} from 'lucide-react';
import { Customer, CreditRecord } from '../types';
import { getTodayIsoDate, formatToDDMMYYYY, formatIsoToDisplay } from '../utils/dateUtils';
import { matchesSearch } from '../utils/searchUtils';

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.119.553 4.11 1.524 5.842L0 24l6.338-1.491C8.006 23.473 9.948 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.832 0-3.565-.487-5.074-1.336l-.364-.204-3.766.887.904-3.666-.229-.371C2.569 15.789 2 13.957 2 12 2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
  </svg>
);

interface CreditLogViewProps {
  customers: Customer[];
  creditLogs: CreditRecord[];
  onCollectPayment: (
    customerName: string,
    customerMobile: string,
    amount: number,
    note: string
  ) => void;
  onAddManualCreditEntry?: (
    name: string,
    mobile: string,
    addr: string,
    amount: number,
    note: string
  ) => void;
  onDeleteCreditLog: (id: number) => void;
}

export const CreditLogView: React.FC<CreditLogViewProps> = ({
  customers,
  creditLogs,
  onCollectPayment,
  onAddManualCreditEntry,
  onDeleteCreditLog,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'DUE_ONLY' | 'PAID'>('DUE_ONLY');

  // Collect Payment Modal State
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [collectDate, setCollectDate] = useState(getTodayIsoDate());
  const [selectedCustMobile, setSelectedCustMobile] = useState('');
  const [payCustName, setPayCustName] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');

  // New Credit Entry Modal State
  const [showNewCreditModal, setShowNewCreditModal] = useState(false);
  const [creditDate, setCreditDate] = useState(getTodayIsoDate());
  const [selectedDropdownCustId, setSelectedDropdownCustId] = useState('');
  const [newCustName, setNewCustName] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');
  const [newCustAddr, setNewCustAddr] = useState('');
  const [newCreditAmount, setNewCreditAmount] = useState('');
  const [newCreditNote, setNewCreditNote] = useState('');

  // Customer suggestions state
  const [showCustSuggestions, setShowCustSuggestions] = useState(false);
  const [custSuggestions, setCustSuggestions] = useState<Customer[]>([]);
  const custSuggestionsRef = useRef<HTMLDivElement>(null);

  // Close suggestions popups when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (custSuggestionsRef.current && !custSuggestionsRef.current.contains(event.target as Node)) {
        setShowCustSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleNameInputChange = (val: string) => {
    setNewCustName(val);
    if (selectedDropdownCustId) {
      setSelectedDropdownCustId(''); // Reset dropdown selection to "New Entry" mode if user edits name manually
    }
    if (val.trim().length >= 1) {
      const matches = customers.filter(
        c => matchesSearch(c.name, val) || matchesSearch(c.mobile, val) || matchesSearch(c.addr, val)
      );
      setCustSuggestions(matches);
      setShowCustSuggestions(matches.length > 0);
    } else {
      setShowCustSuggestions(false);
    }
  };

  const handleSelectCustomerSuggestion = (c: Customer) => {
    setSelectedDropdownCustId(c.id.toString());
    setNewCustName(c.name);
    setNewCustMobile(c.mobile);
    setNewCustAddr(c.addr || '');
    setShowCustSuggestions(false);
  };

  // Calculations
  const totalOutstandingDues = customers.reduce((sum, c) => sum + (c.totalCreditDue || 0), 0);
  const activeCreditCustomers = customers.filter(c => (c.totalCreditDue || 0) > 0).length;
  const totalCollectedHistory = creditLogs
    .filter(l => l.type === 'PAYMENT_COLLECTED')
    .reduce((sum, l) => sum + l.amount, 0);

  // Filter Customers with Dues
  const filteredCustomers = customers.filter(c => {
    const matchesSearchQuery =
      matchesSearch(c.name, searchTerm) ||
      matchesSearch(c.mobile, searchTerm) ||
      matchesSearch(c.addr, searchTerm);

    if (filterStatus === 'DUE_ONLY') {
      return matchesSearchQuery && (c.totalCreditDue || 0) > 0;
    }
    if (filterStatus === 'PAID') {
      return matchesSearchQuery && (c.totalCreditDue || 0) === 0;
    }
    return matchesSearchQuery;
  });

  const openCollectModalForCustomer = (c: Customer) => {
    setSelectedCustMobile(c.mobile);
    setPayCustName(c.name);
    setPayAmount((c.totalCreditDue || 0) > 0 ? c.totalCreditDue.toString() : '');
    setPayNote('Repayment received');
    setShowCollectModal(true);
  };

  const handleOpenNewCreditModal = () => {
    setSelectedDropdownCustId('');
    setNewCustName('');
    setNewCustMobile('');
    setNewCustAddr('');
    setNewCreditAmount('');
    setNewCreditNote('');
    setShowCustSuggestions(false);
    setShowNewCreditModal(true);
  };

  const openAddCreditModalForCustomer = (c: Customer) => {
    setSelectedDropdownCustId(c.id.toString());
    setNewCustName(c.name);
    setNewCustMobile(c.mobile);
    setNewCustAddr(c.addr || '');
    setNewCreditAmount('');
    setNewCreditNote('');
    setShowCustSuggestions(false);
    setShowNewCreditModal(true);
  };

  const sendWhatsAppCreditNotice = (
    custNameStr: string,
    mobileStr: string,
    addedCreditAmt: number,
    newBalanceDue: number,
    noteStr: string
  ) => {
    if (!mobileStr) return;
    const rawMob = mobileStr.replace(/\D/g, '');
    const cleanPhone = rawMob.length === 10 ? `91${rawMob}` : rawMob;

    const message = `*AZHAGU ACCESSORIES & MOBILES*\nManivilundhan North Pudur - 636112\nPhone: +91 97516 45703\n\nDear *${custNameStr}*,\n\nA new credit entry of *₹${addedCreditAmt.toLocaleString('en-IN')}* has been logged for your account.\nNote: ${noteStr || 'Purchase Credit'}\n\n*Total Outstanding Credit Due:* ₹${newBalanceDue.toLocaleString('en-IN')}\n\nThank you!`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  };

  const sendWhatsAppReceipt = (
    custNameStr: string,
    mobileStr: string,
    collectedAmt: number,
    newBalanceDue: number
  ) => {
    const rawMob = mobileStr.replace(/\D/g, '');
    const cleanPhone = rawMob.length === 10 ? `91${rawMob}` : rawMob;

    let balanceMsg = '';
    if (newBalanceDue <= 0) {
      balanceMsg = `*ALL PAYMENTS & BILLS CLEARED!*\n*Pending Balance:* ₹0`;
    } else {
      balanceMsg = `*Pending Balance Due:* ₹${newBalanceDue.toLocaleString('en-IN')}`;
    }

    const message = `*AZHAGU ACCESSORIES & MOBILES*\nManivilundhan North Pudur - 636112\nPhone: +91 97516 45703\n\nDear *${custNameStr}*,\n\nWe have received payment settlement of *₹${collectedAmt.toLocaleString('en-IN')}*.\n\n${balanceMsg}\n\nThank you for shopping with us! Visit again.`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank');
  };

  const handleCollectSubmit = (e?: React.FormEvent, triggerWhatsApp = false) => {
    if (e) e.preventDefault();
    const amountNum = Math.round(parseFloat(payAmount));
    if (!payCustName.trim() || !selectedCustMobile.trim()) {
      return alert('Please select a customer.');
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      return alert('Please enter a valid payment amount.');
    }

    const targetCust = customers.find(x => x.mobile === selectedCustMobile);
    const currentDue = targetCust ? (targetCust.totalCreditDue || 0) : 0;
    const newBal = Math.max(0, currentDue - amountNum);

    // Collect Payment internally in POS
    onCollectPayment(payCustName.trim(), selectedCustMobile.trim(), amountNum, payNote.trim());

    if (triggerWhatsApp) {
      sendWhatsAppReceipt(payCustName.trim(), selectedCustMobile.trim(), amountNum, newBal);
    }

    setShowCollectModal(false);
    setPayCustName('');
    setSelectedCustMobile('');
    setPayAmount('');
    setPayNote('');
  };

  const handleNewCreditSubmit = (e?: React.FormEvent, triggerWhatsApp = false) => {
    if (e) e.preventDefault();
    if (!newCustName.trim()) {
      return alert('Please enter Customer Name.');
    }
    const amt = Math.round(parseFloat(newCreditAmount));
    if (isNaN(amt) || amt <= 0) {
      return alert('Please enter a valid credit amount.');
    }

    const targetCust = customers.find(x => x.mobile === newCustMobile.trim() || x.name.toLowerCase() === newCustName.trim().toLowerCase());
    const existingDue = targetCust ? (targetCust.totalCreditDue || 0) : 0;
    const newTotalDue = existingDue + amt;

    if (onAddManualCreditEntry) {
      onAddManualCreditEntry(
        newCustName.trim(),
        newCustMobile.trim(),
        newCustAddr.trim(),
        amt,
        newCreditNote.trim() || 'Manual Credit Given'
      );
    }

    if (triggerWhatsApp && newCustMobile.trim()) {
      sendWhatsAppCreditNotice(
        newCustName.trim(),
        newCustMobile.trim(),
        amt,
        newTotalDue,
        newCreditNote.trim()
      );
    }

    setShowNewCreditModal(false);
    setNewCustName('');
    setNewCustMobile('');
    setNewCustAddr('');
    setNewCreditAmount('');
    setNewCreditNote('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-amber-500">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Total Outstanding Dues
            </p>
            <h3 className="text-2xl font-black text-amber-600 tracking-tight">
              ₹{totalOutstandingDues.toLocaleString('en-IN')}
            </h3>
          </div>
        </div>

        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-blue-500">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Customers with Pending Dues
            </p>
            <h3 className="text-2xl font-black text-[#0A2540] tracking-tight">
              {activeCreditCustomers} Customers
            </h3>
          </div>
        </div>

        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-emerald-500">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Total Dues Collected
            </p>
            <h3 className="text-2xl font-black text-emerald-600 tracking-tight">
              ₹{totalCollectedHistory.toLocaleString('en-IN')}
            </h3>
          </div>
        </div>
      </div>

      {/* Action Header & Search */}
      <div className="panel-surface p-4 sm:p-6 rounded-2xl">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 w-full">
          {/* 1. Search Bar (1st Row on mobile) */}
          <div className="relative w-full sm:flex-1 sm:w-72 min-w-0 sm:min-w-[180px]">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search customer or mobile..."
              className="bill-input !pl-9 w-full"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* 2. Filter Dropdown (2nd Row on mobile) */}
          <div className="relative w-full sm:w-auto">
            <select
              value={filterStatus}
              onChange={(e: any) => setFilterStatus(e.target.value)}
              className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs py-2.5 px-3 rounded-xl border border-slate-200/80 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all uppercase tracking-wider text-ellipsis"
            >
              <option value="ALL">All Customers</option>
              <option value="DUE_ONLY">With Dues Only</option>
              <option value="PAID">Fully Paid</option>
            </select>
          </div>

          {/* 3. Add Credit and Log Payment Buttons (3rd Row on mobile) */}
          <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:flex sm:items-center sm:gap-3">
            <button
              onClick={handleOpenNewCreditModal}
              className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" /> <span className="truncate">Add Credit</span>
            </button>

            <button
              onClick={() => {
                const dueCustomers = customers.filter(c => (c.totalCreditDue || 0) > 0);
                if (dueCustomers.length === 0) return alert('No customers with pending dues found.');
                openCollectModalForCustomer(dueCustomers[0]);
              }}
              className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4 shrink-0" /> <span className="truncate">Log Payment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Customer Dues Directory Table */}
      <div className="panel-surface rounded-2xl overflow-hidden space-y-2">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0A2540]">
            Customer Credit Accounts Directory
          </h3>
          <span className="text-xs font-bold text-slate-400">
            Showing {filteredCustomers.length} accounts
          </span>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50/80 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Address</th>
                <th className="p-4 text-right">Business Value</th>
                <th className="p-4 text-right">Credit Due</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 italic">
                    No customer credit records found matching filter.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => {
                  const due = c.totalCreditDue || 0;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      {/* Name */}
                      <td className="p-4 font-bold text-[#0A2540]">{c.name}</td>
                      
                      {/* Contact */}
                      <td className="p-4 font-semibold text-slate-600">{c.mobile}</td>
                      
                      {/* Address */}
                      <td className="p-4 text-slate-500 max-w-xs truncate">{c.addr || 'N/A'}</td>
                      
                      {/* Business Value */}
                      <td className="p-4 text-right font-bold text-slate-800">
                        ₹{(c.totalSpent || 0).toLocaleString('en-IN')}
                      </td>
                      
                      {/* Credit Due */}
                      <td className="p-4 text-right font-black text-amber-600 text-sm">
                        ₹{due.toLocaleString('en-IN')}
                      </td>

                      {/* Action */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openAddCreditModalForCustomer(c)}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200 rounded-lg font-extrabold text-[11px] transition-all flex items-center gap-1"
                            title="Add Credit"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Credit</span>
                          </button>
                          <button
                            onClick={() => openCollectModalForCustomer(c)}
                            className="px-2.5 py-1.5 bg-blue-50 hover:bg-[#0B5ED7] text-[#0B5ED7] hover:text-white border border-blue-200 rounded-lg font-extrabold text-[11px] transition-all flex items-center gap-1"
                            title="Collect Payment"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>Log Payment</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Credit Transactions History Log */}
      <div className="panel-surface p-5 sm:p-6 rounded-2xl space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0A2540] border-b border-slate-100 pb-3">
          Recent Credit & Repayment Activity Log
        </h3>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50/80 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Type</th>
                <th className="p-3">Inv / Note</th>
                <th className="p-3 text-right">Amount (₹)</th>
                <th className="p-3 text-right">Remaining Due</th>
                <th className="p-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {creditLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                    No credit log records available.
                  </td>
                </tr>
              ) : (
                creditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 text-slate-500 font-semibold text-[11px] whitespace-nowrap">
                      <span className="sm:hidden">{formatToDDMMYYYY(log.date, ' ')}</span>
                      <span className="hidden sm:inline">{formatIsoToDisplay(log.date)}</span>
                    </td>
                    <td className="p-3 font-bold text-[#0A2540]">
                      {log.customerName}
                      <span className="block text-[10px] font-normal text-slate-400">
                        {log.customerMobile}
                      </span>
                    </td>
                    <td className="p-3">
                      {log.type === 'CREDIT_GIVEN' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                          <ArrowUpRight className="w-3 h-3" /> Credit Given
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <ArrowDownLeft className="w-3 h-3" /> Payment Collected
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600">
                      {log.invId && (
                        <span className="font-extrabold text-[#0B5ED7] mr-1.5 tracking-wide">
                          {log.invId}
                        </span>
                      )}
                      {log.note || 'N/A'}
                    </td>
                    <td className="p-3 text-right font-black text-sm">
                      <span className={log.type === 'CREDIT_GIVEN' ? 'text-red-600' : 'text-emerald-600'}>
                        {log.type === 'CREDIT_GIVEN' ? '+' : '-'} ₹{log.amount.toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold text-slate-700">
                      ₹{log.remainingBalance.toLocaleString('en-IN')}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => onDeleteCreditLog(log.id)}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete log record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collect Payment Modal */}
      {showCollectModal && (
        <div 
          onClick={() => setShowCollectModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto custom-scroll my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-[#0A2540] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#0B5ED7]" /> Collect Customer Dues
              </h3>
              <button
                onClick={() => setShowCollectModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCollectSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Payment Collection Date (Calendar)
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
                  <input
                    type="date"
                    value={collectDate}
                    onChange={(e) => setCollectDate(e.target.value)}
                    required
                    className="bill-input font-bold text-sm !pl-9 pr-2 py-2 text-[#0A2540] w-full"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Customer
                </label>
                <select
                  value={selectedCustMobile}
                  onChange={(e) => {
                    const mob = e.target.value;
                    setSelectedCustMobile(mob);
                    const c = customers.find(x => x.mobile === mob);
                    if (c) {
                      setPayCustName(c.name);
                      setPayAmount((c.totalCreditDue || 0).toString());
                    }
                  }}
                  className="bill-input font-bold"
                >
                  <option value="">Select Customer...</option>
                  {customers.filter(c => (c.totalCreditDue || 0) > 0).map(c => (
                    <option key={c.id} value={c.mobile}>
                      {c.name} ({c.mobile}) — Due: ₹{c.totalCreditDue || 0}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Payment Amount Collected (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="0"
                  required
                  className="bill-input font-bold text-emerald-700 text-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Payment Note / Reference
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="UPI, Cash, GPay, etc."
                  className="bill-input"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCollectModal(false)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={(e) => handleCollectSubmit(e, false)}
                  className="flex-1 w-full py-2.5 bg-[#0B5ED7] hover:bg-blue-700 text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-md shadow-blue-500/20 active:scale-95 transition-all"
                >
                  Save Log
                </button>

                <button
                  type="button"
                  onClick={(e) => handleCollectSubmit(e, true)}
                  className="flex-1 w-full py-2.5 bg-[#25D366] hover:bg-emerald-600 text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Save & Notify</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Credit Entry Modal */}
      {showNewCreditModal && (
        <div 
          onClick={() => setShowNewCreditModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="panel-surface rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto custom-scroll my-auto"
          >
            <button
              onClick={() => setShowNewCreditModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0A2540]">Add New Credit Entry</h3>
                <p className="text-xs text-slate-500">Record a new credit or pending due for a customer</p>
              </div>
            </div>

            <form onSubmit={handleNewCreditSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Credit Entry Date (Calendar)
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
                  <input
                    type="date"
                    value={creditDate}
                    onChange={(e) => setCreditDate(e.target.value)}
                    required
                    className="bill-input font-bold text-sm !pl-9 pr-2 py-2 text-[#0A2540] w-full"
                  />
                </div>
              </div>

              {customers.length > 0 && (
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Select Existing Customer or New Entry
                  </label>
                  <select
                    value={selectedDropdownCustId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedDropdownCustId(val);
                      if (!val) {
                        setNewCustName('');
                        setNewCustMobile('');
                        setNewCustAddr('');
                        return;
                      }
                      const selectedId = parseInt(val);
                      const found = customers.find(c => c.id === selectedId);
                      if (found) {
                        setNewCustName(found.name);
                        setNewCustMobile(found.mobile);
                        setNewCustAddr(found.addr || '');
                      }
                    }}
                    className="bill-input text-xs font-extrabold bg-slate-50 border border-slate-200 text-[#0A2540]"
                  >
                    <option value="">+ Create New Customer / New Entry</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id.toString()}>
                        {c.name} ({c.mobile}) - Current Due: ₹{(c.totalCreditDue || 0).toLocaleString('en-IN')}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="relative" ref={custSuggestionsRef}>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1 flex justify-between items-center">
                  <span>Customer Name *</span>
                  {showCustSuggestions && custSuggestions.length > 0 && (
                    <span className="text-[10px] text-blue-600 font-semibold lowercase">
                      {custSuggestions.length} existing match{custSuggestions.length > 1 ? 'es' : ''}
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => handleNameInputChange(e.target.value)}
                  onFocus={() => {
                    if (newCustName.trim().length >= 1) {
                      const matches = customers.filter(
                        c => c.name.toLowerCase().includes(newCustName.toLowerCase()) || c.mobile.includes(newCustName)
                      );
                      setCustSuggestions(matches);
                      setShowCustSuggestions(matches.length > 0);
                    }
                  }}
                  placeholder="Customer Name"
                  required
                  className="bill-input font-bold"
                />

                {/* Live Suggestions Dropdown */}
                {showCustSuggestions && custSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-blue-200 rounded-xl shadow-2xl max-h-52 overflow-y-auto divide-y divide-slate-100">
                    <div className="px-3 py-1.5 bg-blue-50 text-[10px] font-extrabold text-[#0B5ED7] uppercase tracking-wider flex justify-between items-center">
                      <span>Existing Customers</span>
                      <span>Click to auto-fill</span>
                    </div>
                    {custSuggestions.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCustomerSuggestion(c)}
                        className="w-full text-left p-2.5 hover:bg-blue-50 flex justify-between items-center transition-colors group"
                      >
                        <div>
                          <p className="font-bold text-xs text-[#0A2540] group-hover:text-[#0B5ED7]">{c.name}</p>
                          <p className="text-[10px] text-slate-500">{c.mobile || 'No Phone'} {c.addr ? `• ${c.addr}` : ''}</p>
                        </div>
                        {(c.totalCreditDue || 0) > 0 ? (
                          <span className="text-[9px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 shrink-0">
                            Due: ₹{(c.totalCreditDue || 0).toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                            Regular
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Contact Number / Mobile
                </label>
                <input
                  type="tel"
                  value={newCustMobile}
                  onChange={(e) => setNewCustMobile(e.target.value)}
                  placeholder="Mobile Number"
                  className="bill-input"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={newCustAddr}
                  onChange={(e) => setNewCustAddr(e.target.value)}
                  placeholder="Address / Location"
                  className="bill-input"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Credit Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={newCreditAmount}
                  onChange={(e) => setNewCreditAmount(e.target.value)}
                  placeholder="0"
                  required
                  className="bill-input font-bold text-amber-600 text-lg"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Pending Reason / Note
                </label>
                <input
                  type="text"
                  value={newCreditNote}
                  onChange={(e) => setNewCreditNote(e.target.value)}
                  placeholder="Reason / Note"
                  className="bill-input"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCreditModal(false)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={(e) => handleNewCreditSubmit(e, false)}
                  className="flex-1 w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                >
                  Save Log
                </button>

                <button
                  type="button"
                  onClick={(e) => handleNewCreditSubmit(e, true)}
                  className="flex-1 w-full py-2.5 bg-[#25D366] hover:bg-emerald-600 text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Save & Notify</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
