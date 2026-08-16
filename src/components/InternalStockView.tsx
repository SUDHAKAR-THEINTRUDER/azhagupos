import React, { useState } from 'react';
import { Boxes, Search, Plus, Package, Tag, IndianRupee, Truck, Edit3, Check, X, Trash2, Calendar } from 'lucide-react';
import { Product, Supplier } from '../types';
import { getTodayIsoDate, formatIsoToDisplay, formatDisplayToIso } from '../utils/dateUtils';
import { matchesSearch } from '../utils/searchUtils';

interface InternalStockViewProps {
  products: Product[];
  categories: string[];
  suppliers: Supplier[];
  onNavigateToSuppliers?: () => void;
  onAddSupplier?: (supplierData: Omit<Supplier, 'id'>) => void;
  onSaveProduct?: (product: Omit<Product, 'id'> & { id?: number }) => void;
  onUpdateProduct?: (product: Product) => void;
  onDeleteProduct?: (id: number) => void;
}

export const InternalStockView: React.FC<InternalStockViewProps> = ({
  products,
  categories,
  suppliers,
  onNavigateToSuppliers,
  onAddSupplier,
  onSaveProduct,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<number | null>(null);

  // Modal State for Adding New Internal Stock Product
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState<'internal' | 'inventory' | null>(null);
  const [vendorMode, setVendorMode] = useState<'choose' | 'new'>('choose');
  const [entryDate, setEntryDate] = useState<string>(getTodayIsoDate());
  const [newProdName, setNewProdName] = useState('');
  const [newInventoryName, setNewInventoryName] = useState('');
  const [inventoryNameEdited, setInventoryNameEdited] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newCostPrice, setNewCostPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newSellingPrice, setNewSellingPrice] = useState('');
  const [newStock, setNewStock] = useState('1');
  const [newGrandTotal, setNewGrandTotal] = useState('');
  const [newPaidToVendor, setNewPaidToVendor] = useState('');
  const [isPaidManuallyEdited, setIsPaidManuallyEdited] = useState(false);
  const [isGrandTotalManuallyEdited, setIsGrandTotalManuallyEdited] = useState(false);
  const [newSupplier, setNewSupplier] = useState('');
  const [newSupplierContact, setNewSupplierContact] = useState('');

  // Handle selecting an existing product suggestion
  const handleSelectProduct = (p: Product) => {
    const intName = p.internalStockName || p.name;
    const invName = p.name;
    setNewProdName(intName);
    setNewInventoryName(invName);
    setInventoryNameEdited(true);

    if (p.category) {
      setNewCategory(p.category);
    }

    const cp = p.costPrice || (p.sellingPrice ? Math.round(p.sellingPrice * 0.7) : 0);
    const mrp = p.mrp || (p.sellingPrice ? Math.round(p.sellingPrice * 1.15) : 0);
    const sp = p.sellingPrice || 0;

    if (cp > 0) setNewCostPrice(cp.toString());
    if (mrp > 0) setNewMrp(mrp.toString());
    if (sp > 0) setNewSellingPrice(sp.toString());

    if (p.lastSupplier) {
      setNewSupplier(p.lastSupplier);
      const matchedSup = suppliers.find(
        s => (s.name || '').trim().toLowerCase() === (p.lastSupplier || '').trim().toLowerCase()
      );
      if (matchedSup && matchedSup.contact) {
        setNewSupplierContact(matchedSup.contact);
      }
    }

    const qty = parseInt(newStock) || 1;
    const grandTot = Math.round(cp * qty);
    if (grandTot > 0) {
      setNewGrandTotal(grandTot.toString());
      setNewPaidToVendor(grandTot.toString());
    }

    setShowSuggestions(null);
  };

  const internalMatches = products.filter(p => {
    if (!newProdName) return true;
    return (
      matchesSearch(p.name, newProdName) ||
      matchesSearch(p.internalStockName, newProdName) ||
      matchesSearch(p.category, newProdName)
    );
  }).slice(0, 8);

  const inventoryMatches = products.filter(p => {
    if (!newInventoryName) return true;
    return (
      matchesSearch(p.name, newInventoryName) ||
      matchesSearch(p.internalStockName, newInventoryName) ||
      matchesSearch(p.category, newInventoryName)
    );
  }).slice(0, 8);

  // Edit State
  const [editDate, setEditDate] = useState<string>('');
  const [editCategory, setEditCategory] = useState('');
  const [editCostPrice, setEditCostPrice] = useState('');
  const [editMrp, setEditMrp] = useState('');
  const [editSellingPrice, setEditSellingPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  const filteredProducts = products.filter((p) => {
    const matchesSearchQuery =
      matchesSearch(p.name, searchTerm) ||
      matchesSearch(p.internalStockName, searchTerm) ||
      matchesSearch(p.category, searchTerm) ||
      matchesSearch(p.entryDate, searchTerm) ||
      matchesSearch(p.lastSupplier, searchTerm);

    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;

    return matchesSearchQuery && matchesCategory;
  });

  const uniqueSuppliers = Array.from(new Map(
    suppliers.map(s => [String(s.name || '').trim().toLowerCase(), s])
  ).values());

  // Calculation Metrics
  const totalItemsCount = products.length;
  const totalStockUnits = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
  const totalInternalStockValue = products.reduce(
    (sum, p) => sum + (Number(p.stock) || 0) * (p.costPrice || p.sellingPrice * 0.7),
    0
  );

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditDate(formatDisplayToIso(p.entryDate || p.date || ''));
    setEditCategory(p.category || categories[0] || 'Others');
    setEditCostPrice(Math.round(p.costPrice || p.sellingPrice * 0.7).toString());
    setEditMrp(Math.round(p.mrp || p.sellingPrice * 1.15).toString());
    setEditSellingPrice(Math.round(p.sellingPrice).toString());
    setEditStock(p.stock.toString());
  };

  const saveEdit = (p: Product) => {
    if (!onUpdateProduct) return;
    const cp = Math.round(parseFloat(editCostPrice));
    const mrpVal = Math.round(parseFloat(editMrp));
    const sp = Math.round(parseFloat(editSellingPrice));
    const stk = parseInt(editStock);
    const formattedDate = editDate ? formatIsoToDisplay(editDate) : (p.entryDate || p.date);

    onUpdateProduct({
      ...p,
      category: editCategory.trim() || 'Others',
      costPrice: !isNaN(cp) ? cp : p.costPrice,
      mrp: !isNaN(mrpVal) ? mrpVal : p.mrp,
      sellingPrice: !isNaN(sp) && sp > 0 ? sp : p.sellingPrice,
      stock: !isNaN(stk) && stk >= 0 ? stk : p.stock,
      entryDate: formattedDate,
      date: formattedDate,
    });

    setEditingId(null);
  };

  const handleNewCostChange = (val: string) => {
    setNewCostPrice(val);
    const cp = parseFloat(val) || 0;
    const qty = parseInt(newStock) || 0;
    const calcGrandTotal = Math.round(cp * qty);
    if (!isGrandTotalManuallyEdited) {
      setNewGrandTotal(calcGrandTotal > 0 ? calcGrandTotal.toString() : '');
    }
    if (!isPaidManuallyEdited) {
      setNewPaidToVendor(calcGrandTotal > 0 ? calcGrandTotal.toString() : '');
    }
  };

  const handleNewStockChange = (val: string) => {
    setNewStock(val);
    const cp = parseFloat(newCostPrice) || 0;
    const qty = parseInt(val) || 0;
    const calcGrandTotal = Math.round(cp * qty);
    if (!isGrandTotalManuallyEdited) {
      setNewGrandTotal(calcGrandTotal > 0 ? calcGrandTotal.toString() : '');
    }
    if (!isPaidManuallyEdited) {
      setNewPaidToVendor(calcGrandTotal > 0 ? calcGrandTotal.toString() : '');
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return alert('Please enter product name');

    const finalInternalName = newProdName.trim();
    const finalInventoryName = newInventoryName.trim() || finalInternalName;

    const cp = Math.round(parseFloat(newCostPrice)) || 0;
    const mrp = Math.round(parseFloat(newMrp)) || 0;
    const sp = Math.round(parseFloat(newSellingPrice)) || 0;
    const qty = parseInt(newStock) || 1;
    const cat = newCategory.trim() || categories[0] || 'Others';
    const displayEntryDate = formatIsoToDisplay(entryDate) || formatIsoToDisplay(getTodayIsoDate());

    const autoComputedTotal = cp * qty;
    const grandTotal = newGrandTotal !== '' ? Math.round(parseFloat(newGrandTotal)) || autoComputedTotal : autoComputedTotal;
    const paidAmt = newPaidToVendor !== '' ? Math.round(parseFloat(newPaidToVendor)) : grandTotal;
    const vendorName = newSupplier.trim() || 'Wholesale Supplier';
    const itemTotal = Math.round(autoComputedTotal);

    // If onAddSupplier is provided, record it as a supplier purchase log so supplier log is updated!
    if (onAddSupplier) {
      onAddSupplier({
        name: vendorName,
        contact: newSupplierContact.trim() || '',
        date: displayEntryDate,
        billAmt: grandTotal,
        paidAmt: paidAmt,
        items: [
          {
            productName: finalInventoryName,
            internalStockName: finalInternalName,
            inventoryName: finalInventoryName,
            category: cat,
            qty: qty,
            pricePerPiece: cp,
            mrp: mrp,
            sellingPrice: sp,
            total: itemTotal,
          }
        ],
      });
    } else {
      // Fallback
      const existing = products.find(p => 
        p.name.trim().toLowerCase() === finalInventoryName.toLowerCase() ||
        (p.internalStockName && p.internalStockName.trim().toLowerCase() === finalInternalName.toLowerCase())
      );

      if (existing) {
        if (onUpdateProduct) {
          onUpdateProduct({
            ...existing,
            name: finalInventoryName,
            internalStockName: finalInternalName,
            category: cat,
            costPrice: cp > 0 ? cp : existing.costPrice,
            mrp: mrp > 0 ? mrp : existing.mrp,
            sellingPrice: sp > 0 ? sp : existing.sellingPrice,
            stock: Number(existing.stock || 0) + qty,
            lastSupplier: vendorName,
            entryDate: displayEntryDate,
            date: displayEntryDate,
          });
        }
      } else {
        if (onSaveProduct) {
          onSaveProduct({
            name: finalInventoryName,
            internalStockName: finalInternalName,
            category: cat,
            costPrice: cp,
            mrp,
            sellingPrice: sp,
            stock: qty,
            lastSupplier: vendorName,
            entryDate: displayEntryDate,
            date: displayEntryDate,
          });
        }
      }
    }

    setShowAddModal(false);
    setEntryDate(getTodayIsoDate());
    setNewProdName('');
    setNewInventoryName('');
    setInventoryNameEdited(false);
    setNewCategory('');
    setNewCostPrice('');
    setNewMrp('');
    setNewSellingPrice('');
    setNewStock('1');
    setNewGrandTotal('');
    setNewPaidToVendor('');
    setIsPaidManuallyEdited(false);
    setIsGrandTotalManuallyEdited(false);
    setNewSupplier('');
    setNewSupplierContact('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Global Datalist for Product suggestions */}
      <datalist id="internal-product-list">
        {products.map(p => (
          <option key={p.id} value={p.name} />
        ))}
      </datalist>

      {/* Global Datalist for Supplier suggestions */}
      <datalist id="internal-supplier-list">
        {suppliers.map(s => (
          <option key={s.id} value={s.name} />
        ))}
      </datalist>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-blue-600">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
              Internal Stock Products
            </span>
            <span className="text-xl font-black text-[#0A2540]">
              {totalItemsCount} Products
            </span>
            <span className="text-[11px] text-slate-500 block font-semibold">
              {totalStockUnits.toLocaleString('en-IN')} Total Stock Units
            </span>
          </div>
        </div>

        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-emerald-500">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
              Internal Wholesale Stock Value
            </span>
            <span className="text-xl font-black text-emerald-600">
              ₹{totalInternalStockValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </span>
            <span className="text-[11px] text-slate-500 block font-semibold">
              Based on Purchase Price / Piece
            </span>
          </div>
        </div>

        <div className="panel-surface p-5 rounded-2xl flex items-center gap-4 border-l-4 border-l-indigo-500">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
              Categories Tracked
            </span>
            <span className="text-xl font-black text-indigo-600">
              {categories.length} Categories
            </span>
          </div>
        </div>
      </div>

      {/* Control Banner & Search Filters */}
      <div className="panel-surface p-4 sm:p-6 rounded-2xl">
        <div className="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center justify-between gap-2.5 sm:gap-3 w-full">
          {/* 1. Search Bar (1st Row on mobile) */}
          <div className="relative w-full md:flex-1 md:w-60 min-w-0 md:min-w-[180px]">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search stock..."
              className="bill-input !pl-9 w-full"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* 2. Category Filter (2nd Row on mobile) */}
          <div className="relative w-full md:w-auto">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bill-input font-bold text-xs bg-slate-50 border-slate-200 text-slate-700 py-2.5 px-3 text-ellipsis w-full md:w-auto"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Add Stock & Supplier Bill Buttons (3rd Row on mobile) */}
          <div className="grid grid-cols-2 gap-2.5 w-full md:w-auto md:flex md:items-center md:gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" /> <span className="truncate">Add Stock</span>
            </button>

            {onNavigateToSuppliers && (
              <button
                onClick={onNavigateToSuppliers}
                className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all whitespace-nowrap"
              >
                <Truck className="w-4 h-4 shrink-0" /> <span className="truncate">Supplier Bill</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Internal Stock Directory Table */}
      <div className="panel-surface rounded-2xl overflow-hidden space-y-2">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0A2540] flex items-center gap-2">
            <Package className="w-4 h-4 text-blue-600" /> Internal Stock Directory
          </h3>
          <span className="text-xs font-bold text-slate-400">
            Showing {filteredProducts.length} items
          </span>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold min-w-[1150px]">
            <thead className="bg-slate-50/90 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 w-12 text-center">S.No</th>
                <th className="p-4 whitespace-nowrap min-w-[125px]">Date</th>
                <th className="p-4 min-w-[260px] max-w-[340px]">Product Name</th>
                <th className="p-4 min-w-[130px]">Category</th>
                <th className="p-4 text-center min-w-[80px]">Qty</th>
                <th className="p-4 text-right min-w-[115px]">Purchase Price</th>
                <th className="p-4 text-right min-w-[95px]">MRP</th>
                <th className="p-4 text-right min-w-[115px]">Selling Price</th>
                <th className="p-4 text-right min-w-[115px]">Total Value</th>
                <th className="p-4 text-center min-w-[140px]">Supplier</th>
                <th className="p-4 text-center min-w-[90px]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400 italic">
                    No internal stock products found. Click "Add Internal Stock" or log a purchase in Suppliers section!
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, idx) => {
                  const isEditing = editingId === p.id;
                  const purchasePrice = p.costPrice || Math.round(p.sellingPrice * 0.7);
                  const totalVal = (Number(p.stock) || 0) * purchasePrice;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      {/* S.No */}
                      <td className="p-4 text-center font-extrabold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Date */}
                      <td className="p-4 font-bold text-slate-600 text-xs whitespace-nowrap">
                        {isEditing ? (
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="bill-input py-1 px-1.5 text-xs font-bold text-[#0A2540] bg-white border-blue-300"
                          />
                        ) : (
                          <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {p.entryDate || p.date || formatIsoToDisplay(getTodayIsoDate())}
                          </span>
                        )}
                      </td>

                      {/* Product Name */}
                      <td className="p-4 font-bold text-[#0A2540] min-w-[260px] max-w-[340px]">
                        <div className="font-extrabold text-[#0A2540] text-[13px] leading-snug break-words">
                          {p.internalStockName || p.name}
                        </div>
                        {p.internalStockName && p.name && p.internalStockName !== p.name && (
                          <div className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug break-words">
                            {p.name}
                          </div>
                        )}
                      </td>

                      {/* Category */}
                      <td className="p-4">
                        {isEditing ? (
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="bill-input py-1 px-1.5 text-xs font-bold text-blue-900 bg-white border-blue-300"
                          >
                            {categories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                            {!categories.includes('Others') && <option value="Others">Others</option>}
                          </select>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-blue-50 text-blue-700 border border-blue-100 inline-block">
                            {p.category || 'Others'}
                          </span>
                        )}
                      </td>

                      {/* Qty */}
                      <td className="p-4 text-center font-black text-[#0A2540] text-sm">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="bill-input py-1 px-1 text-center text-xs font-bold w-16"
                          />
                        ) : (
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            p.stock <= 5 ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-slate-100 text-slate-800'
                          }`}>
                            {p.stock}
                          </span>
                        )}
                      </td>

                      {/* Purchase Price */}
                      <td className="p-4 text-right font-black text-emerald-700 text-sm">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={editCostPrice}
                            onChange={(e) => setEditCostPrice(e.target.value)}
                            className="bill-input py-1 px-1 text-right text-xs font-bold w-20"
                          />
                        ) : (
                          `₹${purchasePrice.toLocaleString('en-IN')}`
                        )}
                      </td>

                      {/* MRP */}
                      <td className="p-4 text-right font-bold text-slate-500 text-xs">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={editMrp}
                            onChange={(e) => setEditMrp(e.target.value)}
                            className="bill-input py-1 px-1 text-right text-xs font-bold w-16"
                          />
                        ) : (
                          `₹${(p.mrp || 0).toLocaleString('en-IN')}`
                        )}
                      </td>

                      {/* Selling Price */}
                      <td className="p-4 text-right font-black text-[#0B5ED7] text-sm">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={editSellingPrice}
                            onChange={(e) => setEditSellingPrice(e.target.value)}
                            className="bill-input py-1 px-1 text-right text-xs font-bold w-20"
                          />
                        ) : (
                          `₹${p.sellingPrice.toLocaleString('en-IN')}`
                        )}
                      </td>

                      {/* Total Value */}
                      <td className="p-4 text-right font-black text-slate-700 text-sm">
                        ₹{totalVal.toLocaleString('en-IN')}
                      </td>

                      {/* Supplier */}
                      <td className="p-4 text-center font-semibold text-slate-500 text-[11px]">
                        {p.lastSupplier || 'Wholesale Supplier'}
                      </td>

                      {/* Action */}
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEdit(p)}
                                className="p-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg transition-all"
                                title="Save changes"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition-all"
                                title="Cancel edit"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEdit(p)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Edit Product Details"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              {onDeleteProduct && (
                                <button
                                  onClick={() => onDeleteProduct(p.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Delete Product"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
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

      {/* Modal for Direct Add Internal Stock Entry */}
      {showAddModal && (
        <div 
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto custom-scroll"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-[#0A2540]">Add Internal Stock Entry</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              {/* 1. Vendor Selection Segment: New Vendor / Choose Vendor */}
              <div className="space-y-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-700 uppercase tracking-wide">
                    Vendor Selection
                  </span>
                  <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setVendorMode('choose')}
                      className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${
                        vendorMode === 'choose'
                          ? 'bg-[#0B5ED7] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Choose Vendor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVendorMode('new');
                        setNewSupplier('');
                        setNewSupplierContact('');
                      }}
                      className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${
                        vendorMode === 'new'
                          ? 'bg-[#0B5ED7] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      + New Vendor
                    </button>
                  </div>
                </div>

                {vendorMode === 'choose' && suppliers.length > 0 && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                      Select Existing Vendor
                    </label>
                    <select
                      value={newSupplier}
                      onChange={(e) => {
                        const selectedName = e.target.value;
                        setNewSupplier(selectedName);
                        const matched = suppliers.find(s => s.name === selectedName);
                        if (matched) {
                          setNewSupplierContact(matched.contact || '');
                        }
                      }}
                      className="bill-input font-bold text-xs bg-white border-slate-200 text-blue-900 px-3 py-2.5 w-full"
                    >
                      <option value="">-- Select from Registered Vendors ({suppliers.length}) --</option>
                      {uniqueSuppliers.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} {s.contact ? `(${s.contact})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 2. Supplier Name */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Supplier Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    list="internal-supplier-list"
                    value={newSupplier}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewSupplier(val);
                      const matched = suppliers.find(s => (s.name || '').trim().toLowerCase() === val.trim().toLowerCase());
                      if (matched) {
                        setNewSupplierContact(matched.contact || '');
                      }
                    }}
                    placeholder="Enter Supplier / Vendor Name"
                    required
                    className="bill-input font-bold text-sm bg-white border-slate-200 px-3 py-2.5 w-full"
                  />
                </div>

                {/* 3. Phone (Vendor Phone) */}
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Phone (Vendor Contact)
                  </label>
                  <input
                    type="text"
                    value={newSupplierContact}
                    onChange={(e) => setNewSupplierContact(e.target.value)}
                    placeholder="Vendor mobile number"
                    className="bill-input font-bold text-xs bg-white border-slate-200 px-3 py-2.5 w-full"
                  />
                </div>
              </div>

              {/* 4. Stock Entry Date */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Stock Entry Date <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                    className="bill-input font-bold text-sm !pl-9 pr-3 py-2.5 text-[#0A2540] w-full"
                  />
                </div>
              </div>

              {/* 5. Internal Stock Name */}
              <div className="relative">
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Internal Stock Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newProdName}
                  onFocus={() => setShowSuggestions('internal')}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewProdName(val);
                    setShowSuggestions('internal');
                    if (!inventoryNameEdited) {
                      setNewInventoryName(val);
                    }
                  }}
                  placeholder="Type to search or enter internal stock name..."
                  required
                  className="bill-input font-bold text-sm px-3 py-2.5 w-full"
                />

                {/* Suggestions Dropdown for Internal Stock Name */}
                {showSuggestions === 'internal' && internalMatches.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-blue-200 divide-y divide-slate-100 z-50 max-h-56 overflow-y-auto custom-scroll">
                    <div className="px-3 py-1.5 bg-blue-50/90 text-[10px] font-bold text-blue-900 flex items-center justify-between sticky top-0 z-10 backdrop-blur-xs border-b border-blue-100">
                      <span>Matching Existing Products ({internalMatches.length})</span>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setShowSuggestions(null);
                        }}
                        className="text-slate-400 hover:text-slate-600 font-bold"
                      >
                        ✕ Close
                      </button>
                    </div>
                    {internalMatches.map((p) => (
                      <div
                        key={p.id}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectProduct(p);
                        }}
                        className="p-2.5 hover:bg-blue-50/70 cursor-pointer transition-colors flex items-center justify-between gap-2 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-black text-xs text-[#0A2540] truncate">
                            {p.internalStockName || p.name}
                          </div>
                          <div className="text-[10px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold text-slate-700">
                              {p.category || 'General'}
                            </span>
                            <span>• SP: ₹{p.sellingPrice}</span>
                            {p.costPrice ? <span>• CP: ₹{p.costPrice}</span> : null}
                            {p.lastSupplier ? <span className="text-blue-700 font-semibold">• {p.lastSupplier}</span> : null}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-extrabold text-[10px] rounded-md border border-emerald-200">
                            Stock: {p.stock}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 6. Inventory Name */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 relative">
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Inventory Name (For Billing) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newInventoryName}
                    onFocus={() => setShowSuggestions('inventory')}
                    onChange={(e) => {
                      setNewInventoryName(e.target.value);
                      setInventoryNameEdited(true);
                      setShowSuggestions('inventory');
                    }}
                    placeholder="Enter inventory name"
                    required
                    className="bill-input font-bold text-sm px-3 py-2.5 w-full bg-blue-50/40 border-blue-200"
                  />

                  {/* Suggestions Dropdown for Inventory Name */}
                  {showSuggestions === 'inventory' && inventoryMatches.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-2xl border border-blue-200 divide-y divide-slate-100 z-50 max-h-56 overflow-y-auto custom-scroll">
                      <div className="px-3 py-1.5 bg-blue-50/90 text-[10px] font-bold text-blue-900 flex items-center justify-between sticky top-0 z-10 backdrop-blur-xs border-b border-blue-100">
                        <span>Select Existing Inventory Product ({inventoryMatches.length})</span>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setShowSuggestions(null);
                          }}
                          className="text-slate-400 hover:text-slate-600 font-bold"
                        >
                          ✕ Close
                        </button>
                      </div>
                      {inventoryMatches.map((p) => (
                        <div
                          key={p.id}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectProduct(p);
                          }}
                          className="p-2.5 hover:bg-blue-50/70 cursor-pointer transition-colors flex items-center justify-between gap-2 text-left"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-xs text-[#0A2540] truncate">
                              {p.name}
                            </div>
                            <div className="text-[10px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold text-slate-700">
                                {p.category || 'General'}
                              </span>
                              <span>• SP: ₹{p.sellingPrice}</span>
                              {p.costPrice ? <span>• CP: ₹{p.costPrice}</span> : null}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-extrabold text-[10px] rounded-md border border-blue-200">
                              Stock: {p.stock}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="bill-input font-bold text-xs bg-slate-50 border-slate-200 text-blue-900 px-3 py-2.5 w-full"
                  >
                    <option value="">-- Choose Category --</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {!categories.includes('Others') && <option value="Others">Others</option>}
                  </select>
                </div>
              </div>

              {/* 7. Purchase Price (₹) & Qty */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Purchase Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newCostPrice}
                    onChange={(e) => handleNewCostChange(e.target.value)}
                    placeholder="0"
                    required
                    className="bill-input font-bold text-xs px-2.5 py-2 w-full"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Qty (Stock Quantity) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newStock}
                    onChange={(e) => handleNewStockChange(e.target.value)}
                    required
                    className="bill-input font-extrabold text-xs px-3 py-2 w-full"
                  />
                </div>
              </div>

              {/* 8. MRP & Selling Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newMrp}
                    onChange={(e) => setNewMrp(e.target.value)}
                    placeholder="0"
                    className="bill-input font-bold text-xs px-2.5 py-2 w-full"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Selling Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={newSellingPrice}
                    onChange={(e) => setNewSellingPrice(e.target.value)}
                    placeholder="0"
                    required
                    className="bill-input font-black text-xs text-[#0B5ED7] px-2.5 py-2 w-full"
                  />
                </div>
              </div>

              {/* 9. Grand Total (₹) & Paid to Vendor (₹) */}
              <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-100 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-extrabold text-blue-900 uppercase block mb-1">
                      Grand Total (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={newGrandTotal}
                      onChange={(e) => {
                        setNewGrandTotal(e.target.value);
                        setIsGrandTotalManuallyEdited(true);
                        if (!isPaidManuallyEdited) {
                          setNewPaidToVendor(e.target.value);
                        }
                      }}
                      placeholder="0"
                      required
                      className="bill-input font-black text-xs text-slate-900 bg-white px-2.5 py-2 w-full border-blue-200"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-extrabold text-blue-900 uppercase whitespace-nowrap">
                        Paid to Vendor (₹)
                      </span>
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-100/80 px-1.5 py-0.5 rounded border border-amber-200 whitespace-nowrap shrink-0">
                        Due: ₹{Math.max(0, (parseFloat(newGrandTotal) || (parseFloat(newCostPrice) || 0) * (parseInt(newStock) || 0)) - (parseFloat(newPaidToVendor) || 0)).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={newPaidToVendor}
                      onChange={(e) => {
                        setNewPaidToVendor(e.target.value);
                        setIsPaidManuallyEdited(true);
                      }}
                      placeholder="0"
                      required
                      className="bill-input font-black text-xs text-emerald-700 bg-white px-2.5 py-2 w-full border-blue-200"
                    />
                  </div>
                </div>
                <div className="text-[10px] text-blue-700 font-semibold flex items-center justify-between pt-0.5 border-t border-blue-100/80">
                  <span>Auto Bill: ₹{((parseFloat(newCostPrice) || 0) * (parseInt(newStock) || 0)).toLocaleString('en-IN')}</span>
                  <span className="text-slate-500 font-medium">Updates in Supplier Log & Inventory</span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs uppercase shadow-md"
                >
                  Save & Update Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
