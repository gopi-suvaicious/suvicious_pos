import React, { useMemo, useState } from 'react';
import { Eye, CreditCard, Printer, Search, XCircle } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, EmptyState, Modal, PageHeader } from '../components/ui';
import { InvoiceModal } from '../components/InvoiceModal';
import { Order, OrderStatus, PaymentMethod } from '../types/pos';
import { formatCurrency, formatDateTime } from '../utils/format';

const STATUS_FILTERS: ('All' | OrderStatus)[] = [
  'All',
  'New',
  'Preparing',
  'Ready',
  'Completed',
  'Cancelled',
];

export const OrdersPage: React.FC = () => {
  const { state, updateOrderStatus, processOrderPayment } = usePos();
  const sym = state.settings.currencySymbol;
  const activeOutlet =
    state.outlets.find((o) => o.id === state.activeOutletId) || state.outlets[0];

  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [settleTarget, setSettleTarget] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');

  const filtered = useMemo(() => {
    return state.orders.filter((o) => {
      if (statusFilter !== 'All' && o.orderStatus !== statusFilter) return false;
      if (
        search.trim() &&
        !o.orderNumber.toLowerCase().includes(search.toLowerCase()) &&
        !o.customerName.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.orders, statusFilter, search]);

  const statusBadge = (s: OrderStatus) => {
    const map: Record<OrderStatus, 'info' | 'warning' | 'caramel' | 'success' | 'danger'> = {
      New: 'info',
      Preparing: 'caramel',
      Ready: 'warning',
      Completed: 'success',
      Cancelled: 'danger',
    };
    return <Badge variant={map[s]}>{s}</Badge>;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Management"
        description="Track active dine-in, takeaway, and delivery orders across kitchen & billing."
      />

      {/* Filter Tabs & Search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? state.orders.length
                : state.orders.filter((o) => o.orderStatus === st).length;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-[#26190B] text-[#D6883B]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order # or guest..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#9E5316]"
          />
        </div>
      </div>

      {/* Orders Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No orders match this filter"
          description="Try switching status tabs or clearing your search query."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order ID</th>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Type / Table</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Order Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">{ord.orderNumber}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{ord.customerName}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-700">{ord.orderType}</span>
                      {ord.tableNumber && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold">
                          {ord.tableNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {ord.items.reduce((a, b) => a + b.quantity, 0)} items
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatCurrency(ord.grandTotal, sym)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={ord.paymentStatus === 'Paid' ? 'success' : 'warning'}>
                        {ord.paymentStatus === 'Paid'
                          ? `Paid (${ord.paymentMethod})`
                          : ord.paymentStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{statusBadge(ord.orderStatus)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedOrder(ord)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {ord.paymentStatus !== 'Paid' && ord.orderStatus !== 'Cancelled' && (
                          <button
                            onClick={() => {
                              setSettleTarget(ord);
                              setPayMethod('UPI');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#9E5316] text-white text-[11px] font-semibold hover:bg-[#864511] inline-flex items-center gap-1"
                          >
                            <CreditCard className="w-3 h-3" />
                            Pay
                          </button>
                        )}
                        <button
                          onClick={() => setInvoiceOrder(ord)}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                          title="Invoice"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {ord.orderStatus !== 'Completed' && ord.orderStatus !== 'Cancelled' && (
                          <button
                            onClick={() => setCancelTarget(ord)}
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                            title="Cancel Order"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber || ''}`}
        subtitle={`${selectedOrder?.orderType} • ${selectedOrder?.customerName}`}
        size="md"
        footer={
          selectedOrder && (
            <div className="flex flex-wrap items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Update Status:</span>
                {(['New', 'Preparing', 'Ready', 'Completed'] as OrderStatus[]).map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      updateOrderStatus(selectedOrder.id, st);
                      setSelectedOrder({ ...selectedOrder, orderStatus: st });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      selectedOrder.orderStatus === st
                        ? 'bg-[#9E5316] text-white border-[#9E5316]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <div className="text-slate-400">Table</div>
                <div className="font-semibold text-slate-800">
                  {selectedOrder.tableNumber || 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Payment</div>
                <div className="font-semibold text-slate-800">{selectedOrder.paymentStatus}</div>
              </div>
              <div>
                <div className="text-slate-400">KOT</div>
                <div className="font-semibold text-slate-800">
                  {selectedOrder.kotSent ? 'Sent to Kitchen' : 'Not Sent'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Inventory</div>
                <div className="font-semibold text-slate-800">
                  {selectedOrder.inventoryDeducted ? 'Deducted' : 'Pending'}
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {selectedOrder.items.map((it) => (
                <div key={it.cartItemId} className="flex justify-between px-4 py-2.5 bg-white">
                  <div>
                    <span className="font-semibold text-slate-900">
                      {it.quantity} × {it.name}
                    </span>
                    {it.customization && (
                      <div className="text-[11px] text-[#9E5316]">{it.customization}</div>
                    )}
                    {it.notes && <div className="text-[11px] text-slate-400">{it.notes}</div>}
                  </div>
                  <span className="font-semibold text-slate-800">
                    {formatCurrency((it.price + (it.customizationPrice || 0)) * it.quantity, sym)}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(selectedOrder.subtotal, sym)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span>-{formatCurrency(selectedOrder.discountTotal, sym)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST</span>
                <span>{formatCurrency(selectedOrder.taxTotal, sym)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Grand Total</span>
                <span>{formatCurrency(selectedOrder.grandTotal, sym)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Settle Payment Modal */}
      <Modal
        open={Boolean(settleTarget)}
        onClose={() => setSettleTarget(null)}
        title={`Settle ${settleTarget?.orderNumber || ''}`}
        size="sm"
        footer={
          <>
            <button
              onClick={() => setSettleTarget(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!settleTarget) return;
                const paid = processOrderPayment(settleTarget, payMethod);
                setSettleTarget(null);
                if (paid) setInvoiceOrder(paid);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Confirm Payment
            </button>
          </>
        }
      >
        {settleTarget && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-[#FDF6EE] border border-[#EED6BC] flex justify-between items-center">
              <span className="text-xs font-medium text-slate-700">Payable Total</span>
              <span className="text-lg font-bold text-[#9E5316]">
                {formatCurrency(settleTarget.grandTotal, sym)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['UPI', 'Cash', 'Card'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setPayMethod(m)}
                  className={`py-2.5 rounded-xl border text-xs font-semibold ${
                    payMethod === m
                      ? 'border-[#9E5316] bg-[#FDF6EE] text-[#9E5316]'
                      : 'border-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Order Confirmation */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) updateOrderStatus(cancelTarget.id, 'Cancelled', 'Cancelled by staff');
        }}
        title="Cancel Order?"
        message={`Are you sure you want to cancel ${cancelTarget?.orderNumber}? Any occupied table linked to this order will be released.`}
        confirmLabel="Cancel Order"
      />

      <InvoiceModal
        open={Boolean(invoiceOrder)}
        onClose={() => setInvoiceOrder(null)}
        order={invoiceOrder}
        settings={state.settings}
        outlet={activeOutlet}
      />
    </div>
  );
};
