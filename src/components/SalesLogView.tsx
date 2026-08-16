import React, { useState } from 'react';
import { Download, Printer, Trash2, Search, Edit, X, Plus, Save } from 'lucide-react';
import { Bill, CartItem } from '../types';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { matchesSearch } from '../utils/searchUtils';
import { formatToDDMMYYYY, formatIsoToDisplay, formatDisplayToIso } from '../utils/dateUtils';

interface SalesLogViewProps {
  bills: Bill[];
  onDeleteBill: (id: number) => void;
  onEditBill?: (updatedBill: Bill) => void;
}

export const SalesLogView: React.FC<SalesLogViewProps> = ({
  bills,
  onDeleteBill,
  onEditBill,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingBill, setEditingBill] = useState<Bill | null>(null);

  // Edit Bill Form State
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editCustomerMob, setEditCustomerMob] = useState('');
  const [editCustomerAddr, setEditCustomerAddr] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState<'Cash' | 'UPI' | 'Card' | 'Credit / Dues'>('Cash');
  const [editItems, setEditItems] = useState<CartItem[]>([]);
  const [editDiscount, setEditDiscount] = useState<number>(0);
  const [editPaidAmount, setEditPaidAmount] = useState<number>(0);

  const filteredBills = bills.filter((b) => {
    return (
      matchesSearch(b.invId, searchTerm) ||
      matchesSearch(b.customer.name, searchTerm) ||
      matchesSearch(b.customer.mob, searchTerm) ||
      matchesSearch(b.date, searchTerm)
    );
  });

  const handleOpenEdit = (bill: Bill) => {
    setEditingBill(bill);
    setEditCustomerName(bill.customer.name || '');
    setEditCustomerMob(bill.customer.mob || '');
    setEditCustomerAddr(bill.customer.addr || '');
    setEditDate(formatDisplayToIso(bill.date));
    setEditPaymentMethod(bill.paymentMethod || 'Cash');
    setEditItems(JSON.parse(JSON.stringify(bill.items || [])));
    setEditDiscount(bill.discount || 0);
    setEditPaidAmount(bill.paidAmount !== undefined ? bill.paidAmount : Math.max(0, bill.total - (bill.balance || 0)));
  };

  const handleUpdateItem = (index: number, field: keyof CartItem, value: any) => {
    setEditItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };
      const qty = Number(item.qty) || 0;
      const rate = Number(item.rate) || 0;
      const disc = Number(item.disc) || 0;
      item.net = Math.max(0, qty * rate - disc);
      updated[index] = item;
      return updated;
    });
  };

  const handleRemoveItem = (index: number) => {
    setEditItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddItem = () => {
    const newItem: CartItem = {
      id: Date.now(),
      desc: 'New Item',
      qty: 1,
      mrp: 0,
      rate: 0,
      disc: 0,
      net: 0,
    };
    setEditItems((prev) => [...prev, newItem]);
  };

  const calculatedSubtotal = editItems.reduce((sum, item) => sum + (Number(item.net) || 0), 0);
  const calculatedGrandTotal = Math.max(0, calculatedSubtotal - (Number(editDiscount) || 0));
  const calculatedBalance = Math.max(0, calculatedGrandTotal - (Number(editPaidAmount) || 0));

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBill) return;

    const displayDate = formatIsoToDisplay(editDate);

    const updated: Bill = {
      ...editingBill,
      customer: {
        name: editCustomerName.trim() || 'Walk-in Customer',
        mob: editCustomerMob.trim() || 'N/A',
        addr: editCustomerAddr.trim() || '',
      },
      date: displayDate,
      paymentMethod: editPaymentMethod,
      items: editItems,
      subtotal: calculatedSubtotal,
      discount: Number(editDiscount) || 0,
      total: calculatedGrandTotal,
      paidAmount: Number(editPaidAmount) || 0,
      balance: calculatedBalance,
    };

    if (onEditBill) {
      onEditBill(updated);
    }
    setEditingBill(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="panel-surface p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#0A2540]">Sales Log</h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search invoice #, customer..."
              className="bill-input !pl-9 w-full"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50/80 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 text-center whitespace-nowrap">Inv</th>
                <th className="p-4 whitespace-nowrap">Customer</th>
                <th className="p-4 text-center whitespace-nowrap">Date</th>
                <th className="p-4 text-center whitespace-nowrap">Mode</th>
                <th className="p-4 text-right whitespace-nowrap">Bill</th>
                <th className="p-4 text-right whitespace-nowrap">Paid</th>
                <th className="p-4 text-right whitespace-nowrap">Due</th>
                <th className="p-4 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBills.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 italic">
                    No sales invoices found matching search.
                  </td>
                </tr>
              ) : (
                filteredBills.map((b) => {
                  const paidAmt = b.paidAmount !== undefined ? b.paidAmount : Math.max(0, b.total - (b.balance || 0));
                  const dueAmt = b.balance || 0;

                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 text-center font-extrabold text-[#0B5ED7] text-sm tracking-wide whitespace-nowrap">
                        {b.invId}
                      </td>
                      <td className="p-4 font-bold text-[#0A2540]">
                        <span className="whitespace-nowrap block">{b.customer.name}</span>
                        {b.customer.mob && b.customer.mob !== 'N/A' && (
                          <span className="block text-[10px] font-normal text-slate-400 whitespace-nowrap">
                            {b.customer.mob}
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-center font-semibold text-slate-500 text-[11px] whitespace-nowrap">
                        <span className="sm:hidden">{formatToDDMMYYYY(b.date, ' ')}</span>
                        <span className="hidden sm:inline">{formatIsoToDisplay(b.date)}</span>
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 uppercase">
                          {b.paymentMethod || 'Cash'}
                        </span>
                      </td>
                      <td className="p-4 text-right font-black text-[#0A2540] text-sm whitespace-nowrap">
                        ₹{b.total.toLocaleString('en-IN')}
                      </td>
                      <td className="p-4 text-right font-bold text-emerald-600 text-sm whitespace-nowrap">
                        ₹{paidAmt.toLocaleString('en-IN')}
                      </td>
                      <td className="p-4 text-right font-bold text-amber-600 text-sm whitespace-nowrap">
                        ₹{dueAmt.toLocaleString('en-IN')}
                      </td>
                      <td className="p-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="p-2 bg-blue-50 text-[#0B5ED7] rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-2xs"
                            title="Edit Bill"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={async () => await generateInvoicePDF(b, 'print', 'a4')}
                            className="px-2 py-1.5 bg-blue-50 text-[#0B5ED7] rounded-lg hover:bg-[#0B5ED7] hover:text-white transition-all shadow-2xs text-xs font-extrabold flex items-center gap-1"
                            title="Print A4 Invoice"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>A4</span>
                          </button>

                          <button
                            onClick={async () => await generateInvoicePDF(b, 'print', 'a5')}
                            className="px-2 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-600 hover:text-white transition-all shadow-2xs text-xs font-extrabold flex items-center gap-1"
                            title="Print A5 Landscape Invoice"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>A5</span>
                          </button>

                          <button
                            onClick={async () => await generateInvoicePDF(b, 'download', 'a4')}
                            className="p-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-all shadow-2xs"
                            title="Download A4 PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onDeleteBill(b.id)}
                            className="p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all shadow-2xs"
                            title="Delete Bill"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* Edit Bill Modal */}
      {editingBill && (
        <div
          onClick={() => setEditingBill(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-2xl rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 my-8 max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-[#0A2540] flex items-center gap-2">
                  <Edit className="w-4 h-4 text-[#0B5ED7]" /> Edit Invoice ({editingBill.invId})
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                  Update customer details, items, payment mode, and settlement
                </p>
              </div>
              <button
                onClick={() => setEditingBill(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 overflow-y-auto pr-1 flex-1 custom-scroll">
              {/* Customer & Date Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Customer Name</label>
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    className="bill-input text-xs font-bold"
                    placeholder="Customer Name"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={editCustomerMob}
                    onChange={(e) => setEditCustomerMob(e.target.value)}
                    className="bill-input text-xs font-bold"
                    placeholder="Mobile (e.g. 9876543210)"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Date</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="bill-input text-xs font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Payment Mode</label>
                  <select
                    value={editPaymentMethod}
                    onChange={(e) => setEditPaymentMethod(e.target.value as any)}
                    className="bill-input text-xs font-bold bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Credit / Dues">Credit / Dues</option>
                  </select>
                </div>
              </div>

              {/* Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 p-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Bill Items</span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg font-extrabold text-[10px] uppercase tracking-wider hover:bg-blue-600 hover:text-white transition-all flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100/70 text-[9px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-2">Item Description</th>
                        <th className="p-2 w-16 text-center">Qty</th>
                        <th className="p-2 w-24 text-right">Rate (₹)</th>
                        <th className="p-2 w-20 text-right">Disc (₹)</th>
                        <th className="p-2 w-24 text-right">Net (₹)</th>
                        <th className="p-2 w-10 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {editItems.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2">
                            <input
                              type="text"
                              value={item.desc}
                              onChange={(e) => handleUpdateItem(idx, 'desc', e.target.value)}
                              className="bill-input !py-1 text-xs font-semibold w-full"
                              placeholder="Item description"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={(e) => handleUpdateItem(idx, 'qty', parseInt(e.target.value, 10) || 0)}
                              className="bill-input !py-1 text-xs font-bold text-center w-full"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={item.rate}
                              onChange={(e) => handleUpdateItem(idx, 'rate', parseFloat(e.target.value) || 0)}
                              className="bill-input !py-1 text-xs font-bold text-right w-full"
                              required
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={item.disc}
                              onChange={(e) => handleUpdateItem(idx, 'disc', parseFloat(e.target.value) || 0)}
                              className="bill-input !py-1 text-xs font-bold text-right w-full"
                            />
                          </td>
                          <td className="p-2 text-right font-black text-[#0A2540] whitespace-nowrap">
                            ₹{item.net.toLocaleString('en-IN')}
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="text-slate-400 hover:text-red-500 p-1"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals & Calculations */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-bold text-[#0A2540]">₹{calculatedSubtotal.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">Bill Discount (₹):</span>
                  <input
                    type="number"
                    min="0"
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(parseFloat(e.target.value) || 0)}
                    className="bill-input !py-1 text-xs font-bold text-right w-28"
                  />
                </div>

                <div className="flex items-center justify-between text-sm font-extrabold text-[#0A2540] pt-1.5 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="text-base font-black text-[#0B5ED7]">₹{calculatedGrandTotal.toLocaleString('en-IN')}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                  <div>
                    <label className="text-[10px] font-bold text-emerald-800 uppercase block mb-1">Paid Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={editPaidAmount}
                      onChange={(e) => setEditPaidAmount(parseFloat(e.target.value) || 0)}
                      className="bill-input text-xs font-bold text-emerald-700 bg-emerald-50/50 border-emerald-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-amber-800 uppercase block mb-1">Remaining Due (₹)</label>
                    <div className="bill-input text-xs font-bold text-amber-700 bg-amber-50/50 border-amber-200 flex items-center">
                      ₹{calculatedBalance.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingBill(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white font-bold text-xs uppercase shadow-md flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
