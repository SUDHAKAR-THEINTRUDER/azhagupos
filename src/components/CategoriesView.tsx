import React, { useState } from 'react';
import { Layers, Plus, Trash2, Edit, X, Search } from 'lucide-react';
import { matchesSearch } from '../utils/searchUtils';

interface CategoriesViewProps {
  categories: string[];
  onAddCategory: (name: string) => void;
  onEditCategory?: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');

  const filteredCategories = categories.filter((c) => matchesSearch(c, searchTerm));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory(newCatName.trim());
    setNewCatName('');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editCatName.trim()) return;
    if (onEditCategory) {
      onEditCategory(editingCat, editCatName.trim());
    }
    setEditingCat(null);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div className="panel-surface p-6 sm:p-8 rounded-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-black text-[#0A2540] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0B5ED7]" /> Categories
          </h2>
          <span className="text-xs font-bold text-slate-400">
            Total {categories.length} Categories
          </span>
        </div>

        {/* Search & Filter Categories */}
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search categories..."
            className="bill-input !pl-9 w-full font-semibold text-xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Add Category Form */}
        <form onSubmit={handleSubmit} className="flex gap-3">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New Category Name..."
            className="bill-input flex-1 font-bold"
          />
          <button
            type="submit"
            className="bg-[#0B5ED7] hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>

        {/* Categories List */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          {filteredCategories.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs font-semibold italic">
              {searchTerm ? `No categories found matching "${searchTerm}".` : 'No categories created yet.'}
            </div>
          ) : (
            filteredCategories.map((c) => (
              <div
                key={c}
                className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 hover:bg-white hover:shadow-xs transition-all"
              >
                <span className="font-extrabold text-xs text-[#0A2540] uppercase tracking-wider">
                  {c}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingCat(c);
                      setEditCatName(c);
                    }}
                    className="text-slate-400 hover:text-blue-600 p-1 transition-colors"
                    title="Edit Category"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteCategory(c)}
                    className="text-slate-400 hover:text-red-500 p-1 transition-colors"
                    title="Delete Category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Category Modal */}
      {editingCat && (
        <div
          onClick={() => setEditingCat(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-[#0A2540]">Edit Category Name</h3>
              <button onClick={() => setEditingCat(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  value={editCatName}
                  onChange={(e) => setEditCatName(e.target.value)}
                  className="bill-input font-bold"
                  required
                />
              </div>

              <div className="pt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#0B5ED7] hover:bg-blue-700 text-white font-bold text-xs uppercase shadow-md"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
