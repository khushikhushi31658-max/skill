import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { Gender, Owner, Plot, Transfer } from '../types/landRecords';
import { formatArea, formatDisplayDate, todayIso } from '../utils/cryptoAndExport';
import { ConfirmDialog } from './ConfirmDialog';

interface OwnersViewProps {
  owners: Owner[];
  plots: Plot[];
  transfers: Transfer[];
  onAddOwner: (owner: Omit<Owner, 'ownerId'>) => void;
  onUpdateOwner: (owner: Owner) => void;
  onDeleteOwner: (ownerId: number) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

interface OwnerFormState {
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  mobileNumber: string;
  email: string;
  address: string;
  registrationDate: string;
}

const emptyForm = (): OwnerFormState => ({
  fullName: '',
  dateOfBirth: '1990-01-01',
  gender: 'Male',
  mobileNumber: '',
  email: '',
  address: '',
  registrationDate: todayIso(),
});

export function OwnersView({
  owners,
  plots,
  transfers,
  onAddOwner,
  onUpdateOwner,
  onDeleteOwner,
  onNotify,
}: OwnersViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingOwner, setEditingOwner] = useState<Owner | null>(null);
  const [form, setForm] = useState<OwnerFormState>(emptyForm());
  const [formError, setFormError] = useState('');
  const [inspectOwner, setInspectOwner] = useState<Owner | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Owner | null>(null);

  const ownedPlotCount = useMemo(() => {
    const counts = new Map<number, number>();
    plots.forEach((p) => counts.set(p.ownerId, (counts.get(p.ownerId) ?? 0) + 1));
    return counts;
  }, [plots]);

  const filteredOwners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return owners;
    return owners.filter(
      (o) =>
        o.fullName.toLowerCase().includes(q) ||
        o.mobileNumber.includes(q) ||
        String(o.ownerId).includes(q)
    );
  }, [owners, searchQuery]);

  const openAdd = () => {
    setEditingOwner(null);
    setForm(emptyForm());
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (owner: Owner) => {
    setEditingOwner(owner);
    setForm({
      fullName: owner.fullName,
      dateOfBirth: owner.dateOfBirth,
      gender: owner.gender,
      mobileNumber: owner.mobileNumber,
      email: owner.email,
      address: owner.address,
      registrationDate: owner.registrationDate,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const name = form.fullName.trim();
    const mobile = form.mobileNumber.trim();
    const email = form.email.trim();
    const address = form.address.trim();

    if (name.length < 3) {
      setFormError('Full name must be at least 3 characters.');
      return;
    }
    if (!/^[0-9]{10}$/.test(mobile)) {
      setFormError('Mobile number must be exactly 10 digits.');
      return;
    }
    const duplicateMobile = owners.some(
      (o) => o.mobileNumber === mobile && o.ownerId !== editingOwner?.ownerId
    );
    if (duplicateMobile) {
      setFormError('Another owner is already registered with this mobile number.');
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (address.length < 5) {
      setFormError('Please enter a complete residential address.');
      return;
    }
    if (!form.dateOfBirth || !form.registrationDate) {
      setFormError('Date of birth and registration date are required.');
      return;
    }

    if (editingOwner) {
      onUpdateOwner({
        ownerId: editingOwner.ownerId,
        fullName: name,
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        mobileNumber: mobile,
        email,
        address,
        registrationDate: form.registrationDate,
      });
    } else {
      onAddOwner({
        fullName: name,
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        mobileNumber: mobile,
        email,
        address,
        registrationDate: form.registrationDate,
      });
    }
    setFormOpen(false);
  };

  const requestDelete = (owner: Owner) => {
    const plotCount = ownedPlotCount.get(owner.ownerId) ?? 0;
    const hasTransfer = transfers.some(
      (t) => t.previousOwnerId === owner.ownerId || t.newOwnerId === owner.ownerId
    );
    if (plotCount > 0) {
      onNotify(
        'error',
        'Cannot Delete Landowner',
        `${owner.fullName} currently owns ${plotCount} registered plot(s). Transfer ownership before deleting.`
      );
      return;
    }
    if (hasTransfer) {
      onNotify(
        'error',
        'Cannot Delete Landowner',
        `${owner.fullName} is referenced in historical transfer records and must be preserved for audit integrity.`
      );
      return;
    }
    setPendingDelete(owner);
  };

  const inspectedPlots = inspectOwner ? plots.filter((p) => p.ownerId === inspectOwner.ownerId) : [];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, mobile, or owner ID"
            className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1B365D]"
        >
          <Plus className="h-4 w-4" />
          Add Landowner
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-5 py-3">Owner ID</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3 text-right">Plots Owned</th>
                <th className="px-4 py-3 text-right">Registered</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOwners.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    No landowners match "{searchQuery}". Clear the search or register a new owner.
                  </td>
                </tr>
              ) : (
                filteredOwners.map((owner) => (
                  <tr key={owner.ownerId} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 tabular-nums">
                      #{owner.ownerId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{owner.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {owner.gender} · DOB {formatDisplayDate(owner.dateOfBirth)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-800 tabular-nums">
                      {owner.mobileNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{owner.email || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {ownedPlotCount.get(owner.ownerId) ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {formatDisplayDate(owner.registrationDate)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setInspectOwner(owner)}
                          title="View properties"
                          aria-label={`View properties for ${owner.fullName}`}
                          className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F2744]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(owner)}
                          title="Edit owner"
                          aria-label={`Edit ${owner.fullName}`}
                          className="rounded p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDelete(owner)}
                          title="Delete owner"
                          aria-label={`Delete ${owner.fullName}`}
                          className="rounded p-1.5 text-slate-600 transition-colors hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Owner Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                {editingOwner ? `Update Landowner #${editingOwner.ownerId}` : 'Register New Landowner'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="e.g., Suresh Nair"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Date of Birth *</label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Gender *</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Mobile Number *</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, '') })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="10-digit mobile"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Registration Date *</label>
                  <input
                    type="date"
                    value={form.registrationDate}
                    onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="optional@example.in"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">Residential Address *</label>
                  <textarea
                    rows={3}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2744] focus:ring-2 focus:ring-[#0F2744]/20 focus:outline-none"
                    placeholder="House number, street, city"
                  />
                </div>
              </div>

              {formError && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#0F2744] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B365D]"
                >
                  {editingOwner ? 'Save Changes' : 'Register Owner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Owner Properties Inspection Modal */}
      {inspectOwner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{inspectOwner.fullName}</h3>
                <p className="text-xs text-slate-500">
                  Owner #{inspectOwner.ownerId} · {inspectOwner.mobileNumber} · {inspectOwner.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectOwner(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6">
              <h4 className="text-sm font-semibold text-slate-900">
                Properties Currently Owned ({inspectedPlots.length})
              </h4>
              {inspectedPlots.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No land plots are currently assigned to this owner.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200">
                  {inspectedPlots.map((p) => (
                    <div key={p.plotId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                      <div>
                        <p className="font-mono text-xs font-semibold text-slate-900">
                          {p.surveyNumber} · Plot #{p.plotId}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {p.landType} · {p.village}, {p.taluk}, {p.district}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                          {formatArea(p.landArea, p.areaUnit)}
                        </p>
                        <p className="text-xs text-slate-500">{p.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setInspectOwner(null)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete Landowner Record"
        description={
          pendingDelete
            ? `Are you sure you want to permanently delete ${pendingDelete.fullName} (Owner #${pendingDelete.ownerId})?`
            : ''
        }
        confirmLabel="Delete Owner"
        variant="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteOwner(pendingDelete.ownerId);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
