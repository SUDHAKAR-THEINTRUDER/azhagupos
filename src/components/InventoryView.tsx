import React, { useState } from 'react';
import { Package, Plus, Search, Trash2, Edit, AlertCircle, X } from 'lucide-react';
import { Product } from '../types';
import { matchesSearch } from '../utils/searchUtils';

interface InventoryViewProps {
  products: Product[];
  categories: string[];
  onSaveProduct: (product: Omit<Product, 'id'> & { id?: number }) => void;
  onUpdateStock: (id: number, delta: number) => void;
  onDeleteProduct: (id: number) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  categories,
  onSaveProduct,
  onUpdateStock,
  onDeleteProduct,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Mobile Covers');
  const [stock, setStock] = useState('');
  const [mrp, setMrp] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    const matchesSearchQuery =
      matchesSearch(p.name, searchTerm) ||
      matchesSearch(p.category, searchTerm) ||
      matchesSearch(p.internalStockName, searchTerm);
    return matchesCat && matchesSearchQuery;
  });

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategory(categories[0] || 'Mobile Covers');
    setStock('');
    setMrp('');
    setSellingPrice('');
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setCategory(p.category);
    setStock(p.stock.toString());
    setMrp(p.mrp.toString());
    setSellingPrice(p.sellingPrice.toString());
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('Please enter product name.');

    onSaveProduct({
      id: editingProduct ? editingProduct.id : undefined,
      name: name.trim(),
      category,
      stock: parseInt(stock) || 0,
      mrp: Math.round(parseFloat(mrp)) || 0,
      sellingPrice: Math.round(parseFloat(sellingPrice)) || 0,
    });

    setShowModal(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header & Controls */}
      <div className="panel-surface p-4 sm:p-5 rounded-2xl">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-4 w-full">
          {/* 1. Search Bar (1st Row on mobile) */}
          <div className="relative w-full sm:flex-1 sm:w-60 min-w-0 sm:min-w-[180px]">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search inventory..."
              className="bill-input !pl-9 w-full"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* 2. Category Dropdown & Add Product Button (2nd Row on mobile) */}
          <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:flex sm:items-center sm:gap-3">
            <div className="relative w-full sm:w-auto">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bill-input font-bold text-xs uppercase bg-slate-50 border-slate-200 text-slate-700 py-2.5 px-3 text-ellipsis w-full sm:w-auto"
              >
                <option value="ALL">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={openAddModal}
              className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" /> <span className="truncate">Add Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#0A2540] flex items-center gap-2">
            <Package className="w-4 h-4 text-[#0B5ED7]" /> Product Stock List ({filteredProducts.length})
          </h3>
        </div>

        <div className="overflow-x-auto custom-scroll">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-slate-50/80 text-[10px] text-slate-500 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4">Product Name</th>
                <th className="p-4">Category</th>
                <th className="p-4 text-right">MRP (₹)</th>
                <th className="p-4 text-right">Selling Price (₹)</th>
                <th className="p-4 text-center">Stock Units</th>
                <th className="p-4 text-center">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 italic">
                    No products found in inventory.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-bold text-[#0A2540]">{p.name}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-50 text-[#0B5ED7] uppercase tracking-wider">
                        {p.category}
                      </span>
                    </td>
                    <td className="p-4 text-right text-slate-400">₹{Math.round(p.mrp).toLocaleString('en-IN')}</td>
                    <td className="p-4 text-right font-black text-[#0B5ED7] text-sm">
                      ₹{Math.round(p.sellingPrice).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 text-center">
                      <div className="inline-flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          onClick={() => onUpdateStock(p.id, -1)}
                          className="w-6 h-6 bg-white text-slate-800 font-black rounded-lg shadow-xs hover:bg-slate-200 flex items-center justify-center text-xs"
                        >
                          -
                        </button>
                        <span
                          className={`w-8 text-center font-black ${
                            p.stock < 3 ? 'text-red-600 underline' : 'text-slate-800'
                          }`}
                        >
                          {p.stock}
                        </span>
                        <button
                          onClick={() => onUpdateStock(p.id, 1)}
                          className="w-6 h-6 bg-white text-slate-800 font-black rounded-lg shadow-xs hover:bg-slate-200 flex items-center justify-center text-xs"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteProduct(p.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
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

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div 
          onClick={() => setShowModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scroll my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-[#0A2540]">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Product Name"
                  required
                  className="bill-input font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="bill-input font-bold"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Initial Stock Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="Quantity"
                    required
                    className="bill-input font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={mrp}
                    onChange={(e) => setMrp(e.target.value)}
                    placeholder="0"
                    required
                    className="bill-input font-bold text-amber-600"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0"
                    required
                    className="bill-input font-bold text-[#0B5ED7]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#0B5ED7] hover:bg-blue-700 text-white font-black rounded-xl text-xs uppercase shadow-md shadow-blue-600/30"
                >
                  Save Stock Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
