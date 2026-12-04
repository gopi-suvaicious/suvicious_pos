import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, ArrowRight, PackageCheck } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, Modal, PageHeader } from '../components/ui';
import { PurchaseOrderItem, PurchaseOrderStatus } from '../types/pos';
import { formatCurrency, formatDateTime } from '../utils/format';

const NEXT_STEP: Partial<Record<PurchaseOrderStatus, { next: PurchaseOrderStatus; label: string }>> = {
  Draft: { next: 'Pending Approval', label: 'Submit for Approval' },
  'Pending Approval': { next: 'Approved', label: 'Approve PO' },
  Approved: { next: 'Received', label: 'Mark Goods Received' },
  Received: { next: 'Completed', label: 'Complete & Close' },
};

export const PurchasingPage: React.FC = () => {
  const { state, createPurchaseOrder, advancePurchaseOrderStatus } = usePos();
  const sym = state.settings.currencySymbol;

  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(state.suppliers[0]?.id || '');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<PurchaseOrderItem[]>([]);

  const openCreatePo = () => {
    const firstInv = state.inventory[0];
    setSupplierId(state.suppliers[0]?.id || '');
    setNotes('');
    setLines(
      firstInv
        ? [
            {
              itemId: firstInv.id,
              itemName: firstInv.name,
              quantity: 10,
              unit: firstInv.unit,
              purchasePrice: firstInv.purchasePrice,
              taxPercent: 5,
              total: Number((10 * firstInv.purchasePrice * 1.05).toFixed(2)),
            },
          ]
        : []
    );
    setModalOpen(true);
  };

  const addLine = () => {
    const inv = state.inventory[0];
    if (!inv) return;
    setLines((prev) => [
      ...prev,
      {
        itemId: inv.id,
        itemName: inv.name,
        quantity: 5,
        unit: inv.unit,
        purchasePrice: inv.purchasePrice,
        taxPercent: 5,
        total: Number((5 * inv.purchasePrice * 1.05).toFixed(2)),
      },
    ]);
  };

  const updateLine = (idx: number, patch: Partial<PurchaseOrderItem>) => {
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        const merged = { ...l, ...patch };
        if (patch.itemId) {
          const inv = state.inventory.find((x) => x.id === patch.itemId);
          if (inv) {
            merged.itemName = inv.name;
            merged.unit = inv.unit;
            merged.purchasePrice = inv.purchasePrice;
          }
        }
        const sub = merged.quantity * merged.purchasePrice;
        merged.total = Number((sub + (sub * merged.taxPercent) / 100).toFixed(2));
        return merged;
      })
    );
  };

  const poSubtotal = lines.reduce((a, b) => a + b.quantity * b.purchasePrice, 0);
  const poTax = lines.reduce(
    (a, b) => a + (b.quantity * b.purchasePrice * b.taxPercent) / 100,
    0
  );
  const poGrandTotal = poSubtotal + poTax;

  const handleSavePo = (status: PurchaseOrderStatus) => {
    const sup = state.suppliers.find((s) => s.id === supplierId);
    if (!sup || lines.length === 0) return;
    createPurchaseOrder({
      supplierId: sup.id,
      supplierName: sup.name,
      date: new Date().toISOString(),
      status,
      items: lines,
      subtotal: Number(poSubtotal.toFixed(2)),
      taxTotal: Number(poTax.toFixed(2)),
      grandTotal: Number(poGrandTotal.toFixed(2)),
      notes,
    });
    setModalOpen(false);
  };

  const statusBadge = (s: PurchaseOrderStatus) => {
    const map: Record<PurchaseOrderStatus, 'neutral' | 'warning' | 'info' | 'caramel' | 'success'> = {
      Draft: 'neutral',
      'Pending Approval': 'warning',
      Approved: 'info',
      Received: 'caramel',
      Completed: 'success',
    };
    return <Badge variant={map[s]}>{s}</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Management"
        description="Draft → Pending Approval → Approved → Received → Completed. Receiving goods updates inventory stock automatically."
        actions={
          <button
            onClick={openCreatePo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Purchase Order
          </button>
        }
      />

      {/* PO List */}
      <div className="space-y-4">
        {state.purchaseOrders.map((po) => {
          const step = NEXT_STEP[po.status];
          return (
            <div
              key={po.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-bold text-slate-900">{po.poNumber}</span>
                    {statusBadge(po.status)}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Supplier: <span className="font-semibold text-slate-700">{po.supplierName}</span> •{' '}
                    {formatDateTime(po.date)}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">Grand Total</div>
                    <div className="text-base font-bold text-slate-900">
                      {formatCurrency(po.grandTotal, sym)}
                    </div>
                  </div>
                  {step && (
                    <button
                      onClick={() => advancePurchaseOrderStatus(po.id, step.next)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
                    >
                      {step.next === 'Received' ? (
                        <PackageCheck className="w-4 h-4" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )}
                      {step.label}
                    </button>
                  )}
                  {po.status === 'Completed' && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Completed
                    </span>
                  )}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Ingredient</th>
                      <th className="px-3 py-2 font-semibold">Qty</th>
                      <th className="px-3 py-2 font-semibold">Rate</th>
                      <th className="px-3 py-2 font-semibold">Tax</th>
                      <th className="px-3 py-2 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {po.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-medium text-slate-800">{it.itemName}</td>
                        <td className="px-3 py-2">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="px-3 py-2">{formatCurrency(it.purchasePrice, sym)}</td>
                        <td className="px-3 py-2">{it.taxPercent}%</td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {formatCurrency(it.total, sym)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Purchase Order Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Purchase Order"
        size="lg"
        footer={
          <>
            <button
              onClick={() => handleSavePo('Draft')}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              Save as Draft
            </button>
            <button
              onClick={() => handleSavePo('Pending Approval')}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Submit Purchase Order
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Select Supplier</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              >
                {state.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Delivery Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Deliver before 9 AM"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-700">Order Line Items</span>
              <button
                type="button"
                onClick={addLine}
                className="px-2.5 py-1 rounded-lg bg-[#FDF6EE] text-[#9E5316] font-semibold"
              >
                + Add Item
              </button>
            </div>
            <div className="space-y-2">
              {lines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={line.itemId}
                    onChange={(e) => updateLine(idx, { itemId: e.target.value })}
                    className="col-span-5 px-2.5 py-2 rounded-xl border border-slate-200"
                  >
                    {state.inventory.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.name} ({inv.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                    className="col-span-2 px-2 py-2 rounded-xl border border-slate-200"
                    placeholder="Qty"
                  />
                  <input
                    type="number"
                    min={0}
                    value={line.purchasePrice}
                    onChange={(e) => updateLine(idx, { purchasePrice: Number(e.target.value) })}
                    className="col-span-2 px-2 py-2 rounded-xl border border-slate-200"
                    placeholder="Price"
                  />
                  <input
                    type="number"
                    min={0}
                    value={line.taxPercent}
                    onChange={(e) => updateLine(idx, { taxPercent: Number(e.target.value) })}
                    className="col-span-2 px-2 py-2 rounded-xl border border-slate-200"
                    placeholder="Tax %"
                  />
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 p-2 text-rose-600 hover:bg-rose-50 rounded-lg flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1 text-right">
            <div className="text-slate-600">Subtotal: {formatCurrency(poSubtotal, sym)}</div>
            <div className="text-slate-600">GST Tax: {formatCurrency(poTax, sym)}</div>
            <div className="text-sm font-bold text-slate-900">
              Grand Total: {formatCurrency(poGrandTotal, sym)}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
