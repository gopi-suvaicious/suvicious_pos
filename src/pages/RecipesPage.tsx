import React, { useState } from 'react';
import { Plus, Trash2, Edit2, ChefHat } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, Modal, PageHeader } from '../components/ui';
import { Recipe, RecipeIngredient } from '../types/pos';
import { calculateRecipeCost, formatCurrency } from '../utils/format';

export const RecipesPage: React.FC = () => {
  const { state, saveRecipe, deleteRecipe } = usePos();
  const sym = state.settings.currencySymbol;

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Recipe | null>(null);

  const [form, setForm] = useState<Omit<Recipe, 'id'> & { id?: string }>({
    name: '',
    productId: state.products[0]?.id || '',
    yieldQty: 1,
    prepCost: 15,
    instructions: '',
    ingredients: [],
  });

  const openAdd = () => {
    setForm({
      name: '',
      productId: state.products[0]?.id || '',
      yieldQty: 1,
      prepCost: 15,
      instructions: '',
      ingredients: state.inventory[0]
        ? [{ itemId: state.inventory[0].id, quantity: 100, unit: 'g' }]
        : [],
    });
    setModalOpen(true);
  };

  const openEdit = (r: Recipe) => {
    setForm({ ...r, ingredients: r.ingredients.map((i) => ({ ...i })) });
    setModalOpen(true);
  };

  const addIngredientRow = () => {
    const firstInv = state.inventory[0];
    if (!firstInv) return;
    setForm((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        { itemId: firstInv.id, quantity: 50, unit: firstInv.unit === 'pcs' ? 'pcs' : 'g' },
      ],
    }));
  };

  const updateIngredientRow = (idx: number, patch: Partial<RecipeIngredient>) => {
    setForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing, i) => (i === idx ? { ...ing, ...patch } : ing)),
    }));
  };

  const removeIngredientRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = () => {
    if (!form.name.trim()) return;
    saveRecipe(form);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recipe Management"
        description="Standardize dish recipes, map inventory ingredients, and control food portions."
        actions={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Recipe
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.recipes.map((recipe) => {
          const linkedProduct = state.products.find((p) => p.id === recipe.productId);
          const cost = calculateRecipeCost(recipe, state.inventory);

          return (
            <div
              key={recipe.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FDF6EE] text-[#9E5316] flex items-center justify-center shrink-0">
                      <ChefHat className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{recipe.name}</h3>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Linked Product:{' '}
                        <span className="font-semibold text-slate-700">
                          {linkedProduct?.name || 'Unlinked'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(recipe)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(recipe)}
                      className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge variant="neutral">Yield: {recipe.yieldQty} portion(s)</Badge>
                  <Badge variant="caramel">
                    Ingredient Cost: {formatCurrency(cost.ingredientCost, sym)}
                  </Badge>
                  <Badge variant="info">Total Cost: {formatCurrency(cost.totalCost, sym)}</Badge>
                </div>

                <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Ingredient</th>
                        <th className="px-3 py-2 font-semibold">Qty</th>
                        <th className="px-3 py-2 font-semibold text-right">Stock Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recipe.ingredients.map((ing, i) => {
                        const inv = state.inventory.find((x) => x.id === ing.itemId);
                        return (
                          <tr key={i}>
                            <td className="px-3 py-2 font-medium text-slate-800">
                              {inv?.name || 'Unknown'}
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {ing.quantity} {ing.unit}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-500">
                              {inv ? `${formatCurrency(inv.purchasePrice, sym)}/${inv.unit}` : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {recipe.instructions && (
                  <p className="mt-3 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="font-semibold text-slate-800">Prep Steps: </span>
                    {recipe.instructions}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Recipe Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Recipe' : 'Create Recipe'}
        size="lg"
        footer={
          <>
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Recipe
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Recipe Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Signature Paneer Masala"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Linked Catalogue Product
              </label>
              <select
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              >
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatCurrency(p.price, sym)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Yield Quantity</label>
              <input
                type="number"
                min={1}
                value={form.yieldQty}
                onChange={(e) => setForm({ ...form, yieldQty: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Preparation / Overhead Cost ({sym})
              </label>
              <input
                type="number"
                min={0}
                value={form.prepCost}
                onChange={(e) => setForm({ ...form, prepCost: Math.max(0, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          {/* Dynamic Ingredient Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-700">Ingredients & Quantities</label>
              <button
                type="button"
                onClick={addIngredientRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF6EE] text-[#9E5316] font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Ingredient
              </button>
            </div>
            <div className="space-y-2">
              {form.ingredients.map((ing, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={ing.itemId}
                    onChange={(e) => updateIngredientRow(idx, { itemId: e.target.value })}
                    className="col-span-6 px-2.5 py-2 rounded-xl border border-slate-200"
                  >
                    {state.inventory.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.name} ({inv.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0.1}
                    step="0.1"
                    value={ing.quantity}
                    onChange={(e) =>
                      updateIngredientRow(idx, { quantity: Number(e.target.value) })
                    }
                    className="col-span-3 px-2.5 py-2 rounded-xl border border-slate-200"
                  />
                  <select
                    value={ing.unit}
                    onChange={(e) => updateIngredientRow(idx, { unit: e.target.value })}
                    className="col-span-2 px-2 py-2 rounded-xl border border-slate-200"
                  >
                    <option value="g">g</option>
                    <option value="kg">kg</option>
                    <option value="ml">ml</option>
                    <option value="L">L</option>
                    <option value="pcs">pcs</option>
                    <option value="pack">pack</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeIngredientRow(idx)}
                    className="col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Preparation Instructions
            </label>
            <textarea
              rows={3}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteRecipe(deleteTarget.id);
        }}
        title="Delete Recipe?"
        message={`Delete recipe "${deleteTarget?.name}"? The linked product will no longer auto-deduct inventory.`}
        confirmLabel="Delete"
      />
    </div>
  );
};
