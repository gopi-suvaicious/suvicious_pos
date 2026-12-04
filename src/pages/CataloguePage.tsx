import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Edit2,
  Trash2,
  Upload,
  Link2,
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, FoodTypeIndicator, Modal, PageHeader } from '../components/ui';
import { FoodType, Product } from '../types/pos';
import { formatCurrency } from '../utils/format';

export const CataloguePage: React.FC = () => {
  const { state, saveProduct, deleteProduct } = usePos();
  const sym = state.settings.currencySymbol;

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [form, setForm] = useState<Omit<Product, 'id'> & { id?: string }>({
    sku: '',
    name: '',
    category: 'Main Course',
    price: 250,
    gstRate: 5,
    foodType: 'veg',
    available: true,
    image: state.products[0]?.image || '',
    recipeId: '',
    prepTimeMins: 15,
    description: '',
  });

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(state.products.map((p) => p.category)))],
    [state.products]
  );

  const filtered = useMemo(() => {
    return state.products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (
        search.trim() &&
        !p.name.toLowerCase().includes(search.toLowerCase()) &&
        !p.sku.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.products, catFilter, search]);

  const openAdd = () => {
    setForm({
      sku: `MENU-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'Main Course',
      price: 295,
      gstRate: state.settings.defaultGstRate,
      foodType: 'veg',
      available: true,
      image: state.products[0]?.image || '',
      recipeId: '',
      prepTimeMins: 15,
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({ ...p, recipeId: p.recipeId || '' });
    setModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    saveProduct({
      ...form,
      recipeId: form.recipeId || undefined,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Catalogue"
        description="Manage dishes, categories, pricing, GST slabs, availability, and recipe links."
        actions={
          <>
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg ${
                  viewMode === 'grid' ? 'bg-[#FDF6EE] text-[#9E5316]' : 'text-slate-500'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg ${
                  viewMode === 'table' ? 'bg-[#FDF6EE] text-[#9E5316]' : 'text-slate-500'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                catFilter === cat
                  ? 'bg-[#26190B] text-[#D6883B]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search catalogue..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#9E5316]"
          />
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p) => {
            const linkedRecipe = state.recipes.find(
              (r) => r.id === p.recipeId || r.productId === p.id
            );
            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-36 bg-slate-100">
                    <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                    <div className="absolute top-2.5 left-2.5 bg-white/95 p-1 rounded-md shadow-sm">
                      <FoodTypeIndicator type={p.foodType} />
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <Badge variant={p.available ? 'success' : 'danger'}>
                        {p.available ? 'Available' : 'Unavailable'}
                      </Badge>
                    </div>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-[11px] text-slate-400 font-mono">{p.sku}</div>
                    <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                    <div className="text-xs text-slate-500">
                      {p.category} • GST {p.gstRate}%
                    </div>
                    {linkedRecipe ? (
                      <div className="inline-flex items-center gap-1 text-[11px] text-[#9E5316] font-medium pt-1">
                        <Link2 className="w-3 h-3" />
                        Recipe: {linkedRecipe.name}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 pt-1">No recipe mapped</div>
                    )}
                  </div>
                </div>
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-base font-bold text-slate-900">
                    {formatCurrency(p.price, sym)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">SKU</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">GST</th>
                  <th className="px-4 py-3 font-semibold">Recipe Mapped</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const rec = state.recipes.find(
                    (r) => r.id === p.recipeId || r.productId === p.id
                  );
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                          />
                          <FoodTypeIndicator type={p.foodType} />
                          <span className="font-semibold text-slate-900">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">{p.sku}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {formatCurrency(p.price, sym)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.gstRate}%</td>
                      <td className="px-4 py-3">
                        {rec ? (
                          <Badge variant="caramel">{rec.name}</Badge>
                        ) : (
                          <span className="text-slate-400">Unmapped</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.available ? 'success' : 'danger'}>
                          {p.available ? 'Available' : 'Unavailable'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(p)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Product Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Menu Product' : 'Add Menu Product'}
        size="md"
        footer={
          <>
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Product
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="sm:col-span-2 flex items-center gap-4">
            <img
              src={form.image}
              alt="Preview"
              className="w-20 h-16 rounded-xl object-cover border border-slate-200"
            />
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer font-semibold text-slate-700">
              <Upload className="w-4 h-4" />
              Upload Product Image
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Product Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Truffle Mushroom Risotto"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">SKU Code</label>
            <input
              type="text"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Category</label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Food Type</label>
            <select
              value={form.foodType}
              onChange={(e) => setForm({ ...form, foodType: e.target.value as FoodType })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="veg">Veg</option>
              <option value="non-veg">Non-Veg</option>
              <option value="egg">Egg</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Selling Price ({sym})
            </label>
            <input
              type="number"
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">GST Slab (%)</label>
            <select
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value={0}>0% (Exempt)</option>
              <option value={5}>5% (Standard Restaurant)</option>
              <option value={12}>12%</option>
              <option value={18}>18%</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Recipe Mapping</label>
            <select
              value={form.recipeId || ''}
              onChange={(e) => setForm({ ...form, recipeId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="">— No Recipe Mapped —</option>
              {state.recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-5">
            <input
              id="availCheck"
              type="checkbox"
              checked={form.available}
              onChange={(e) => setForm({ ...form, available: e.target.checked })}
              className="accent-[#9E5316] w-4 h-4"
            />
            <label htmlFor="availCheck" className="font-semibold text-slate-700">
              Available on POS Menu
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteProduct(deleteTarget.id);
        }}
        title="Delete Product?"
        message={`Remove "${deleteTarget?.name}" from the POS menu catalogue?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
