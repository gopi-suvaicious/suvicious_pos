import React, { useEffect, useState } from 'react';
import { Clock, Flame, CheckCircle2, UtensilsCrossed } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, EmptyState, FoodTypeIndicator, PageHeader } from '../components/ui';
import { KOTStatus } from '../types/pos';
import { minutesElapsed } from '../utils/format';

const WORKFLOW: KOTStatus[] = ['New', 'Accepted', 'Preparing', 'Ready', 'Served'];

export const KitchenDisplayPage: React.FC = () => {
  const { state, updateKotStatus } = usePos();
  const [filter, setFilter] = useState<'Active' | KOTStatus>('Active');
  const [, setTick] = useState(0);

  // Live preparation timer refresh every 15 seconds
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(id);
  }, []);

  const kots = state.kots.filter((k) =>
    filter === 'Active' ? k.status !== 'Served' : k.status === filter
  );

  const nextAction: Partial<Record<KOTStatus, { next: KOTStatus; label: string; style: string }>> =
    {
      New: {
        next: 'Accepted',
        label: 'Accept KOT',
        style: 'bg-sky-600 hover:bg-sky-700 text-white',
      },
      Accepted: {
        next: 'Preparing',
        label: 'Start Preparing',
        style: 'bg-[#9E5316] hover:bg-[#864511] text-white',
      },
      Preparing: {
        next: 'Ready',
        label: 'Mark Ready',
        style: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      },
      Ready: {
        next: 'Served',
        label: 'Mark Served',
        style: 'bg-[#26190B] hover:bg-slate-900 text-[#D6883B]',
      },
    };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kitchen Display System (KDS)"
        description="Live KOT queue with preparation timers. Updates automatically sync with Orders & Floor Tables."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(['Active', ...WORKFLOW] as const).map((tab) => {
              const count =
                tab === 'Active'
                  ? state.kots.filter((k) => k.status !== 'Served').length
                  : state.kots.filter((k) => k.status === tab).length;
              return (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    filter === tab
                      ? 'bg-[#26190B] text-[#D6883B]'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>
        }
      />

      {kots.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="w-6 h-6" />}
          title="Kitchen queue is clear"
          description="Send a KOT from the POS Billing screen to see live kitchen tickets appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {kots.map((kot) => {
            const elapsed = minutesElapsed(kot.createdAt);
            const isOverdue =
              elapsed >= state.settings.prepWarningMinutes &&
              kot.status !== 'Ready' &&
              kot.status !== 'Served';
            const action = nextAction[kot.status];

            const headerBg =
              kot.status === 'New'
                ? 'bg-sky-600 text-white'
                : kot.status === 'Accepted'
                ? 'bg-amber-600 text-white'
                : kot.status === 'Preparing'
                ? 'bg-[#9E5316] text-white'
                : kot.status === 'Ready'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-700 text-white';

            return (
              <div
                key={kot.id}
                className={`bg-white rounded-2xl border shadow-sm overflow-hidden flex flex-col justify-between ${
                  isOverdue ? 'border-rose-400 ring-2 ring-rose-100' : 'border-slate-200'
                }`}
              >
                <div>
                  {/* Ticket Header */}
                  <div className={`px-4 py-3 flex items-center justify-between ${headerBg}`}>
                    <div>
                      <div className="text-sm font-bold flex items-center gap-2">
                        <Flame className="w-4 h-4" />
                        {kot.kotNumber}
                        <span className="text-xs font-normal opacity-90">({kot.orderNumber})</span>
                      </div>
                      <div className="text-[11px] opacity-90 mt-0.5">
                        {kot.orderType} {kot.tableNumber ? `• Table ${kot.tableNumber}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/20 text-xs font-bold">
                        <Clock className="w-3 h-3" />
                        {elapsed}m
                      </div>
                      <div className="text-[10px] uppercase tracking-wider mt-0.5 font-semibold">
                        {kot.status}
                      </div>
                    </div>
                  </div>

                  {/* Ticket Items */}
                  <div className="p-4 space-y-2.5">
                    {kot.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100 last:border-0 last:pb-0"
                      >
                        <div className="flex items-start gap-2">
                          <div className="mt-1">
                            <FoodTypeIndicator type={item.foodType} />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {item.quantity} × {item.name}
                            </div>
                            {item.customization && (
                              <div className="text-xs text-[#9E5316] font-medium">
                                + {item.customization}
                              </div>
                            )}
                            {item.notes && (
                              <div className="text-xs text-rose-600 font-medium mt-0.5">
                                Note: {item.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                  {isOverdue ? (
                    <Badge variant="danger">Prep Delay ({elapsed}m)</Badge>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      Workflow: {kot.status}
                    </span>
                  )}

                  {action ? (
                    <button
                      onClick={() => updateKotStatus(kot.id, action.next)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm ${action.style}`}
                    >
                      {action.label}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Served
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
