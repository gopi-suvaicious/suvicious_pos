import React, { useState } from 'react';
import { Save, RotateCcw, Plus } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { ConfirmDialog, PageHeader } from '../components/ui';
import { SettingsState } from '../types/pos';

type SettingsTab =
  | 'profile'
  | 'outlets'
  | 'tax'
  | 'gst'
  | 'invoice'
  | 'payment'
  | 'printer'
  | 'kitchen'
  | 'users'
  | 'notifications';

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'profile', label: 'Restaurant Profile' },
  { id: 'outlets', label: 'Outlet Settings' },
  { id: 'tax', label: 'Tax Settings' },
  { id: 'gst', label: 'GST Configuration' },
  { id: 'invoice', label: 'Invoice Settings' },
  { id: 'payment', label: 'Payment Settings' },
  { id: 'printer', label: 'Printer Settings' },
  { id: 'kitchen', label: 'Kitchen & Inventory Policy' },
  { id: 'users', label: 'User Management' },
  { id: 'notifications', label: 'Notifications' },
];

export const SettingsPage: React.FC = () => {
  const { state, updateSettings, saveOutlet, resetDemoData } = usePos();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [draft, setDraft] = useState<SettingsState>(state.settings);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [newOutletName, setNewOutletName] = useState('');
  const [newOutletCity, setNewOutletCity] = useState('Bengaluru');
  const [newOutletAddress, setNewOutletAddress] = useState('');

  const handleSave = () => {
    updateSettings(draft);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        description="Configure restaurant profile, outlets, GST slabs, thermal printing, kitchen deduction policy & alerts."
        actions={
          <>
            <button
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm"
            >
              <Save className="w-4 h-4" />
              Save Settings
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Sidebar Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-2 shadow-sm h-fit space-y-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                activeTab === t.id
                  ? 'bg-[#26190B] text-[#D6883B]'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Settings Panel */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm text-xs space-y-5">
          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Restaurant Name</label>
                <input
                  type="text"
                  value={draft.restaurantName}
                  onChange={(e) => setDraft({ ...draft, restaurantName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Currency Symbol</label>
                <input
                  type="text"
                  value={draft.currencySymbol}
                  onChange={(e) => setDraft({ ...draft, currencySymbol: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Brand Tagline</label>
                <input
                  type="text"
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">FSSAI License No.</label>
                <input
                  type="text"
                  value={draft.fssaiLicense}
                  onChange={(e) => setDraft({ ...draft, fssaiLicense: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          {activeTab === 'outlets' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Configured Outlets</h3>
              <div className="space-y-2.5">
                {state.outlets.map((o) => (
                  <div
                    key={o.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{o.name}</div>
                      <div className="text-slate-500">{o.address}</div>
                    </div>
                    <span className="font-mono text-slate-500">{o.city}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <div>
                  <label className="font-semibold block mb-1">New Outlet Name</label>
                  <input
                    type="text"
                    value={newOutletName}
                    onChange={(e) => setNewOutletName(e.target.value)}
                    placeholder="Suvaicious Bistro — Whitefield"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Address</label>
                  <input
                    type="text"
                    value={newOutletAddress}
                    onChange={(e) => setNewOutletAddress(e.target.value)}
                    placeholder="ITPL Main Road"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <button
                  onClick={() => {
                    if (!newOutletName.trim()) return;
                    saveOutlet({
                      name: newOutletName,
                      city: newOutletCity,
                      address: newOutletAddress,
                      phone: '+91 80 4000 1234',
                      gstin: draft.gstNumber,
                    });
                    setNewOutletName('');
                    setNewOutletAddress('');
                  }}
                  className="py-2 px-3 rounded-xl bg-[#9E5316] text-white font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Outlet
                </button>
              </div>
            </div>
          )}

          {(activeTab === 'tax' || activeTab === 'gst') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">GSTIN Number</label>
                <input
                  type="text"
                  value={draft.gstNumber}
                  onChange={(e) => setDraft({ ...draft, gstNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Default Menu GST Slab (%)
                </label>
                <select
                  value={draft.defaultGstRate}
                  onChange={(e) => setDraft({ ...draft, defaultGstRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                >
                  <option value={5}>5% (2.5% CGST + 2.5% SGST)</option>
                  <option value={12}>12% (6% CGST + 6% SGST)</option>
                  <option value={18}>18% (9% CGST + 9% SGST)</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Service Charge (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={draft.serviceChargePercent}
                  onChange={(e) =>
                    setDraft({ ...draft, serviceChargePercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <label className="flex items-center gap-2 pt-5">
                <input
                  type="checkbox"
                  checked={draft.gstInclusive}
                  onChange={(e) => setDraft({ ...draft, gstInclusive: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">Menu Prices are Tax-Inclusive</span>
              </label>
            </div>
          )}

          {activeTab === 'invoice' && (
            <div className="space-y-4">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Invoice Prefix</label>
                <input
                  type="text"
                  value={draft.invoicePrefix}
                  onChange={(e) => setDraft({ ...draft, invoicePrefix: e.target.value })}
                  className="w-full max-w-xs px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Invoice Footer Note
                </label>
                <input
                  type="text"
                  value={draft.invoiceFooter}
                  onChange={(e) => setDraft({ ...draft, invoiceFooter: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.showQrOnInvoice}
                  onChange={(e) => setDraft({ ...draft, showQrOnInvoice: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">
                  Show UPI Payment QR Code on Thermal Bill
                </span>
              </label>
            </div>
          )}

          {activeTab === 'payment' && (
            <div className="space-y-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Merchant UPI ID</label>
                <input
                  type="text"
                  value={draft.upiId}
                  onChange={(e) => setDraft({ ...draft, upiId: e.target.value })}
                  className="w-full max-w-sm px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {(
                  [
                    ['acceptCash', 'Cash'],
                    ['acceptUpi', 'UPI / QR'],
                    ['acceptCard', 'Credit / Debit Card'],
                    ['acceptSplit', 'Split Tender'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
                      className="accent-[#9E5316] w-4 h-4"
                    />
                    <span className="font-semibold text-slate-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'printer' && (
            <div className="space-y-4">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Thermal Paper Width
                </label>
                <select
                  value={draft.thermalPrinterWidth}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      thermalPrinterWidth: e.target.value as '58mm' | '80mm',
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200"
                >
                  <option value="80mm">80mm Standard POS Thermal</option>
                  <option value="58mm">58mm Compact Thermal</option>
                </select>
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.autoPrintKot}
                  onChange={(e) => setDraft({ ...draft, autoPrintKot: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">Auto-print KOT on Send</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.autoPrintBill}
                  onChange={(e) => setDraft({ ...draft, autoPrintBill: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">
                  Auto-print Tax Invoice after Payment
                </span>
              </label>
            </div>
          )}

          {activeTab === 'kitchen' && (
            <div className="space-y-4">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Inventory Auto-Deduction Policy
                </label>
                <select
                  value={draft.inventoryDeductionPolicy}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      inventoryDeductionPolicy: e.target.value as
                        | 'on_payment'
                        | 'on_kot'
                        | 'manual',
                    })
                  }
                  className="w-full max-w-md px-3 py-2 rounded-xl border border-slate-200"
                >
                  <option value="on_payment">
                    Deduct Recipe Ingredients on Payment Settlement (Recommended)
                  </option>
                  <option value="on_kot">Deduct Recipe Ingredients Immediately on KOT Send</option>
                  <option value="manual">Manual Stock Adjustments Only</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  KDS Delay Warning Threshold (Minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  value={draft.prepWarningMinutes}
                  onChange={(e) =>
                    setDraft({ ...draft, prepWarningMinutes: Number(e.target.value) })
                  }
                  className="w-32 px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Active System Users</h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {state.staff.map((s) => (
                  <div key={s.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-slate-500">{s.email}</div>
                    </div>
                    <span className="font-semibold text-[#9E5316]">{s.role}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-3">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.lowStockNotify}
                  onChange={(e) => setDraft({ ...draft, lowStockNotify: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">
                  Show Low-Stock Alerts in Top Bar & Dashboard
                </span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.kotAlertSound}
                  onChange={(e) => setDraft({ ...draft, kotAlertSound: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">
                  Enable KDS New Ticket Visual/Audio Alert
                </span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.dailySummaryEmail}
                  onChange={(e) => setDraft({ ...draft, dailySummaryEmail: e.target.checked })}
                  className="accent-[#9E5316] w-4 h-4"
                />
                <span className="font-semibold text-slate-700">
                  Send End-of-Day Closing Report Summary
                </span>
              </label>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Prototype Data?"
        message="This will clear all localStorage changes and restore the default Suvaicious POS demo dataset."
        confirmLabel="Reset Data"
      />
    </div>
  );
};
