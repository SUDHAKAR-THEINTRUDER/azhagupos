import React, { useState, useEffect, useMemo } from 'react';
import { Truck, Plus, Trash2, X, CheckCircle, CreditCard, Search, FileText, Calendar, AlertTriangle, ChevronDown, ChevronUp, Package, ShoppingBag, Check } from 'lucide-react';
import { Supplier, SupplierItem, Product } from '../types';
import { getTodayIsoDate, formatIsoToDisplay, formatDisplayToIso, formatToDDMMYYYY } from '../utils/dateUtils';
import { matchesSearch } from '../utils/searchUtils';

interface SuppliersViewProps {
  suppliers: Supplier[];
  categories?: string[];
  products?: Product[];
  onAddSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  onSettleSupplier?: (id: number, amount: number, paymentDate?: string) => void;
  onDeleteSupplier: (id: number) => void;
}

interface SupplierLogEvent {
  id: string;
  date: string;
  purchaseDate: string;
  supplierId: number;
  supplierName: string;
  supplierContact: string;
  type: 'PURCHASED' | 'DUE_PAID' | 'BILL_CLEARED';
  title: string;
  details: string;
  billAmount: number;
  eventAmount: number;
  remainingBalance: number;
  statusText: string;
  statusType: 'success' | 'warning' | 'info' | 'danger';
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  suppliers,
  categories = [],
  products = [],
  onAddSupplier,
  onSettleSupplier,
  onDeleteSupplier,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleDate, setSettleDate] = useState<string>(getTodayIsoDate());
  const [expandedSupplierId, setExpandedSupplierId] = useState<number | null>(null);

  // Auto-suggestion state for modal product entries
  const [activeSuggestRowIndex, setActiveSuggestRowIndex] = useState<number | null>(null);
  const [activeSuggestField, setActiveSuggestField] = useState<'internalStockName' | 'inventoryName' | null>(null);

  // Close suggestion dropdown when clicking anywhere outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.supplier-item-suggest-container')) {
        setActiveSuggestRowIndex(null);
        setActiveSuggestField(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  // Detailed Log Filter & Search
  const [logFilter, setLogFilter] = useState<'ALL' | 'PURCHASED' | 'DUE_PAID' | 'BILL_CLEARED'>('ALL');
  const [logSearch, setLogSearch] = useState('');

  // Supplier Form State
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [isoDate, setIsoDate] = useState(getTodayIsoDate());
  
  // Product Entry Rows inside Purchase Log
  const [purchaseItems, setPurchaseItems] = useState<SupplierItem[]>([
    { id: 1, internalStockName: '', inventoryName: '', productName: '', category: categories[0] || 'Others', pricePerPiece: 0, mrp: 0, sellingPrice: 0, qty: 1, total: 0 }
  ]);
  
  const [billAmt, setBillAmt] = useState('');
  const [paidAmt, setPaidAmt] = useState('');

  // Auto calculate Grand Total whenever purchaseItems change
  useEffect(() => {
    const computedGrandTotal = purchaseItems.reduce((sum, item) => sum + (item.total || 0), 0);
    if (computedGrandTotal > 0 || purchaseItems.some(i => (i.inventoryName || i.productName || '').trim().length > 0)) {
      setBillAmt(computedGrandTotal.toString());
    }
  }, [purchaseItems]);

  // Calculations
  const totalSupplierBills = suppliers.reduce((sum, s) => sum + s.billAmt, 0);
  const totalSupplierPaid = suppliers.reduce((sum, s) => sum + s.paidAmt, 0);
  const totalSupplierDues = suppliers.reduce((sum, s) => sum + Math.max(0, s.billAmt - s.paidAmt), 0);

  const filteredSuppliers = suppliers.filter(s => {
    return (
      matchesSearch(s.name, searchTerm) ||
      matchesSearch(s.contact, searchTerm) ||
      matchesSearch(s.date, searchTerm) ||
      s.items?.some(i => 
        matchesSearch(i.productName, searchTerm) ||
        matchesSearch(i.inventoryName, searchTerm) ||
        matchesSearch(i.internalStockName, searchTerm) ||
        matchesSearch(i.category, searchTerm)
      )
    );
  });

  const uniqueSupplierList = useMemo(() => {
    const seen = new Map<string, Supplier>();
    suppliers.forEach(s => {
      const key = (s.name || '').trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.set(key, s);
      }
    });
    return Array.from(seen.values());
  }, [suppliers]);

  // Build Comprehensive Granular Audit Log for Purchases, Due Settlements, and Cleared Bills
  const allLogEvents = useMemo(() => {
    const events: SupplierLogEvent[] = [];

    suppliers.forEach((s) => {
      const initialPaid = (s.payments && s.payments.length > 0)
        ? s.payments[0].amount
        : (s.paidAmt > 0 && !s.lastPaymentDate ? s.paidAmt : (s.paidAmt > 0 ? s.paidAmt : 0));
      
      const initialBal = Math.max(0, s.billAmt - initialPaid);
      const hasItems = s.items && s.items.length > 0;
      const itemsSummary = hasItems 
        ? s.items!.map(i => `${i.inventoryName || i.productName || 'Item'} (${i.qty}x @ ₹${i.pricePerPiece})`).join(', ')
        : 'Direct Stock Purchase';

      // 1. Initial Purchase Event
      events.push({
        id: `purch-${s.id}`,
        date: s.date,
        purchaseDate: s.date,
        supplierId: s.id,
        supplierName: s.name,
        supplierContact: s.contact,
        type: 'PURCHASED',
        title: 'Bill Purchased',
        details: 'New Purchase',
        billAmount: s.billAmt,
        eventAmount: initialPaid,
        remainingBalance: initialBal,
        statusText: initialBal === 0 ? 'Full Paid on Purchase' : initialPaid > 0 ? `Advance Paid (₹${initialPaid.toLocaleString('en-IN')})` : 'Credit Purchase (Full Due)',
        statusType: initialBal === 0 ? 'success' : initialPaid > 0 ? 'warning' : 'danger',
      });

      // 2. Subsequent Due Settlement Payments
      if (s.payments && s.payments.length > 1) {
        let cumulativePaid = s.payments[0].amount;
        for (let i = 1; i < s.payments.length; i++) {
          const p = s.payments[i];
          cumulativePaid += p.amount;
          const currentBal = Math.max(0, s.billAmt - cumulativePaid);
          const isCleared = currentBal === 0;

          events.push({
            id: `pay-${p.id || i}-${s.id}`,
            date: p.date || s.lastPaymentDate || s.date,
            purchaseDate: s.date,
            supplierId: s.id,
            supplierName: s.name,
            supplierContact: s.contact,
            type: isCleared ? 'BILL_CLEARED' : 'DUE_PAID',
            title: isCleared ? 'Bill Cleared & Settled' : 'Supplier Due Paid',
            details: p.note || (isCleared ? `Final settlement clearing Bill` : `Installment payment against Bill`),
            billAmount: s.billAmt,
            eventAmount: p.amount,
            remainingBalance: currentBal,
            statusText: isCleared ? 'Bill Cleared (₹0 Due)' : `Due Paid (₹${currentBal.toLocaleString('en-IN')} Rem.)`,
            statusType: isCleared ? 'success' : 'info',
          });
        }
      } else if (s.lastPaymentDate && s.paidAmt > 0 && s.lastPaymentDate !== s.date) {
        // Fallback for older settlements without separate payment records
        const isCleared = s.paidAmt >= s.billAmt;
        const currentBal = Math.max(0, s.billAmt - s.paidAmt);
        events.push({
          id: `pay-settle-${s.id}`,
          date: s.lastPaymentDate,
          purchaseDate: s.date,
          supplierId: s.id,
          supplierName: s.name,
          supplierContact: s.contact,
          type: isCleared ? 'BILL_CLEARED' : 'DUE_PAID',
          title: isCleared ? 'Bill Cleared & Settled' : 'Supplier Due Paid',
          details: isCleared ? `Full bill balance settled` : `Due installment payment`,
          billAmount: s.billAmt,
          eventAmount: s.paidAmt,
          remainingBalance: currentBal,
          statusText: isCleared ? 'Bill Cleared (₹0 Due)' : `Due Paid (₹${currentBal.toLocaleString('en-IN')} Rem.)`,
          statusType: isCleared ? 'success' : 'info',
        });
      }
    });

    // Sort recent activities to the top (latest date first)
    return events.sort((a, b) => {
      const isoA = formatDisplayToIso(a.date);
      const isoB = formatDisplayToIso(b.date);
      if (isoB !== isoA) {
        return isoB.localeCompare(isoA);
      }

      const idA = Number((a.id.match(/\d+/)?.[0] || '0'));
      const idB = Number((b.id.match(/\d+/)?.[0] || '0'));
      return idB - idA;
    });
  }, [suppliers]);

  // Filtered Log Events
  const filteredLogEvents = useMemo(() => {
    return allLogEvents.filter(ev => {
      const matchesFilter = logFilter === 'ALL' || ev.type === logFilter;
      if (!matchesFilter) return false;

      if (!logSearch.trim()) return true;
      return (
        matchesSearch(ev.supplierName, logSearch) ||
        matchesSearch(ev.supplierContact, logSearch) ||
        matchesSearch(ev.date, logSearch) ||
        matchesSearch(ev.purchaseDate, logSearch) ||
        matchesSearch(ev.title, logSearch) ||
        matchesSearch(ev.details, logSearch) ||
        matchesSearch(ev.statusText, logSearch)
      );
    });
  }, [allLogEvents, logFilter, logSearch]);

  const purchasedCount = allLogEvents.filter(e => e.type === 'PURCHASED').length;
  const duePaidCount = allLogEvents.filter(e => e.type === 'DUE_PAID').length;
  const clearedCount = allLogEvents.filter(e => e.type === 'BILL_CLEARED').length;

  // Auto-Select Suggested Product for Item Row
  const handleSelectProductSuggestion = (index: number, product: Product) => {
    setPurchaseItems(prev => {
      const updated = [...prev];
      const cost = product.costPrice || Math.round(product.sellingPrice * 0.7);
      const mrp = product.mrp || Math.round(cost * 1.4);
      const sp = product.sellingPrice || Math.round(cost * 1.25);
      const qty = updated[index]?.qty || 1;

      updated[index] = {
        ...updated[index],
        internalStockName: product.internalStockName || product.name,
        inventoryName: product.name,
        productName: product.name,
        category: product.category || categories[0] || 'Others',
        pricePerPiece: cost,
        mrp: mrp,
        sellingPrice: sp,
        qty: qty,
        total: cost * qty,
      };
      return updated;
    });
    setActiveSuggestRowIndex(null);
    setActiveSuggestField(null);
  };

  // Product Row Handlers
  const handleItemChange = (index: number, field: keyof SupplierItem, value: any) => {
    setPurchaseItems(prev => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };

      if (field === 'inventoryName' || field === 'productName') {
        item.inventoryName = value;
        item.productName = value;

        // Auto-match if exact name matches existing product
        if (value && products.length > 0) {
          const matched = products.find(p => p.name.trim().toLowerCase() === value.trim().toLowerCase());
          if (matched) {
            item.internalStockName = matched.internalStockName || item.internalStockName || matched.name;
            item.category = matched.category || categories[0] || 'Others';
            const cost = matched.costPrice || Math.round(matched.sellingPrice * 0.7);
            item.pricePerPiece = cost;
            item.mrp = matched.mrp || Math.round(cost * 1.4);
            item.sellingPrice = matched.sellingPrice || Math.round(cost * 1.25);
            item.total = cost * (item.qty || 1);
          }
        }
      }

      if (field === 'internalStockName') {
        item.internalStockName = value;
        if (value && products.length > 0) {
          const matched = products.find(p => 
            p.internalStockName && p.internalStockName.trim().toLowerCase() === value.trim().toLowerCase()
          );
          if (matched) {
            item.inventoryName = matched.name;
            item.productName = matched.name;
            item.category = matched.category || categories[0] || 'Others';
            const cost = matched.costPrice || Math.round(matched.sellingPrice * 0.7);
            item.pricePerPiece = cost;
            item.mrp = matched.mrp || Math.round(cost * 1.4);
            item.sellingPrice = matched.sellingPrice || Math.round(cost * 1.25);
            item.total = cost * (item.qty || 1);
          }
        }
      }

      if (field === 'pricePerPiece') {
        const p = Math.round(parseFloat(value)) || 0;
        item.pricePerPiece = p;
        item.total = p * (item.qty || 1);
      }

      if (field === 'qty') {
        const q = value === '' ? 0 : Math.max(0, parseInt(value) || 0);
        item.qty = q;
        item.total = (item.pricePerPiece || 0) * q;
      }

      if (field === 'mrp') {
        item.mrp = Math.round(parseFloat(value)) || 0;
      }

      if (field === 'sellingPrice') {
        item.sellingPrice = Math.round(parseFloat(value)) || 0;
      }

      updated[index] = item;
      return updated;
    });
  };

  const handleAddProductRow = () => {
    setPurchaseItems(prev => [
      ...prev,
      { id: Date.now(), internalStockName: '', inventoryName: '', productName: '', category: categories[0] || 'Others', pricePerPiece: 0, mrp: 0, sellingPrice: 0, qty: 1, total: 0 }
    ]);
  };

  const handleRemoveProductRow = (index: number) => {
    if (purchaseItems.length === 1) {
      setPurchaseItems([{ id: Date.now(), internalStockName: '', inventoryName: '', productName: '', category: categories[0] || 'Others', pricePerPiece: 0, mrp: 0, sellingPrice: 0, qty: 1, total: 0 }]);
      return;
    }
    setPurchaseItems(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bAmt = Math.round(parseFloat(billAmt)) || 0;
    const pAmt = Math.round(parseFloat(paidAmt)) || 0;
    if (!name.trim()) return alert('Enter supplier name');

    // Filter out empty rows and ensure category and names are populated
    const validItems = purchaseItems
      .filter(i => (i.inventoryName || i.productName || '').trim().length > 0)
      .map(i => {
        const qty = Number(i.qty) || 0;
        const unitPrice = Number(i.pricePerPiece) || 0;
        const itemTotal = Number(i.total) > 0 ? Number(i.total) : qty * unitPrice;

        return {
          ...i,
          productName: (i.inventoryName || i.productName || '').trim(),
          inventoryName: (i.inventoryName || i.productName || '').trim(),
          internalStockName: i.internalStockName?.trim() || '',
          category: i.category?.trim() || 'Others',
          qty,
          pricePerPiece: unitPrice,
          total: itemTotal,
        };
      });

    onAddSupplier({
      name: name.trim(),
      contact: contact.trim(),
      date: formatIsoToDisplay(isoDate),
      billAmt: bAmt,
      paidAmt: pAmt,
      items: validItems.length > 0 ? validItems : undefined,
    });

    setShowModal(false);
    setName('');
    setContact('');
    setIsoDate(getTodayIsoDate());
    setBillAmt('');
    setPaidAmt('');
    setPurchaseItems([{ id: 1, internalStockName: '', inventoryName: '', productName: '', category: categories[0] || 'Others', pricePerPiece: 0, mrp: 0, sellingPrice: 0, qty: 1, total: 0 }]);
  };

  const handleOpenPayModal = (s: Supplier) => {
    setSelectedSupplier(s);
    const due = s.billAmt - s.paidAmt;
    setSettleAmount(due > 0 ? due.toString() : '');
    setSettleDate(getTodayIsoDate());
    setShowPayModal(true);
  };

  const handleSettleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    const amt = Math.round(parseFloat(settleAmount));
    if (isNaN(amt) || amt <= 0) {
      return alert('Enter a valid settlement payment amount');
    }
    const formattedPaymentDate = formatIsoToDisplay(settleDate) || formatIsoToDisplay(getTodayIsoDate());
    if (onSettleSupplier) {
      onSettleSupplier(selectedSupplier.id, amt, formattedPaymentDate);
    }
    setShowPayModal(false);
    setSelectedSupplier(null);
    setSettleAmount('');
    setSettleDate(getTodayIsoDate());
  };

  const toggleExpandSupplier = (id: number) => {
    setExpandedSupplierId(prev => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Global Datalists for Native Autocompletion */}
      <datalist id="category-suggestions-supplier">
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
        <option value="Others" />
      </datalist>

      <datalist id="inventory-name-suggestions">
        {products.map((p) => (
          <option key={`inv-${p.id}`} value={p.name} />
        ))}
      </datalist>

      <datalist id="internal-stock-suggestions">
        {products.map((p) => (
          <option key={`int-${p.id}`} value={p.internalStockName || p.name} />
        ))}
      </datalist>

      {/* Metrics Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-blue-600">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
              Total Purchase Bills
            </span>
            <span className="text-xl font-black text-[#0A2540]">
              ₹{totalSupplierBills.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 block font-semibold">
              {suppliers.length} Vendor Bills Logged
            </span>
          </div>
        </div>

        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-emerald-500">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
              Total Paid to Vendors
            </span>
            <span className="text-xl font-black text-emerald-600">
              ₹{totalSupplierPaid.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 block font-semibold">
              Settled Vendor Purchases
            </span>
          </div>
        </div>

        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-amber-500">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
              Vendor Pending Dues
            </span>
            <span className="text-xl font-black text-amber-600">
              ₹{totalSupplierDues.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-slate-500 block font-semibold">
              Payable Supplier Dues
            </span>
          </div>
        </div>
      </div>

      {/* Header & Search */}
      <div className="panel-surface p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#0A2540]">Supplier Purchase & Credit Management</h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search vendor, product..."
              className="bill-input !pl-9 w-full"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" /> Log Purchase Bill
          </button>
        </div>
      </div>

      {/* Main Supplier Accounts Directory Table */}
      <div className="panel-surface rounded-2xl overflow-hidden space-y-2">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0A2540]">
            Supplier Accounts Directory
          </h3>
          <span className="text-xs font-bold text-slate-400">
            Showing {filteredSuppliers.length} vendor accounts
          </span>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50/80 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 w-8"></th>
                <th className="p-4">Bill Date</th>
                <th className="p-4">Supplier</th>
                <th className="p-4 text-center">Contact</th>
                <th className="p-4 text-center">Products</th>
                <th className="p-4 text-right">Bill</th>
                <th className="p-4 text-right">Paid</th>
                <th className="p-4 text-right">Pending</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 italic">
                    No supplier purchase records found matching filter.
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((s) => {
                  const bal = Math.max(0, s.billAmt - s.paidAmt);
                  const isExpanded = expandedSupplierId === s.id;
                  const hasItems = s.items && s.items.length > 0;

                  return (
                    <React.Fragment key={s.id}>
                      <tr className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 text-center">
                          {hasItems ? (
                            <button
                              onClick={() => toggleExpandSupplier(s.id)}
                              className="p-1 rounded bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 transition-colors"
                              title="View Purchased Products breakdown"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          ) : (
                            <span className="w-4 h-4 inline-block"></span>
                          )}
                        </td>
                        <td className="p-4 text-slate-500 font-bold text-[11px] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span className="sm:hidden">{formatToDDMMYYYY(s.date, ' ')}</span>
                            <span className="hidden sm:inline">{formatIsoToDisplay(s.date)}</span>
                          </span>
                        </td>
                        <td className="p-4 font-bold text-[#0A2540]">{s.name}</td>
                        <td className="p-4 text-center font-semibold text-slate-600">{s.contact || 'N/A'}</td>
                        <td className="p-4 text-center whitespace-nowrap">
                          {hasItems ? (
                            <button
                              onClick={() => toggleExpandSupplier(s.id)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0B5ED7] text-[11px] font-extrabold inline-flex items-center gap-1 transition-all whitespace-nowrap"
                            >
                              <Package className="w-3.5 h-3.5 shrink-0" />
                              <span className="whitespace-nowrap">{s.items!.length} {s.items!.length === 1 ? 'Product' : 'Products'}</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-normal italic whitespace-nowrap">No products itemized</span>
                          )}
                        </td>
                        <td className="p-4 text-right font-bold text-slate-800">
                          ₹{s.billAmt.toLocaleString('en-IN')}
                        </td>
                        <td className="p-4 text-right font-bold text-emerald-600">
                          ₹{s.paidAmt.toLocaleString('en-IN')}
                        </td>
                        <td className="p-4 text-right font-black text-amber-600">
                          ₹{bal.toLocaleString('en-IN')}
                        </td>
                        <td className="p-4 text-center">
                          {bal > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                              <AlertTriangle className="w-3 h-3 text-amber-500" />
                              Due Pending
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle className="w-3 h-3 text-emerald-500" />
                              Fully Cleared
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {bal > 0 ? (
                              <button
                                onClick={() => handleOpenPayModal(s)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-extrabold text-[11px] uppercase tracking-wider shadow-xs active:scale-95 transition-all"
                                title="Settle Due / Pay Vendor"
                              >
                                Pay / Settle
                              </button>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                Cleared
                              </span>
                            )}
                            <button
                              onClick={() => onDeleteSupplier(s.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-slate-100"
                              title="Delete Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Product Purchase Breakdown Expandable Row */}
                      {isExpanded && hasItems && (
                        <tr className="bg-blue-50/40 border-y border-blue-100">
                          <td colSpan={10} className="p-4">
                            <div className="bg-white rounded-xl p-3 border border-blue-200 shadow-xs space-y-2">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                <span className="text-xs font-black uppercase text-[#0A2540] flex items-center gap-1.5">
                                  <ShoppingBag className="w-4 h-4 text-blue-600" />
                                  Purchased Products Breakdown — {s.name}
                                </span>
                                <span className="text-[11px] font-extrabold text-blue-700">
                                  Total Product Value: ₹{s.billAmt.toLocaleString('en-IN')}
                                </span>
                              </div>

                              <table className="w-full text-left text-xs font-semibold">
                                <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase tracking-wider">
                                  <tr>
                                    <th className="py-2 px-3">#</th>
                                    <th className="py-2 px-3">Internal Stock Name</th>
                                    <th className="py-2 px-3">Inventory Name</th>
                                    <th className="py-2 px-3">Category</th>
                                    <th className="py-2 px-3 text-right">Purchase Price (₹)</th>
                                    <th className="py-2 px-3 text-right">MRP (₹)</th>
                                    <th className="py-2 px-3 text-right">Sell Price (₹)</th>
                                    <th className="py-2 px-3 text-center">Qty</th>
                                    <th className="py-2 px-3 text-right">Item Total (₹)</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {s.items!.map((item, idx) => {
                                    const itemTotal = Number(item.total) > 0 ? Number(item.total) : (Number(item.qty) || 0) * (Number(item.pricePerPiece) || 0);

                                    return (
                                      <tr key={item.id || idx} className="hover:bg-slate-50">
                                        <td className="py-2 px-3 text-slate-400 font-bold">{idx + 1}</td>
                                        <td className="py-2 px-3 font-semibold text-slate-600">{item.internalStockName || '—'}</td>
                                        <td className="py-2 px-3 font-bold text-[#0A2540]">{item.inventoryName || item.productName}</td>
                                        <td className="py-2 px-3">
                                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded-md text-[10px]">
                                            {item.category || 'Others'}
                                          </span>
                                        </td>
                                        <td className="py-2 px-3 text-right font-bold text-slate-700">
                                          ₹{(item.pricePerPiece || 0).toLocaleString('en-IN')}
                                        </td>
                                        <td className="py-2 px-3 text-right font-medium text-slate-600">
                                          ₹{(item.mrp || 0).toLocaleString('en-IN')}
                                        </td>
                                        <td className="py-2 px-3 text-right font-bold text-blue-700">
                                          ₹{(item.sellingPrice || 0).toLocaleString('en-IN')}
                                        </td>
                                        <td className="py-2 px-3 text-center font-black text-blue-600">
                                          {item.qty}
                                        </td>
                                        <td className="py-2 px-3 text-right font-black text-emerald-600">
                                          ₹{itemTotal.toLocaleString('en-IN')}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bill & Settlement Log */}
      <div className="panel-surface p-5 sm:p-6 rounded-2xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#0A2540] flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600 shrink-0" /> Bill & Settlement Log
            </h3>
          </div>

          {/* Quick Filter Badges - 2 per row in mobile view, flex in desktop */}
          <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => setLogFilter('ALL')}
              className={`px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                logFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Logs ({allLogEvents.length})
            </button>
            <button
              onClick={() => setLogFilter('PURCHASED')}
              className={`px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                logFilter === 'PURCHASED'
                  ? 'bg-[#0B5ED7] text-white shadow-xs'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Purchased ({purchasedCount})
            </button>
            <button
              onClick={() => setLogFilter('DUE_PAID')}
              className={`px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                logFilter === 'DUE_PAID'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Due Paid ({duePaidCount})
            </button>
            <button
              onClick={() => setLogFilter('BILL_CLEARED')}
              className={`px-3.5 py-2 sm:py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                logFilter === 'BILL_CLEARED'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Bill Cleared ({clearedCount})
            </button>
          </div>
        </div>

        {/* Log Search */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search logs by date, supplier, status..."
              className="bill-input !pl-9 w-full text-xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <span className="text-[11px] font-bold text-slate-400 shrink-0">
            Showing {filteredLogEvents.length} log events
          </span>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3 whitespace-nowrap">Date</th>
                <th className="p-3 whitespace-nowrap">Supplier</th>
                <th className="p-3 whitespace-nowrap">Event</th>
                <th className="p-3 whitespace-nowrap">Reference</th>
                <th className="p-3 text-right whitespace-nowrap">Bill</th>
                <th className="p-3 text-right whitespace-nowrap">Paid</th>
                <th className="p-3 text-right whitespace-nowrap">Due</th>
                <th className="p-3 text-center whitespace-nowrap">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogEvents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 italic">
                    No supplier purchase or payment logs found matching this filter.
                  </td>
                </tr>
              ) : (
                filteredLogEvents.map((ev) => {
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 text-slate-600 font-bold text-[11px] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span className="sm:hidden">{formatToDDMMYYYY(ev.date, ' ')}</span>
                          <span className="hidden sm:inline">{formatIsoToDisplay(ev.date)}</span>
                        </span>
                      </td>

                      <td className="p-3 font-bold text-[#0A2540]">
                        <div>{ev.supplierName}</div>
                        {ev.supplierContact && (
                          <div className="text-[10px] font-normal text-slate-400">{ev.supplierContact}</div>
                        )}
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        {ev.type === 'PURCHASED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
                            <ShoppingBag className="w-3 h-3 text-blue-600" />
                            Purchased
                          </span>
                        )}
                        {ev.type === 'DUE_PAID' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <CreditCard className="w-3 h-3 text-indigo-600" />
                            Due Paid
                          </span>
                        )}
                        {ev.type === 'BILL_CLEARED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            Bill Cleared
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-slate-600 max-w-sm whitespace-nowrap">
                        {ev.type === 'PURCHASED' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 whitespace-nowrap">
                            Ref : New Purchase
                          </span>
                        ) : (
                          <div className="whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 whitespace-nowrap">
                              Ref : {ev.purchaseDate}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="p-3 text-right font-bold text-slate-800">
                        ₹{ev.billAmount.toLocaleString('en-IN')}
                      </td>

                      <td className="p-3 text-right font-black text-emerald-600">
                        ₹{ev.eventAmount.toLocaleString('en-IN')}
                      </td>

                      <td className="p-3 text-right font-black text-amber-600">
                        ₹{ev.remainingBalance.toLocaleString('en-IN')}
                      </td>

                      <td className="p-3 text-center whitespace-nowrap">
                        {ev.statusType === 'success' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            {ev.statusText}
                          </span>
                        )}
                        {ev.statusType === 'info' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                            {ev.statusText}
                          </span>
                        )}
                        {ev.statusType === 'warning' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                            {ev.statusText}
                          </span>
                        )}
                        {ev.statusType === 'danger' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-50 text-red-700 border border-red-200">
                            {ev.statusText}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pay Supplier Modal */}
      {showPayModal && selectedSupplier && (
        <div 
          onClick={() => setShowPayModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scroll my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-[#0A2540] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-600" /> Settle Supplier Credit Log
              </h3>
              <button onClick={() => setShowPayModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSettleSubmit} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-xs">
                <p className="font-bold text-[#0A2540]">{selectedSupplier.name}</p>
                <p className="text-slate-500">Total Bill: ₹{selectedSupplier.billAmt} • Paid: ₹{selectedSupplier.paidAmt}</p>
                <p className="font-extrabold text-amber-600">Current Due: ₹{selectedSupplier.billAmt - selectedSupplier.paidAmt}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Payment / Settlement Date
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
                  <input
                    type="date"
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    required
                    className="bill-input font-bold text-sm !pl-9 pr-3 py-2.5 text-[#0A2540] w-full"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Payment Amount to Settle (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  placeholder="0"
                  required
                  className="bill-input font-bold text-emerald-700 text-lg w-full px-3 py-2.5"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs uppercase shadow-md"
                >
                  Pay & Close Credit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Purchase Bill Modal */}
      {showModal && (
        <div 
          onClick={() => {
            setShowModal(false);
            setActiveSuggestRowIndex(null);
            setActiveSuggestField(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto custom-scroll"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-4xl rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 my-auto max-h-[90vh] overflow-y-auto custom-scroll"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-[#0A2540]">Log Supplier Purchase Bill</h3>
              </div>
              <button 
                onClick={() => {
                  setShowModal(false);
                  setActiveSuggestRowIndex(null);
                  setActiveSuggestField(null);
                }} 
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {suppliers.length > 0 && (
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Select Existing Vendor / Supplier
                  </label>
                  <select
                    onChange={(e) => {
                      const selectedId = parseInt(e.target.value);
                      const selected = suppliers.find(s => s.id === selectedId);
                      if (selected) {
                        setName(selected.name);
                        setContact(selected.contact || '');
                      }
                    }}
                    className="bill-input font-bold text-xs bg-slate-50 border-blue-200 text-blue-900"
                  >
                    <option value="">-- Choose Existing Supplier or Enter New Below --</option>
                    {uniqueSupplierList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.contact ? `(${s.contact})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Supplier / Company Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Royal Spares Wholesaler"
                    required
                    className="bill-input font-bold text-sm px-3 py-2"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Contact Mobile Number
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="9842100000"
                    className="bill-input font-bold text-sm px-3 py-2"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Purchase Date (Calendar)
                  </label>
                  <div className="relative flex items-center">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
                    <input
                      type="date"
                      value={isoDate}
                      onChange={(e) => setIsoDate(e.target.value)}
                      required
                      className="bill-input font-bold text-sm !pl-9 pr-2 py-2 text-[#0A2540] w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Purchase Products Log Section */}
              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-3">
                <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                  <span className="text-xs font-black uppercase text-[#0A2540] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-blue-600" />
                    Product Items Entry (Auto-suggests Existing Inventory)
                  </span>
                </div>

                <div className="space-y-3 max-h-80 overflow-y-auto custom-scroll pr-1">
                  {purchaseItems.map((item, idx) => {
                    const typedInv = (item.inventoryName || item.productName || '').trim().toLowerCase();
                    const typedInt = (item.internalStockName || '').trim().toLowerCase();

                    // Suggestions for this row
                    const matchingSuggestions = products.filter(p => {
                      if (!typedInv && !typedInt) return true;
                      return (
                        (typedInv && (matchesSearch(p.name, typedInv) || matchesSearch(p.internalStockName, typedInv) || matchesSearch(p.category, typedInv))) ||
                        (typedInt && (matchesSearch(p.internalStockName, typedInt) || matchesSearch(p.name, typedInt) || matchesSearch(p.category, typedInt)))
                      );
                    }).slice(0, 8);

                    const isSuggestOpen = activeSuggestRowIndex === idx;
                    const matchedExisting = products.find(p => 
                      p.name.trim().toLowerCase() === (item.inventoryName || item.productName || '').trim().toLowerCase() ||
                      (p.internalStockName && p.internalStockName.trim().toLowerCase() === (item.internalStockName || '').trim().toLowerCase())
                    );

                    return (
                      <div
                        key={item.id}
                        className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs space-y-3 relative"
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-black uppercase text-blue-900 flex items-center gap-1.5">
                              <Package className="w-3.5 h-3.5 text-blue-600" /> Product Entry #{idx + 1}
                            </span>
                            {matchedExisting && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200 flex items-center gap-1">
                                <Check className="w-3 h-3 text-emerald-600" /> In Inventory ({matchedExisting.stock || 0} in stock)
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveProductRow(idx)}
                            className="p-1 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 flex items-center gap-1 text-[11px] font-bold"
                            title="Remove product item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Item</span>
                          </button>
                        </div>

                        {/* Row 1: Internal Stock Name, Inventory Name, Category */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {/* Internal Stock Name Input with Auto-Suggestion */}
                          <div className="relative supplier-item-suggest-container">
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                              Internal Stock Name
                            </label>
                            <input
                              type="text"
                              list="internal-stock-suggestions"
                              value={item.internalStockName || ''}
                              onFocus={() => {
                                setActiveSuggestRowIndex(idx);
                                setActiveSuggestField('internalStockName');
                              }}
                              onChange={(e) => handleItemChange(idx, 'internalStockName', e.target.value)}
                              placeholder="Internal stock name / code"
                              className="bill-input py-2 px-2.5 text-xs font-semibold w-full"
                            />

                            {/* Dropdown Suggestions */}
                            {isSuggestOpen && activeSuggestField === 'internalStockName' && matchingSuggestions.length > 0 && (
                              <div 
                                className="absolute left-0 right-0 top-full mt-1 z-40 bg-white rounded-xl shadow-xl border border-slate-200 max-h-48 overflow-y-auto custom-scroll p-1 divide-y divide-slate-100"
                              >
                                <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400 bg-slate-50 rounded-lg mb-1">
                                  Suggested Existing Products ({matchingSuggestions.length})
                                </div>
                                {matchingSuggestions.map((p) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      handleSelectProductSuggestion(idx, p);
                                    }}
                                    className="w-full text-left p-2 hover:bg-blue-50/80 rounded-lg flex items-center justify-between gap-2 transition-colors"
                                  >
                                    <div>
                                      <div className="text-xs font-bold text-[#0A2540]">{p.internalStockName || p.name}</div>
                                      <div className="text-[10px] text-slate-500">Name: {p.name} • {p.category || 'Others'}</div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <span className="text-[10px] font-bold text-emerald-600 block">Cost: ₹{p.costPrice || Math.round(p.sellingPrice * 0.7)}</span>
                                      <span className="text-[9px] text-slate-400">Stock: {p.stock || 0}</span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Inventory Name Input with Auto-Suggestion */}
                          <div className="relative supplier-item-suggest-container">
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                              Inventory Name
                            </label>
                            <input
                              type="text"
                              list="inventory-name-suggestions"
                              value={item.inventoryName || item.productName || ''}
                              onFocus={() => {
                                setActiveSuggestRowIndex(idx);
                                setActiveSuggestField('inventoryName');
                              }}
                              onChange={(e) => {
                                handleItemChange(idx, 'inventoryName', e.target.value);
                                handleItemChange(idx, 'productName', e.target.value);
                              }}
                              placeholder="Search / enter inventory name"
                              className="bill-input py-2 px-2.5 text-xs font-semibold w-full"
                            />

                            {/* Dropdown Suggestions */}
                            {isSuggestOpen && activeSuggestField === 'inventoryName' && matchingSuggestions.length > 0 && (
                              <div 
                                className="absolute left-0 right-0 top-full mt-1 z-40 bg-white rounded-xl shadow-xl border border-slate-200 max-h-48 overflow-y-auto custom-scroll p-1 divide-y divide-slate-100"
                              >
                                <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400 bg-slate-50 rounded-lg mb-1">
                                  Suggested Inventory Products ({matchingSuggestions.length})
                                </div>
                                {matchingSuggestions.map((p) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      handleSelectProductSuggestion(idx, p);
                                    }}
                                    className="w-full text-left p-2 hover:bg-blue-50/80 rounded-lg flex items-center justify-between gap-2 transition-colors"
                                  >
                                    <div>
                                      <div className="text-xs font-bold text-[#0A2540]">{p.name}</div>
                                      <div className="text-[10px] text-slate-500">{p.internalStockName ? `Stock Code: ${p.internalStockName} • ` : ''}{p.category || 'Others'}</div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <span className="text-[10px] font-bold text-emerald-600 block">Cost: ₹{p.costPrice || Math.round(p.sellingPrice * 0.7)}</span>
                                      <span className="text-[9px] text-blue-600 font-bold">Sell: ₹{p.sellingPrice}</span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                              Category
                            </label>
                            <select
                              value={item.category || (categories[0] || 'Others')}
                              onChange={(e) => handleItemChange(idx, 'category', e.target.value)}
                              className="bill-input py-2 px-2.5 text-xs font-bold text-blue-900 bg-slate-50 border-slate-200 w-full"
                            >
                              {categories.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                              {!categories.includes('Others') && <option value="Others">Others</option>}
                            </select>
                          </div>
                        </div>

                        {/* Row 2: Price Inputs Evenly Spaced & Qty & Item Total */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end pt-1 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                              Purchase Price (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={item.pricePerPiece || ''}
                              onChange={(e) => handleItemChange(idx, 'pricePerPiece', e.target.value)}
                              placeholder="0"
                              className="bill-input py-2 px-3 text-xs font-bold text-slate-900 w-full bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                              MRP (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={item.mrp || ''}
                              onChange={(e) => handleItemChange(idx, 'mrp', e.target.value)}
                              placeholder="0"
                              className="bill-input py-2 px-3 text-xs font-bold text-slate-800 w-full bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">
                              Sell Price (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={item.sellingPrice || ''}
                              onChange={(e) => handleItemChange(idx, 'sellingPrice', e.target.value)}
                              placeholder="0"
                              className="bill-input py-2 px-3 text-xs font-black text-[#0B5ED7] w-full bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex-1">
                              <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1 text-center">
                                Qty
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={item.qty || ''}
                                onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                                placeholder="1"
                                className="bill-input py-2 px-2 text-xs text-center font-black text-blue-600 w-full bg-white [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[9px] font-extrabold text-slate-400 uppercase block">Subtotal</span>
                              <span className="text-xs font-black text-emerald-600">
                                ₹{(item.total || 0).toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleAddProductRow}
                  className="w-full py-2.5 bg-white hover:bg-blue-50 text-[#0B5ED7] border border-blue-200 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-2xs"
                >
                  <Plus className="w-4 h-4" /> Add Next Product Item Below
                </button>
              </div>

              {/* Total & Paid Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Grand Total Bill Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={billAmt}
                    onChange={(e) => setBillAmt(e.target.value)}
                    required
                    placeholder="0"
                    className="bill-input font-extrabold text-sm text-[#0A2540] px-3 py-2.5 w-full"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Amount Paid (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={paidAmt}
                    onChange={(e) => setPaidAmt(e.target.value)}
                    placeholder="0"
                    required
                    className="bill-input font-extrabold text-sm text-emerald-700 px-3 py-2.5 w-full"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setActiveSuggestRowIndex(null);
                    setActiveSuggestField(null);
                  }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#0B5ED7] hover:bg-blue-700 text-white font-black rounded-xl text-xs uppercase shadow-md"
                >
                  Save & Log Purchase
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
