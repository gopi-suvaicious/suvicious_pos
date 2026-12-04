import React, { useMemo, useState } from 'react';
import { Plus, Receipt, Upload, Edit2, Trash2, Paperclip } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, Modal, PageHeader } from '../components/ui';
import { Expense } from '../types/pos';
import { formatCurrency } from '../utils/format';

const CATEGORIES: Expense['category'][] = [
  'Ingredients',
  'Utilities',
  'Rent',
  'Staff Welfare',
  'Maintenance',
  'Marketing',
  'Packaging',
  'Other',
];

export const ExpensesPage: React.FC = () => {
  const { state, saveExpense, deleteExpense } = usePos();
  const sym = state.settings.currencySymbol;

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const [form, setForm] = useState<Omit<Expense, 'id'> & { id?: string }>({
    category: 'Utilities',
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'UPI',
    notes: '',
    receiptName: '',
    receiptDataUrl: '',
  });

  const totalExpenses = useMemo(
    () => state.expenses.reduce((a, b) => a + b.amount, 0),
    [state.expenses]
  );

  const categoryTrend = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of state.expenses) {
      map[e.category] = (map[e.category] || 0) + e.amount;
    }
    return Object.entries(map).map(([category, amount]) => ({ category, amount }));
  }, [state.expenses]);

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        receiptName: file.name,
        receiptDataUrl: typeof reader.result === 'string' ? reader.result : '',
      }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Tracking"
        description="Log operating overheads, utilities, packaging, and attach vendor receipts."
        actions={
          <button
            onClick={() => {
              setForm({
                category: 'Utilities',
                description: '',
                amount: 0,
                date: new Date().toISOString().split('T')[0],
                paymentMethod: 'UPI',
                notes: '',
                receiptName: '',
                receiptDataUrl: '',
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Record Expense
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Recorded Expenses</span>
              <Receipt className="w-4 h-4 text-[#9E5316]" />
            </div>
            <div className="text-3xl font-bold text-slate-900 mt-2">
              {formatCurrency(totalExpenses, sym)}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Across {state.expenses.length} vouchers
            </div>
          </div>
          <div className="mt-6 space-y-2">
            {categoryTrend.map((c) => (
              <div key={c.category} className="flex justify-between text-xs">
                <span className="text-slate-600">{c.category}</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(c.amount, sym)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            Expense Breakdown by Category
          </h3>
          <p className="text-xs text-slate-500 mb-4">Operating expenditure distribution</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(v: number) => formatCurrency(v, sym)} />
                <Bar dataKey="amount" fill="#9E5316" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Expense Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Description</th>
                <th className="px-4 py-3 font-semibold">Payment Method</th>
                <th className="px-4 py-3 font-semibold">Receipt</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{exp.date}</td>
                  <td className="px-4 py-3">
                    <Badge variant="caramel">{exp.category}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{exp.description}</div>
                    {exp.notes && <div className="text-[11px] text-slate-400">{exp.notes}</div>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{exp.paymentMethod}</td>
                  <td className="px-4 py-3">
                    {exp.receiptName ? (
                      <span className="inline-flex items-center gap-1 text-[#9E5316] font-medium">
                        <Paperclip className="w-3.5 h-3.5" />
                        {exp.receiptName}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatCurrency(exp.amount, sym)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        onClick={() => {
                          setForm({ ...exp });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(exp)}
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

      {/* Add/Edit Expense Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Expense' : 'Record Expense'}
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
                if (!form.description.trim() || form.amount <= 0) return;
                saveExpense(form);
                setModalOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Expense
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as Expense['category'] })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Amount ({sym})</label>
            <input
              type="number"
              min={1}
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
            <select
              value={form.paymentMethod}
              onChange={(e) =>
                setForm({
                  ...form,
                  paymentMethod: e.target.value as Expense['paymentMethod'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Card</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-slate-700 block mb-1">Notes</label>
            <input
              type="text"
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 cursor-pointer font-semibold">
              <Upload className="w-4 h-4" />
              {form.receiptName ? `Attached: ${form.receiptName}` : 'Attach Receipt Image / PDF'}
              <input type="file" onChange={handleReceiptUpload} className="hidden" />
            </label>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteExpense(deleteTarget.id);
        }}
        title="Delete Expense?"
        message={`Delete expense "${deleteTarget?.description}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
