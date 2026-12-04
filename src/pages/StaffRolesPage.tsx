import React, { useState } from 'react';
import { Plus, ShieldCheck, Edit2, Trash2, Check } from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, ConfirmDialog, Modal, PageHeader } from '../components/ui';
import { PermissionKey, RoleName, StaffMember } from '../types/pos';

const ROLES: RoleName[] = [
  'Super Admin',
  'Owner',
  'Manager',
  'Cashier',
  'Kitchen Staff',
  'Inventory Manager',
  'Accountant',
  'Waiter',
];

const PERMISSIONS: { key: PermissionKey; label: string }[] = [
  { key: 'pos_billing', label: 'POS Billing & Settlement' },
  { key: 'apply_discounts', label: 'Apply Item & Order Discounts' },
  { key: 'cancel_orders', label: 'Cancel / Void Orders' },
  { key: 'manage_catalogue', label: 'Manage Menu Catalogue' },
  { key: 'manage_recipes_costing', label: 'Manage Recipes & Costing' },
  { key: 'manage_inventory', label: 'Manage Stock & Wastage' },
  { key: 'approve_purchases', label: 'Approve Purchase Orders' },
  { key: 'manage_kitchen', label: 'Operate Kitchen Display (KDS)' },
  { key: 'view_reports', label: 'View Financial Reports' },
  { key: 'manage_expenses', label: 'Record & Edit Expenses' },
  { key: 'manage_staff', label: 'Manage Staff & Role Matrix' },
  { key: 'manage_settings', label: 'Modify System Settings' },
];

export const StaffRolesPage: React.FC = () => {
  const { state, saveStaffMember, deleteStaffMember, toggleRolePermission } = usePos();
  const [tab, setTab] = useState<'staff' | 'permissions'>('staff');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  const [form, setForm] = useState<Omit<StaffMember, 'id'> & { id?: string }>({
    name: '',
    role: 'Cashier',
    phone: '',
    email: '',
    pin: '1234',
    status: 'Active',
    joinedAt: new Date().toISOString().split('T')[0],
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Role Permissions"
        description="Manage restaurant employees, POS login PINs, and granular role-based access control."
        actions={
          <div className="flex items-center gap-2">
            <div className="bg-white border border-slate-200 rounded-xl p-1 flex">
              <button
                onClick={() => setTab('staff')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  tab === 'staff' ? 'bg-[#26190B] text-[#D6883B]' : 'text-slate-600'
                }`}
              >
                Staff Directory ({state.staff.length})
              </button>
              <button
                onClick={() => setTab('permissions')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  tab === 'permissions' ? 'bg-[#26190B] text-[#D6883B]' : 'text-slate-600'
                }`}
              >
                Permissions Matrix
              </button>
            </div>
            <button
              onClick={() => {
                setForm({
                  name: '',
                  role: 'Cashier',
                  phone: '',
                  email: '',
                  pin: String(Math.floor(1000 + Math.random() * 9000)),
                  status: 'Active',
                  joinedAt: new Date().toISOString().split('T')[0],
                });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Staff
            </button>
          </div>
        }
      />

      {tab === 'staff' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">POS PIN</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.staff.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{m.name}</td>
                    <td className="px-4 py-3">
                      <Badge variant="caramel">{m.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div>{m.phone}</div>
                      <div className="text-[11px] text-slate-400">{m.email}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">•••• ({m.pin})</td>
                    <td className="px-4 py-3 text-slate-500">{m.joinedAt}</td>
                    <td className="px-4 py-3">
                      <Badge variant={m.status === 'Active' ? 'success' : 'neutral'}>
                        {m.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => {
                            setForm({ ...m });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(m)}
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
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#9E5316]" />
            Click any cell to toggle module permissions per role. Changes persist automatically.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold min-w-[210px]">Permission Capability</th>
                  {ROLES.map((role) => (
                    <th key={role} className="px-3 py-3 font-semibold text-center whitespace-nowrap">
                      {role}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISSIONS.map((perm) => (
                  <tr key={perm.key} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{perm.label}</td>
                    {ROLES.map((role) => {
                      const enabled = Boolean(state.rolePermissions[role]?.[perm.key]);
                      return (
                        <td key={role} className="px-3 py-2.5 text-center">
                          <button
                            onClick={() => toggleRolePermission(role, perm.key)}
                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition ${
                              enabled
                                ? 'bg-[#9E5316] text-white shadow-sm'
                                : 'bg-slate-100 text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Staff Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Staff Member' : 'Add Staff Member'}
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
                saveStaffMember(form);
                setModalOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
            >
              Save Staff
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
            <label className="font-semibold text-slate-700 block mb-1">Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as RoleName })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Phone</label>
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
            <label className="font-semibold text-slate-700 block mb-1">POS PIN</label>
            <input
              type="text"
              maxLength={4}
              value={form.pin}
              onChange={(e) => setForm({ ...form, pin: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteStaffMember(deleteTarget.id);
        }}
        title="Remove Staff Member?"
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.role}) from staff directory?`}
        confirmLabel="Remove"
      />
    </div>
  );
};
