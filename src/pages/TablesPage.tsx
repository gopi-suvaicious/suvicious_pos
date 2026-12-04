import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Clock, ShoppingBag, CalendarClock, CheckCircle2 } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, Modal, PageHeader } from '../components/ui';
import { TableItem, TableStatus } from '../types/pos';
import { formatCurrency, minutesElapsed } from '../utils/format';

export const TablesPage: React.FC = () => {
  const { state, loadTableIntoCart, updateTableStatus } = usePos();
  const navigate = useNavigate();
  const sym = state.settings.currencySymbol;

  const [zoneFilter, setZoneFilter] = useState<string>('All');
  const [reserveTarget, setReserveTarget] = useState<TableItem | null>(null);
  const [guestName, setGuestName] = useState('');

  const zones = ['All', 'Main Dining', 'Patio', 'VIP Lounge'];
  const tables = state.tables.filter((t) => zoneFilter === 'All' || t.zone === zoneFilter);

  const counts = {
    available: state.tables.filter((t) => t.status === 'available').length,
    occupied: state.tables.filter((t) => t.status === 'occupied').length,
    reserved: state.tables.filter((t) => t.status === 'reserved').length,
    billing_pending: state.tables.filter((t) => t.status === 'billing_pending').length,
  };

  const statusMeta: Record<
    TableStatus,
    { label: string; border: string; bg: string; badge: 'success' | 'caramel' | 'info' | 'warning' }
  > = {
    available: {
      label: 'Available',
      border: 'border-emerald-200 hover:border-emerald-400',
      bg: 'bg-white',
      badge: 'success',
    },
    occupied: {
      label: 'Occupied',
      border: 'border-[#D6883B]',
      bg: 'bg-[#FDF6EE]',
      badge: 'caramel',
    },
    reserved: {
      label: 'Reserved',
      border: 'border-sky-200',
      bg: 'bg-sky-50/40',
      badge: 'info',
    },
    billing_pending: {
      label: 'Billing Pending',
      border: 'border-amber-300',
      bg: 'bg-amber-50/60',
      badge: 'warning',
    },
  };

  const handleStartOrder = (tbl: TableItem) => {
    loadTableIntoCart(tbl.id);
    navigate('/pos');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Floor & Table Management"
        description="Interactive restaurant floor plan. Click any table to start or settle an order."
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge variant="success">Available: {counts.available}</Badge>
            <Badge variant="caramel">Occupied: {counts.occupied}</Badge>
            <Badge variant="info">Reserved: {counts.reserved}</Badge>
            <Badge variant="warning">Billing Pending: {counts.billing_pending}</Badge>
          </div>
        }
      />

      {/* Zone Filter */}
      <div className="flex flex-wrap gap-2">
        {zones.map((z) => (
          <button
            key={z}
            onClick={() => setZoneFilter(z)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              zoneFilter === z
                ? 'bg-[#26190B] text-[#D6883B]'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {z}
          </button>
        ))}
      </div>

      {/* Table Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((tbl) => {
          const meta = statusMeta[tbl.status];
          const activeOrder = tbl.currentOrderId
            ? state.orders.find((o) => o.id === tbl.currentOrderId)
            : undefined;
          const elapsed = minutesElapsed(tbl.occupiedSince);

          return (
            <div
              key={tbl.id}
              className={`rounded-2xl border-2 p-5 shadow-sm transition flex flex-col justify-between ${meta.border} ${meta.bg}`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-lg font-bold text-slate-900">{tbl.number}</div>
                    <div className="text-xs text-slate-500">{tbl.zone}</div>
                  </div>
                  <Badge variant={meta.badge}>{meta.label}</Badge>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Seating Capacity
                    </span>
                    <span className="font-semibold text-slate-800">{tbl.capacity} Guests</span>
                  </div>

                  {activeOrder && (
                    <div className="flex items-center justify-between">
                      <span>Running Bill ({activeOrder.orderNumber})</span>
                      <span className="font-bold text-[#9E5316]">
                        {formatCurrency(activeOrder.grandTotal, sym)}
                      </span>
                    </div>
                  )}

                  {tbl.occupiedSince && (
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        Occupancy Duration
                      </span>
                      <span className="font-semibold text-slate-800">{elapsed} mins</span>
                    </div>
                  )}

                  {tbl.status === 'reserved' && tbl.reservedFor && (
                    <div className="p-2 rounded-lg bg-white border border-sky-200 text-sky-900 font-medium">
                      Reserved: {tbl.reservedFor}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200/70 flex items-center gap-2">
                <button
                  onClick={() => handleStartOrder(tbl)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {activeOrder ? 'Open / Bill Order' : 'Start Order'}
                </button>

                {tbl.status === 'available' && (
                  <button
                    onClick={() => {
                      setReserveTarget(tbl);
                      setGuestName('');
                    }}
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                    title="Reserve Table"
                  >
                    <CalendarClock className="w-4 h-4" />
                  </button>
                )}

                {tbl.status !== 'available' && !activeOrder && (
                  <button
                    onClick={() => updateTableStatus(tbl.id, 'available')}
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-emerald-700"
                    title="Mark Available"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reserve Modal */}
      <Modal
        open={Boolean(reserveTarget)}
        onClose={() => setReserveTarget(null)}
        title={`Reserve Table ${reserveTarget?.number || ''}`}
        size="sm"
        footer={
          <>
            <button
              onClick={() => setReserveTarget(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (reserveTarget) {
                  updateTableStatus(
                    reserveTarget.id,
                    'reserved',
                    guestName.trim() || 'Walk-in Reservation'
                  );
                }
                setReserveTarget(null);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Confirm Reservation
            </button>
          </>
        }
      >
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            Guest Name & Time Slot
          </label>
          <input
            type="text"
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="e.g., Ms. Ritu Verma (8:00 PM)"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </Modal>
    </div>
  );
};
