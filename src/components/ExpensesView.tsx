import React, { useState } from 'react';
import { Wallet, Plus, Trash2, Edit, X, Search, Calendar } from 'lucide-react';
import { Expense } from '../types';
import { getTodayIsoDate, formatIsoToDisplay, formatDisplayToIso, formatToDDMMYYYY } from '../utils/dateUtils';
import { matchesSearch } from '../utils/searchUtils';

interface ExpensesViewProps {
  expenses: Expense[];
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense: (id: number) => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [expenseDateIso, setExpenseDateIso] = useState(getTodayIsoDate());

  const openAddModal = () => {
    setEditingExpense(null);
    setDesc('');
    setAmount('');
    setPaymentMode('Cash');
    setExpenseDateIso(getTodayIsoDate());
    setShowModal(true);
  };

  const openEditModal = (e: Expense) => {
    setEditingExpense(e);
    setDesc(e.desc);
    setAmount(e.amount.toString());
    setPaymentMode(e.paymentMode || 'Cash');
    setExpenseDateIso(formatDisplayToIso(e.date));
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amtNum = Math.round(parseFloat(amount)) || 0;
    if (!desc.trim()) return;

    const displayDate = formatIsoToDisplay(expenseDateIso);

    if (editingExpense && onEditExpense) {
      onEditExpense({
        ...editingExpense,
        desc: desc.trim(),
        amount: amtNum,
        paymentMode,
        date: displayDate,
      });
    } else {
      onAddExpense({
        date: displayDate,
        desc: desc.trim(),
        amount: amtNum,
        paymentMode,
      });
    }

    setShowModal(false);
  };

  const filteredExpenses = expenses.filter((e) => {
    return (
      matchesSearch(e.desc, searchTerm) ||
      matchesSearch(e.paymentMode, searchTerm) ||
      matchesSearch(e.date, searchTerm)
    );
  });

  const totalExpenseSum = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="panel-surface p-4 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#0A2540]">Expenses</h2>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60 min-w-0">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search expenses..."
              className="bill-input !pl-9 w-full text-xs font-bold"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Total</span>
            <span className="text-sm font-black text-rose-600">₹{totalExpenseSum.toLocaleString('en-IN')}</span>
          </div>

          <button
            onClick={openAddModal}
            className="shrink-0 bg-[#0B5ED7] hover:bg-blue-700 text-white px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" /> <span className="truncate">Add Expense</span>
          </button>
        </div>
      </div>

      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50/80 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 text-center">Date</th>
                <th className="p-4">Description</th>
                <th className="p-4 text-center">Payment Mode</th>
                <th className="p-4 text-right">Amount (₹)</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 italic">
                    No expense records found.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-center text-slate-500 font-semibold text-[11px] whitespace-nowrap">
                      <span className="sm:hidden">{formatToDDMMYYYY(e.date, ' ')}</span>
                      <span className="hidden sm:inline">{formatIsoToDisplay(e.date)}</span>
                    </td>
                    <td className="p-4 font-bold text-[#0A2540]">{e.desc}</td>
                    <td className="p-4 text-center">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-[10px] font-bold border border-slate-200">
                        {e.paymentMode || 'Cash'}
                      </span>
                    </td>
                    <td className="p-4 text-right font-black text-rose-600 text-sm">
                      ₹{e.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(e)}
                          className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteExpense(e.id)}
                          className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                          title="Delete"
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

      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scroll my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-[#0A2540] flex items-center gap-2">
                <Wallet className="w-5 h-5 text-rose-600" />
                {editingExpense ? 'Edit Expense Record' : 'Log Store Expense'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Expense Date (Calendar)
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
                  <input
                    type="date"
                    value={expenseDateIso}
                    onChange={(e) => setExpenseDateIso(e.target.value)}
                    required
                    className="bill-input font-bold text-sm !pl-9 pr-2 py-2 text-[#0A2540] w-full"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Expense Description
                </label>
                <input
                  type="text"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Shop Electricity Bill, Tea & Refreshments"
                  required
                  className="bill-input font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  required
                  className="bill-input font-bold text-rose-600"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="bill-input font-bold"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Net Banking">Net Banking</option>
                </select>
              </div>

              <div className="pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white font-bold text-xs uppercase shadow-md cursor-pointer"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
