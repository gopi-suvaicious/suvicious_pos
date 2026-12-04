import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  AlertTriangle,
  Calendar,
  ArrowDownToLine,
  ArrowUpFromLine,
  Sliders,
  ArrowLeftRight,
  Trash2,
  Edit2,
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, Modal, PageHeader } from '../components/ui';
import { InventoryItem, StockMovementType } from '../types/pos';
import { formatCurrency, formatDateTime } from '../utils/format';

type InvTab =
  | 'overview'
  | 'items'
  | 'inward'
  | 'outward'
  | 'adjustments'
  | 'transfers'
  | 'wastage'
  | 'expiry'
  | 'low_stock'
  | 'history';

const TABS: { id: InvTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'items', label: 'Stock Items' },
  { id: 'inward', label: 'Stock Inward' },
  { id: 'outward', label: 'Stock Outward' },
  { id: 'adjustments', label: 'Adjustments' },
  { id: 'transfers', label: 'Transfers' },
  { id: 'wastage', label: 'Wastage' },
  { id: 'expiry', label: 'Expiry Tracking' },
  { id: 'low_stock', label: 'Low Stock Alerts' },
  { id: 'history', label: 'Stock History' },
];

export const InventoryPage: React.FC = () => {
  const { state, saveInventoryItem, deleteInventoryItem, recordStockMovement } = usePos();
  const sym = state.settings.currencySymbol;

  const [activeTab, setActiveTab] = useState<InvTab>('overview');
  const [search, setSearch] = useState('');
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const [itemForm, setItemForm] = useState<Omit<InventoryItem, 'id'> & { id?: string }>({
    name: '',
    sku: '',
    category: 'Dairy',
    availableQty: 10,
    unit: 'kg',
    minStock: 5,
    purchasePrice: 200,
    expiryDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    batchNo: 'B-401',
  });

  // Quick Stock Movement form (reused for inward, outward, adjustments, transfers, wastage)
  const [movItemId, setMovItemId] = useState(state.inventory[0]?.id || '');
  const [movQty, setMovQty] = useState(2);
  const [movReason, setMovReason] = useState('');

  const lowStockItems = useMemo(
    () => state.inventory.filter((i) => i.availableQty <= i.minStock),
    [state.inventory]
  );

  const expiringSoon = useMemo(() => {
    const cutoff = Date.now() + 7 * 86400000;
    return state.inventory.filter((i) => new Date(i.expiryDate).getTime() <= cutoff);
  }, [state.inventory]);

  const totalInventoryValue = useMemo(
    () => state.inventory.reduce((acc, i) => acc + i.availableQty * i.purchasePrice, 0),
    [state.inventory]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.inventory;
    return state.inventory.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q)
    );
  }, [state.inventory, search]);

  const stockStatusBadge = (item: InventoryItem) => {
    if (item.availableQty <= 0) return <Badge variant="danger">Out of Stock</Badge>;
    if (item.availableQty <= item.minStock) return <Badge variant="warning">Low Stock</Badge>;
    return <Badge variant="success">Healthy</Badge>;
  };

  const openAddItem = () => {
    setItemForm({
      name: '',
      sku: `ING-${Math.floor(100 + Math.random() * 900)}`,
      category: 'Produce',
      availableQty: 10,
      unit: 'kg',
      minStock: 4,
      purchasePrice: 120,
      expiryDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      batchNo: `B-${Math.floor(300 + Math.random() * 600)}`,
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item: InventoryItem) => {
    setItemForm({ ...item });
    setItemModalOpen(true);
  };

  const submitMovement = (type: StockMovementType, defaultReason: string) => {
    if (!movItemId || movQty <= 0) return;
    recordStockMovement(movItemId, type, movQty, movReason.trim() || defaultReason);
    setMovQty(1);
    setMovReason('');
  };

  const movementTabMap: Partial<Record<InvTab, { type: StockMovementType; title: string; defaultReason: string }>> = {
    inward: { type: 'inward', title: 'Record Stock Inward', defaultReason: 'Direct purchase inward' },
    outward: { type: 'outward', title: 'Record Stock Outward', defaultReason: 'Kitchen daily issue' },
    adjustments: { type: 'adjustment', title: 'Stock Reconciliation / Adjustment', defaultReason: 'Physical audit variance' },
    transfers: { type: 'transfer', title: 'Inter-Outlet Stock Transfer', defaultReason: 'Transferred to Koramangala outlet' },
    wastage: { type: 'wastage', title: 'Record Spoilage & Wastage', defaultReason: 'Prep spoilage / expired' },
  };

  const movTabConfig = movementTabMap[activeTab];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Management"
        description="Real-time raw material stock, recipe auto-deductions, wastage, expiry & movement ledger."
        actions={
          <button
            onClick={openAddItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Ingredient
          </button>
        }
      />

      {/* Sub-module Navigation Pills */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-[#26190B] text-[#D6883B]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
            {t.id === 'low_stock' && lowStockItems.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
                {lowStockItems.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Overview KPIs */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
              <div className="text-xs text-slate-500">Total Stock Value</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(totalInventoryValue, sym)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Across {state.inventory.length} tracked SKUs
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
              <div className="text-xs text-slate-500">Low Stock Alerts</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{lowStockItems.length}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Below minimum par threshold</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
              <div className="text-xs text-slate-500">Expiring Within 7 Days</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{expiringSoon.length}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Perishable batches</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
              <div className="text-xs text-slate-500">Deduction Policy</div>
              <div className="text-lg font-bold text-[#9E5316] mt-1 capitalize">
                {state.settings.inventoryDeductionPolicy.replace('_', ' ')}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Configured in Settings</div>
            </div>
          </div>

          {/* Quick Actions Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { tab: 'inward' as InvTab, label: 'Stock Inward', icon: ArrowDownToLine },
              { tab: 'outward' as InvTab, label: 'Stock Outward', icon: ArrowUpFromLine },
              { tab: 'adjustments' as InvTab, label: 'Adjustments', icon: Sliders },
              { tab: 'transfers' as InvTab, label: 'Transfers', icon: ArrowLeftRight },
            ].map((q) => {
              const Icon = q.icon;
              return (
                <button
                  key={q.tab}
                  onClick={() => setActiveTab(q.tab)}
                  className="bg-white hover:border-[#D6883B] border border-slate-200 rounded-2xl p-4 flex items-center gap-3 text-xs font-semibold text-slate-800 shadow-sm transition"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#FDF6EE] text-[#9E5316] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  {q.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Movement Form Tabs (Inward / Outward / Adjustment / Transfer / Wastage) */}
      {movTabConfig && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">{movTabConfig.title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Ingredient</label>
              <select
                value={movItemId}
                onChange={(e) => setMovItemId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              >
                {state.inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.availableQty} {i.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Quantity</label>
              <input
                type="number"
                min={0.1}
                step="0.1"
                value={movQty}
                onChange={(e) => setMovQty(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Reason / Notes</label>
              <input
                type="text"
                value={movReason}
                onChange={(e) => setMovReason(e.target.value)}
                placeholder={movTabConfig.defaultReason}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <button
              onClick={() => submitMovement(movTabConfig.type, movTabConfig.defaultReason)}
              className="py-2.5 px-4 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white font-semibold"
            >
              Record {movTabConfig.type}
            </button>
          </div>
        </div>
      )}

      {/* Stock Items / Low Stock / Expiry Table */}
      {(activeTab === 'overview' ||
        activeTab === 'items' ||
        activeTab === 'low_stock' ||
        activeTab === 'expiry') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-900">
              {activeTab === 'low_stock'
                ? 'Low Stock Ingredients'
                : activeTab === 'expiry'
                ? 'Expiring Soon (≤ 7 Days)'
                : 'Stock Items'}
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or ingredient..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ingredient</th>
                  <th className="px-4 py-3 font-semibold">SKU</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Available</th>
                  <th className="px-4 py-3 font-semibold">Min Stock</th>
                  <th className="px-4 py-3 font-semibold">Purchase Rate</th>
                  <th className="px-4 py-3 font-semibold">Expiry Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeTab === 'low_stock'
                  ? lowStockItems
                  : activeTab === 'expiry'
                  ? expiringSoon
                  : filteredItems
                ).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{item.name}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{item.sku}</td>
                    <td className="px-4 py-3 text-slate-600">{item.category}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {item.availableQty} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {item.minStock} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatCurrency(item.purchasePrice, sym)}/{item.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {item.expiryDate}
                      </span>
                    </td>
                    <td className="px-4 py-3">{stockStatusBadge(item)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => openEditItem(item)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Movement History Ledger */}
      {(activeTab === 'history' || Boolean(movTabConfig)) && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Stock Movement Ledger</h3>
            <span className="text-xs text-slate-400">{state.stockMovements.length} entries</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Ingredient</th>
                  <th className="px-4 py-3 font-semibold">Movement</th>
                  <th className="px-4 py-3 font-semibold">Quantity</th>
                  <th className="px-4 py-3 font-semibold">Reason / Ref</th>
                  <th className="px-4 py-3 font-semibold">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.stockMovements.slice(0, 30).map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDateTime(m.date)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{m.itemName}</td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant={
                          m.type === 'inward'
                            ? 'success'
                            : m.type === 'wastage'
                            ? 'danger'
                            : m.type === 'sale_deduction'
                            ? 'caramel'
                            : 'info'
                        }
                      >
                        {m.type.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-bold">
                      {m.type === 'inward' ? '+' : '-'}
                      {m.quantity} {m.unit}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{m.reason}</td>
                    <td className="px-4 py-2.5 text-slate-500">{m.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Inventory Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={itemForm.id ? 'Edit Inventory Item' : 'Add Inventory Item'}
        size="md"
        footer={
          <>
            <button
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!itemForm.name.trim()) return;
                saveInventoryItem(itemForm);
                setItemModalOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Ingredient
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Ingredient Name</label>
            <input
              type="text"
              value={itemForm.name}
              onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">SKU</label>
            <input
              type="text"
              value={itemForm.sku}
              onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Category</label>
            <input
              type="text"
              value={itemForm.category}
              onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Unit</label>
            <select
              value={itemForm.unit}
              onChange={(e) =>
                setItemForm({ ...itemForm, unit: e.target.value as InventoryItem['unit'] })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="L">L</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
              <option value="pack">pack</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Available Qty</label>
            <input
              type="number"
              step="0.1"
              value={itemForm.availableQty}
              onChange={(e) => setItemForm({ ...itemForm, availableQty: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Minimum Stock</label>
            <input
              type="number"
              step="0.1"
              value={itemForm.minStock}
              onChange={(e) => setItemForm({ ...itemForm, minStock: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Purchase Price ({sym}/{itemForm.unit})
            </label>
            <input
              type="number"
              value={itemForm.purchasePrice}
              onChange={(e) => setItemForm({ ...itemForm, purchasePrice: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Expiry Date</label>
            <input
              type="date"
              value={itemForm.expiryDate}
              onChange={(e) => setItemForm({ ...itemForm, expiryDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteInventoryItem(deleteTarget.id);
        }}
        title="Delete Ingredient?"
        message={`Delete "${deleteTarget?.name}" from inventory?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
