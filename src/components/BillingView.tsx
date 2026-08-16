import React, { useState, useEffect, useRef } from 'react';
import { 
  UserPlus, 
  PlusCircle, 
  Plus, 
  Trash2, 
  Printer, 
  Download, 
  RotateCcw, 
  Phone,
  MapPin,
  CreditCard,
  AlertCircle,
  X,
  Search,
  Calendar
} from 'lucide-react';
import { Product, CartItem, Customer, Bill } from '../types';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { getTodayIsoDate, formatIsoToDisplay } from '../utils/dateUtils';
import { matchesSearch } from '../utils/searchUtils';

interface BillingViewProps {
  products: Product[];
  customers: Customer[];
  bills: Bill[];
  nextInvNum: number;
  onCompleteSale: (bill: Bill) => void;
  onAddActivity: (title: string, detail: string, icon: string, tone: 'blue' | 'green' | 'red' | 'amber') => void;
}

export const BillingView: React.FC<BillingViewProps> = ({
  products,
  customers,
  bills,
  nextInvNum,
  onCompleteSale,
  onAddActivity,
}) => {
  // Customer Form State
  const [custName, setCustName] = useState('');
  const [custMobile, setCustMobile] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [billDate, setBillDate] = useState<string>(getTodayIsoDate());
  const [custSuggestions, setCustSuggestions] = useState<Customer[]>([]);
  const [showCustSuggestions, setShowCustSuggestions] = useState(false);

  // Current Product Entry Row State
  const [selectedProductId, setSelectedProductId] = useState<number | undefined>(undefined);
  const [lineDesc, setLineDesc] = useState('');
  const [lineQty, setLineQty] = useState<number | string>(1);
  const [lineMrp, setLineMrp] = useState<string>('');
  const [lineRate, setLineRate] = useState<string>('');
  const [lineDisc, setLineDisc] = useState<number>(0);
  const [productSuggestions, setProductSuggestions] = useState<Product[]>([]);
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Card' | 'Credit / Dues'>('Cash');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [paperSize, setPaperSize] = useState<'a4' | 'a5'>('a4');

  // Suggestions Ref
  const productInputRef = useRef<HTMLInputElement>(null);
  const custRef = useRef<HTMLDivElement>(null);
  const prodRef = useRef<HTMLDivElement>(null);

  // Close suggestions popups when clicking anywhere outside on the screen
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (custRef.current && !custRef.current.contains(target)) {
        setShowCustSuggestions(false);
      }
      if (prodRef.current && !prodRef.current.contains(target)) {
        setShowProductSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Calculations
  const subtotal = Math.round(cart.reduce((sum, item) => sum + item.qty * item.rate, 0));
  const totalDiscount = Math.round(cart.reduce((sum, item) => sum + (item.disc || 0), 0));
  const grandTotal = Math.round(cart.reduce((sum, item) => sum + item.net, 0));

  // Auto-set paid amount when grand total changes unless manually edited
  useEffect(() => {
    if (paymentMethod === 'Credit / Dues') {
      if (paidAmount === '' || parseFloat(paidAmount) === grandTotal) {
        setPaidAmount('0');
      }
    } else {
      setPaidAmount(grandTotal > 0 ? grandTotal.toString() : '');
    }
  }, [grandTotal, paymentMethod]);

  const numPaid = Math.round(parseFloat(paidAmount)) || 0;
  const balance = Math.max(0, grandTotal - numPaid);

  // Customer search suggest (flexible letter & subsequence matching)
  const handleCustNameChange = (val: string) => {
    setCustName(val);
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

  const handleCustMobileChange = (val: string) => {
    setCustMobile(val);
    if (val.trim().length >= 1) {
      const matches = customers.filter(
        c => matchesSearch(c.mobile, val) || matchesSearch(c.name, val) || matchesSearch(c.addr, val)
      );
      setCustSuggestions(matches);
      setShowCustSuggestions(matches.length > 0);
    } else {
      setShowCustSuggestions(false);
    }
  };

  const selectCustomer = (c: Customer) => {
    setCustName(c.name);
    setCustMobile(c.mobile);
    setCustAddress(c.addr);
    setShowCustSuggestions(false);
  };

  // Product search suggest (flexible letter & subsequence matching)
  const handleProductDescChange = (val: string) => {
    setLineDesc(val);
    setSelectedProductId(undefined);
    if (val.trim().length >= 1) {
      const matches = products.filter(p =>
        matchesSearch(p.name, val) ||
        matchesSearch(p.internalStockName, val) ||
        matchesSearch(p.category, val)
      );
      setProductSuggestions(matches);
      setShowProductSuggestions(matches.length > 0);
    } else {
      setShowProductSuggestions(false);
    }
  };

  const selectProduct = (p: Product) => {
    setSelectedProductId(p.id);
    setLineDesc(p.name);
    setLineMrp(p.mrp.toString());
    setLineRate(p.sellingPrice.toString());
    setShowProductSuggestions(false);
  };

  // Line item calculation helper (Discount as amount in ₹)
  const calculateLineNet = (qty: number, rateNum: number, discAmount: number) => {
    const gross = qty * rateNum;
    const net = Math.round(gross - (discAmount || 0));
    return Math.max(0, net);
  };

  const numLineQty = typeof lineQty === 'number' ? lineQty : (parseInt(lineQty) || 0);
  const numRate = Math.round(parseFloat(lineRate)) || 0;
  const numMrp = Math.round(parseFloat(lineMrp)) || numRate;
  const currentLineNet = calculateLineNet(numLineQty, numRate, lineDisc);

  // Add Item to Cart
  const handleAddItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedDesc = lineDesc.trim();
    if (!trimmedDesc) return;
    if (numLineQty <= 0) return alert('Please enter a valid quantity.');
    if (numRate < 0) return alert('Please enter a valid rate.');

    const matchedProd = products.find(p =>
      (selectedProductId && p.id === selectedProductId) ||
      p.name.trim().toLowerCase() === trimmedDesc.toLowerCase() ||
      (p.internalStockName && p.internalStockName.trim().toLowerCase() === trimmedDesc.toLowerCase())
    );

    const newItem: CartItem = {
      id: Date.now(),
      productId: matchedProd ? matchedProd.id : selectedProductId,
      desc: trimmedDesc,
      qty: numLineQty,
      mrp: Math.round(numMrp),
      rate: Math.round(numRate),
      disc: Math.round(lineDisc),
      net: Math.round(currentLineNet),
    };

    setCart(prev => [...prev, newItem]);

    // Reset line input
    setSelectedProductId(undefined);
    setLineDesc('');
    setLineQty(1);
    setLineMrp('');
    setLineRate('');
    setLineDisc(0);
    setShowProductSuggestions(false);

    if (productInputRef.current) {
      productInputRef.current.focus();
    }
  };

  // Cart item qty adjustment
  const updateCartItemQty = (id: number, delta: number) => {
    setCart(prev =>
      prev.map(item => {
        if (item.id === id) {
          const newQty = Math.max(1, item.qty + delta);
          const newNet = calculateLineNet(newQty, item.rate, item.disc);
          return { ...item, qty: newQty, net: newNet };
        }
        return item;
      })
    );
  };

  // Remove cart item
  const removeCartItem = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  // Clear Form
  const resetForm = () => {
    if (cart.length > 0 && !confirm('Are you sure you want to discard this bill draft?')) {
      return;
    }
    setCustName('');
    setCustMobile('');
    setCustAddress('');
    setBillDate(getTodayIsoDate());
    setCart([]);
    setLineDesc('');
    setLineQty(1);
    setLineMrp('');
    setLineRate('');
    setLineDisc(0);
    setPaidAmount('');
    setPaymentMethod('Cash');
  };

  // Build current Bill object using the Firestore-backed invoice counter as the source of truth.
  const buildCurrentBillObject = (): Bill => {
    const currentNextNum = Math.max(1, Number(nextInvNum) || 1);
    const invId = `AAM${String(currentNextNum).padStart(3, '0')}`;
    return {
      id: Date.now(),
      invId,
      customer: {
        name: custName.trim() || 'Walk-in Customer',
        mob: custMobile.trim() || 'N/A',
        addr: custAddress.trim() || 'Thalaivasal',
      },
      items: cart,
      subtotal,
      discount: totalDiscount,
      total: grandTotal,
      paidAmount: numPaid,
      balance,
      paymentMethod,
      date: formatIsoToDisplay(billDate),
      timestamp: Date.now(),
    };
  };

  // Download / Save Bill PDF handler (also logs sale as completed bill)
  const handleDownloadPDF = async () => {
    if (cart.length === 0) {
      return alert('Cannot save empty bill. Please add items to the bill first.');
    }
    if (grandTotal <= 0) {
      return alert('Cannot generate PDF for a bill with zero total value. Please add items with valid pricing.');
    }
    if (!custName.trim() && balance > 0) {
      return alert('Customer Name is required when generating a bill with credit/pending balance.');
    }

    const bill = buildCurrentBillObject();

    // Log completed sale
    onCompleteSale(bill);

    // Save PDF
    await generateInvoicePDF(bill, 'download', paperSize);

    // Reset Form for next billing
    setCart([]);
    setCustName('');
    setCustMobile('');
    setCustAddress('');
    setBillDate(getTodayIsoDate());
    setPaidAmount('');
    setPaymentMethod('Cash');
  };

  // Complete Sale handler
  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      return alert('Cart is empty. Add at least one item before completing the sale.');
    }

    if (grandTotal <= 0) {
      return alert('Cannot complete sale: Bill total value is zero. Please enter valid rates/prices for items.');
    }

    if (!custName.trim() && balance > 0) {
      return alert('Customer Name is required when generating a bill with credit/pending balance.');
    }

    const bill = buildCurrentBillObject();

    // Use the exact current bill snapshot for the PDF so print output always matches the saved invoice.
    const currentBillSnapshot = { ...bill };

    // This single call is the completed-sale event. Saving the PDF should not create a second completed sale.
    onCompleteSale(currentBillSnapshot);

    // Generate and open the exact same invoice PDF for printing/viewing (no popup window).
    await generateInvoicePDF(currentBillSnapshot, 'print', paperSize);

    // Reset Form for next billing
    setCart([]);
    setCustName('');
    setCustMobile('');
    setCustAddress('');
    setBillDate(getTodayIsoDate());
    setPaidAmount('');
    setPaymentMethod('Cash');
  };

  return (
    <div className="min-h-full flex flex-col gap-2.5 max-w-[1600px] mx-auto text-slate-800 w-full overflow-x-hidden">
      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 overflow-hidden">
        {/* Left Column (Customer + Product Form + Cart Table) */}
        <div className="lg:col-span-8 flex flex-col gap-2.5 min-h-0 h-full overflow-hidden">
          
          {/* Customer Details Row */}
          <div className="panel-surface px-3.5 py-2.5 rounded-xl shrink-0 space-y-1.5 border border-slate-200/80">
            <div className="flex items-center justify-between border-b border-slate-100 pb-1">
              <div className="flex items-center gap-1.5 text-[#0B5ED7]">
                <UserPlus className="w-3.5 h-3.5" />
                <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-[#0A2540]">
                  Customer & Bill Details
                </h3>
              </div>
            </div>

            <div ref={custRef} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs relative">
              {/* Customer Name */}
              <div className="sm:col-span-3 relative">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={custName}
                  onChange={(e) => handleCustNameChange(e.target.value)}
                  placeholder="Customer Name / Search"
                  className="bill-input py-1.5 px-3 text-xs font-semibold"
                />
              </div>

              {/* Mobile / Search */}
              <div className="sm:col-span-3 relative">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  Mobile / Quick Search
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none z-10" />
                  <input
                    type="text"
                    value={custMobile}
                    onChange={(e) => handleCustMobileChange(e.target.value)}
                    placeholder="Mobile Number"
                    className="bill-input py-1.5 !pl-8 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Billing Address */}
              <div className="sm:col-span-3">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  Address
                </label>
                <input
                  type="text"
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  placeholder="Address / Area"
                  className="bill-input py-1.5 px-3 text-xs font-semibold"
                />
              </div>

              {/* Bill Date Calendar Option (Defaulting to daily date) */}
              <div className="sm:col-span-3">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  Bill Date (Calendar)
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none z-10" />
                  <input
                    type="date"
                    value={billDate}
                    onChange={(e) => setBillDate(e.target.value)}
                    className="bill-input py-1.5 !pl-8 pr-2 text-xs font-bold text-[#0A2540]"
                  />
                </div>
              </div>

              {/* Customer Auto-suggest dropdown */}
              {showCustSuggestions && (
                <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-blue-200 max-h-56 overflow-y-auto divide-y divide-slate-100">
                  <div className="px-3 py-1.5 bg-blue-50 text-[10px] font-bold text-[#0B5ED7] uppercase tracking-wider flex justify-between items-center">
                    <span>Matching Customers ({custSuggestions.length})</span>
                    <span>Click to auto-fill</span>
                  </div>
                  {custSuggestions.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => selectCustomer(c)}
                      className="p-2.5 hover:bg-blue-50 cursor-pointer flex justify-between items-center transition-colors"
                    >
                      <div>
                        <p className="font-bold text-xs text-[#0A2540]">{c.name}</p>
                        <p className="text-[10px] text-slate-500">{c.mobile} • {c.addr}</p>
                      </div>
                      {c.totalCreditDue > 0 ? (
                        <span className="text-[9px] font-extrabold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          Due: ₹{c.totalCreditDue}
                        </span>
                      ) : (
                        <span className="text-[9px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Regular
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Product / Service Item Entry Bar */}
          <div className="panel-surface px-3.5 py-2.5 rounded-xl shrink-0 space-y-1.5 border border-slate-200/80">
            <div className="flex items-center justify-between border-b border-slate-100 pb-1">
              <div className="flex items-center gap-1.5 text-[#0B5ED7]">
                <PlusCircle className="w-3.5 h-3.5" />
                <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-[#0A2540]">
                  Add Product or Service Item
                </h3>
              </div>
              <span className="text-[10px] text-slate-500 font-semibold">
                Line Total: <strong className="text-[#0B5ED7] font-black">₹{currentLineNet.toFixed(2)}</strong>
              </span>
            </div>

            <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              {/* Description */}
              <div ref={prodRef} className="sm:col-span-4 relative">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  Item Name / Search
                </label>
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none z-10" />
                  <input
                    ref={productInputRef}
                    type="text"
                    value={lineDesc}
                    onChange={(e) => handleProductDescChange(e.target.value)}
                    placeholder="Search product or type item name..."
                    className="bill-input py-1.5 !pl-8 pr-7 text-xs font-semibold w-full"
                  />
                  {lineDesc && (
                    <button
                      type="button"
                      onClick={() => { setLineDesc(''); setShowProductSuggestions(false); }}
                      className="absolute right-2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Suggestions */}
                {showProductSuggestions && (
                  <div className="absolute z-50 left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-slate-200 max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {productSuggestions.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => selectProduct(p)}
                        className="p-2.5 hover:bg-blue-50 cursor-pointer flex justify-between items-center transition-colors"
                      >
                        <div>
                          <p className="font-bold text-xs text-[#0A2540]">{p.name}</p>
                          <p className="text-[9px] text-slate-400 font-semibold uppercase">
                            {p.category} • Stock: {p.stock}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-[#0B5ED7] text-xs">₹{p.sellingPrice}</p>
                          {p.mrp > p.sellingPrice && (
                            <p className="text-[9px] text-slate-400 line-through">₹{p.mrp}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Qty */}
              <div className="sm:col-span-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5 text-center">
                  Qty
                </label>
                <input
                  type="number"
                  min="0"
                  value={lineQty}
                  onChange={(e) => setLineQty(e.target.value)}
                  className="bill-input py-1.5 px-1 text-center font-black text-xs w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              {/* MRP */}
              <div className="sm:col-span-2">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={lineMrp}
                  onChange={(e) => setLineMrp(e.target.value)}
                  className="bill-input py-1.5 px-2 text-xs font-bold w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              {/* Rate */}
              <div className="sm:col-span-2">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5">
                  Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={lineRate}
                  onChange={(e) => setLineRate(e.target.value)}
                  className="bill-input py-1.5 px-2 text-xs font-black text-[#0B5ED7] w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              {/* Disc (₹) */}
              <div className="sm:col-span-2">
                <label className="text-[9px] font-bold text-slate-500 uppercase block mb-0.5 text-center">
                  Disc (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={lineDisc || ''}
                  onChange={(e) => setLineDisc(Math.max(0, Math.round(parseFloat(e.target.value)) || 0))}
                  className="bill-input py-1.5 px-2 text-center text-xs font-bold w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>

              {/* Add Button */}
              <div className="sm:col-span-1">
                <button
                  type="submit"
                  className="w-full bg-[#0B5ED7] hover:bg-blue-700 text-white py-1.5 rounded-xl font-black text-xs uppercase flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-all"
                  title="Add Item"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Current Cart / Bill Table Panel (Flex-1 min-h-0) */}
          <div className="panel-surface px-3.5 py-2.5 rounded-xl flex-1 min-h-0 flex flex-col border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 shrink-0">
              <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-[#0A2540] flex items-center gap-1.5">
                Current Bill Items ({cart.length})
              </h3>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="text-[11px] text-red-500 font-bold hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear Cart
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto custom-scroll mt-1">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 p-4 border border-dashed border-slate-200 rounded-xl">
                  <PlusCircle className="w-8 h-8 text-slate-300 mb-1" />
                  <p className="text-xs uppercase font-extrabold text-slate-500">
                    Bill Cart is Empty
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Select products or type custom item above to add to bill.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-xs font-semibold">
                  <thead className="bg-slate-50/90 text-[9px] text-slate-500 uppercase tracking-wider border-b border-slate-200 sticky top-0 z-10">
                    <tr>
                      <th className="py-2 px-2.5">#</th>
                      <th className="py-2 px-2.5">Item Description</th>
                      <th className="py-2 px-2.5 text-center">Qty</th>
                      <th className="py-2 px-2.5 text-right">MRP</th>
                      <th className="py-2 px-2.5 text-right">Rate</th>
                      <th className="py-2 px-2.5 text-center">Disc (₹)</th>
                      <th className="py-2 px-2.5 text-right">Net Total</th>
                      <th className="py-2 px-2.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cart.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-2.5 text-slate-400 font-bold text-[10px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2.5 font-bold text-[#0A2540]">
                          {item.desc}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <div className="inline-flex items-center gap-1 bg-slate-100 px-1 py-0.5 rounded-lg border border-slate-200">
                            <button
                              onClick={() => updateCartItemQty(item.id, -1)}
                              className="w-4 h-4 bg-white text-slate-700 font-bold rounded shadow-2xs hover:bg-slate-200 flex items-center justify-center text-[10px]"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-black text-xs">
                              {item.qty}
                            </span>
                            <button
                              onClick={() => updateCartItemQty(item.id, 1)}
                              className="w-4 h-4 bg-white text-slate-700 font-bold rounded shadow-2xs hover:bg-slate-200 flex items-center justify-center text-[10px]"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-right text-slate-400">
                          ₹{item.mrp ? item.mrp.toFixed(2) : item.rate.toFixed(2)}
                        </td>
                        <td className="py-2 px-2.5 text-right font-bold text-slate-800">
                          ₹{item.rate.toFixed(2)}
                        </td>
                        <td className="py-2 px-2.5 text-center text-slate-500 font-bold">
                          {item.disc > 0 ? `₹${item.disc.toFixed(2)}` : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-right font-black text-[#0B5ED7]">
                          ₹{item.net.toFixed(2)}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <button
                            onClick={() => removeCartItem(item.id)}
                            className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                            title="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Payment Summary Panel */}
        <div className="lg:col-span-4 panel-surface p-4 rounded-xl flex flex-col justify-between gap-3 border border-blue-100 shadow-md h-full overflow-hidden">
          <div className="space-y-3">
            <div className="border-b border-slate-200 pb-2 flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#0A2540] flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#0B5ED7]" /> Payment Summary
              </h3>
              <span className="text-[10px] font-bold text-slate-400">
                {cart.length} Items
              </span>
            </div>

            {/* Subtotal, Discount & Grand Total */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-600">
                <span className="font-semibold">Subtotal</span>
                <span className="font-bold text-slate-800">₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-600">
                <span className="font-semibold">Discount</span>
                <span className="font-bold text-emerald-600">- ₹{totalDiscount.toFixed(2)}</span>
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline">
                <span className="text-xs font-black uppercase text-slate-700">Grand Total</span>
                <span className="text-2xl sm:text-3xl font-black text-[#FF7A00] tracking-tight">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Payment Method Picker */}
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-500 uppercase block">
                Payment Mode
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Cash', 'UPI', 'Card', 'Credit / Dues'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border text-center ${
                      paymentMethod === method
                        ? 'bg-[#0A2540] text-white border-[#0A2540] shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {/* Paid Amount Input */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-[9px] font-bold text-slate-500 uppercase block">
                  Amount Received (₹)
                </label>
                {balance > 0 && (
                  <span className="text-[9px] font-extrabold text-amber-600">
                    Due: ₹{balance.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              <input
                type="number"
                min="0"
                step="1"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0"
                className="bill-input py-2 font-bold text-emerald-700 text-base"
              />
            </div>

            {/* Paper Size Option */}
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-slate-500 uppercase block">
                Print / Bill Format
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaperSize('a4')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border text-center ${
                    paperSize === 'a4'
                      ? 'bg-[#0A2540] text-white border-[#0A2540] shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  A4 Size (Default)
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize('a5')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all border text-center ${
                    paperSize === 'a5'
                      ? 'bg-[#0A2540] text-white border-[#0A2540] shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  A5 Landscape
                </button>
              </div>
            </div>

            {/* Balance status alert */}
            {balance > 0 && (
              <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs font-bold flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-extrabold">Credit / Partial Payment</p>
                  <p className="text-[9px] font-medium text-amber-700">
                    ₹{balance.toFixed(2)} will be added to Customer Dues.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-1 border-t border-slate-100 shrink-0">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCompleteSale}
                className="w-full bg-gradient-to-r from-[#0B5ED7] to-[#2563eb] hover:from-blue-700 hover:to-blue-600 text-white py-2.5 px-2 rounded-xl font-extrabold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/30 active:scale-98 transition-all"
                title="Complete transaction, save bill, and open print window"
              >
                <Printer className="w-4 h-4" />
                <span>Sale & Print</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPDF}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-2 rounded-xl font-extrabold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-98 transition-all"
                title="Complete transaction, save bill, and download PDF file"
              >
                <Download className="w-4 h-4" />
                <span>Sale & Save</span>
              </button>
            </div>

            <button
              type="button"
              onClick={resetForm}
              className="w-full bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-200 py-1.5 px-2 rounded-lg font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 transition-all"
              title="Clear current customer details and cart items"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Cart</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
