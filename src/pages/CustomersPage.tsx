import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, RotateCcw, Award, Edit2, Trash2, History } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, Modal, PageHeader } from '../components/ui';
import { Customer } from '../types/pos';
import { formatCurrency, formatDateTime } from '../utils/format';

export const CustomersPage: React.FC = () => {
  const { state, saveCustomer, deleteCustomer, repeatCustomerOrder } = usePos();
  const navigate = useNavigate();
  const sym = state.settings.currencySymbol;

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const [form, setForm] = useState<Omit<Customer, 'id'> & { id?: string }>({
    name: '',
    phone: '',
    email: '',
    address: '',
    totalOrders: 0,
    totalSpent: 0,
    lastPurchase: new Date().toISOString(),
    loyaltyPoints: 0,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.customers;
    return state.customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [state.customers, search]);

  const handleRepeatOrder = (customerId: string) => {
    const ok = repeatCustomerOrder(customerId);
    if (ok) navigate('/pos');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer CRM & Loyalty"
        description="Track guest spend, loyalty points, order history, and trigger one-click repeat orders."
        actions={
          <button
            onClick={() => {
              setForm({
                name: '',
                phone: '',
                email: '',
                address: '',
                totalOrders: 0,
                totalSpent: 0,
                lastPurchase: new Date().toISOString(),
                loyaltyPoints: 0,
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, mobile, or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Address</th>
                <th className="px-4 py-3 font-semibold">Total Orders</th>
                <th className="px-4 py-3 font-semibold">Total Spending</th>
                <th className="px-4 py-3 font-semibold">Last Purchase</th>
                <th className="px-4 py-3 font-semibold">Loyalty Points</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((cust) => (
                <tr key={cust.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{cust.name}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{cust.phone}</div>
                    <div className="text-[11px] text-slate-400">{cust.email}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">
                    {cust.address || '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold">{cust.totalOrders}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatCurrency(cust.totalSpent, sym)}
                  </td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                    {formatDateTime(cust.lastPurchase)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="caramel">
                      <Award className="w-3 h-3" />
                      {cust.loyaltyPoints} pts
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => handleRepeatOrder(cust.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#9E5316] text-white text-[11px] font-semibold hover:bg-[#864511] inline-flex items-center gap-1"
                        title="Load last order into POS"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Repeat Order
                      </button>
                      <button
                        onClick={() => setHistoryCustomer(cust)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                        title="Order History"
                      >
                        <History className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setForm({ ...cust });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(cust)}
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

      {/* Add/Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Customer' : 'Add Customer'}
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
                saveCustomer(form);
                setModalOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Customer
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
            <label className="font-semibold text-slate-700 block mb-1">Loyalty Points</label>
            <input
              type="number"
              value={form.loyaltyPoints}
              onChange={(e) => setForm({ ...form, loyaltyPoints: Number(e.target.value) })}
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

      {/* Customer History Modal */}
      <Modal
        open={Boolean(historyCustomer)}
        onClose={() => setHistoryCustomer(null)}
        title={`Order History — ${historyCustomer?.name || ''}`}
        size="md"
      >
        <div className="space-y-3 text-xs">
          {state.orders.filter((o) => o.customerId === historyCustomer?.id).length === 0 ? (
            <p className="text-slate-500 text-center py-6">No recent orders recorded in this session.</p>
          ) : (
            state.orders
              .filter((o) => o.customerId === historyCustomer?.id)
              .map((ord) => (
                <div
                  key={ord.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {ord.orderNumber} ({ord.orderType})
                    </div>
                    <div className="text-slate-500">{formatDateTime(ord.createdAt)}</div>
                    <div className="text-slate-600 mt-1">
                      {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">
                      {formatCurrency(ord.grandTotal, sym)}
                    </div>
                    <Badge variant="success">{ord.orderStatus}</Badge>
                  </div>
                </div>
              ))
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteCustomer(deleteTarget.id);
        }}
        title="Delete Customer?"
        message={`Remove ${deleteTarget?.name} from customer records?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
