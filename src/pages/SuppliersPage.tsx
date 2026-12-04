import React, { useState } from 'react';
import { Plus, Phone, Mail, MapPin, Edit2, Trash2, IndianRupee, History } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, Modal, PageHeader } from '../components/ui';
import { Supplier } from '../types/pos';
import { formatCurrency, formatDateTime } from '../utils/format';

export const SuppliersPage: React.FC = () => {
  const { state, saveSupplier, deleteSupplier, recordSupplierPayment } = usePos();
  const sym = state.settings.currencySymbol;

  const [modalOpen, setModalOpen] = useState(false);
  const [historySupplier, setHistorySupplier] = useState<Supplier | null>(null);
  const [paySupplier, setPaySupplier] = useState<Supplier | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const [form, setForm] = useState<Omit<Supplier, 'id'> & { id?: string }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    gstin: '',
    address: '',
    outstandingBalance: 0,
  });

  const openAdd = () => {
    setForm({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      gstin: '',
      address: '',
      outstandingBalance: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setForm({ ...s });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier Management"
        description="Manage vendor contacts, GSTINs, purchase history, and outstanding balances."
        actions={
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Supplier
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.suppliers.map((sup) => {
          const poCount = state.purchaseOrders.filter((p) => p.supplierId === sup.id).length;
          return (
            <div
              key={sup.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{sup.name}</h3>
                    <div className="text-xs text-slate-500">Contact: {sup.contactPerson}</div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(sup)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(sup)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {sup.phone}
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {sup.email}
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    {sup.address}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 pt-1">
                    GSTIN: {sup.gstin}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Outstanding Payable</span>
                  <span
                    className={`font-bold text-sm ${
                      sup.outstandingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {formatCurrency(sup.outstandingBalance, sym)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setHistorySupplier(sup)}
                    className="flex-1 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1"
                  >
                    <History className="w-3.5 h-3.5" />
                    PO History ({poCount})
                  </button>
                  {sup.outstandingBalance > 0 && (
                    <button
                      onClick={() => {
                        setPaySupplier(sup);
                        setPayAmount(sup.outstandingBalance);
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      Settle Due
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Supplier Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Supplier' : 'Add Supplier'}
        size="md"
        footer={
          <>
            <button
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!form.name.trim()) return;
                saveSupplier(form);
                setModalOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Supplier
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Supplier Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Contact Person</label>
            <input
              type="text"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Mobile Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">GSTIN</label>
            <input
              type="text"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Opening Balance ({sym})
            </label>
            <input
              type="number"
              value={form.outstandingBalance}
              onChange={(e) => setForm({ ...form, outstandingBalance: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>
      </Modal>

      {/* Supplier PO History Modal */}
      <Modal
        open={Boolean(historySupplier)}
        onClose={() => setHistorySupplier(null)}
        title={`Purchase History — ${historySupplier?.name || ''}`}
        size="md"
      >
        <div className="space-y-3 text-xs">
          {state.purchaseOrders
            .filter((p) => p.supplierId === historySupplier?.id)
            .map((po) => (
              <div
                key={po.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50"
              >
                <div>
                  <div className="font-bold text-slate-900">{po.poNumber}</div>
                  <div className="text-slate-500">{formatDateTime(po.date)}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-slate-900">
                    {formatCurrency(po.grandTotal, sym)}
                  </div>
                  <Badge variant="caramel">{po.status}</Badge>
                </div>
              </div>
            ))}
        </div>
      </Modal>

      {/* Record Supplier Payment */}
      <Modal
        open={Boolean(paySupplier)}
        onClose={() => setPaySupplier(null)}
        title={`Record Payment — ${paySupplier?.name || ''}`}
        size="sm"
        footer={
          <>
            <button
              onClick={() => setPaySupplier(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (paySupplier && payAmount > 0) {
                  recordSupplierPayment(paySupplier.id, payAmount);
                }
                setPaySupplier(null);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Record Payment
            </button>
          </>
        }
      >
        <div className="text-xs space-y-2">
          <label className="font-semibold text-slate-700 block">Payment Amount ({sym})</label>
          <input
            type="number"
            min={1}
            value={payAmount}
            onChange={(e) => setPayAmount(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSupplier(deleteTarget.id);
        }}
        title="Delete Supplier?"
        message={`Remove "${deleteTarget?.name}" from supplier directory?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
