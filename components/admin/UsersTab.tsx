'use client';

import { useState, useEffect } from 'react';
import {
  collection,
  query,
  limit,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/app/admin/utils';
import {
  Edit2,
  Trash2,
  X,
  Check,
  ShieldCheck,
  Mail,
  Users,
  UserPlus,
  KeyRound,
  Copy,
} from 'lucide-react';
import { format } from 'date-fns';
import Dropdown from './Dropdown';
import TabSkeleton from './TabSkeleton';
import { useAdminFeedback } from './AdminFeedback';
import {
  type FirestoreTimestampLike,
  copyTextSafe,
  extractFriendlyError,
  toDateSafe,
} from './types';

interface AdminRecord {
  id: string;
  email: string;
  role: string;
}

interface UserRecord {
  id: string;
  email: string;
  role: string;
  createdAt?: FirestoreTimestampLike;
}

export default function UsersTab() {
  const { success, error: showError, confirm } = useAdminFeedback();

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formType, setFormType] = useState<'admin' | 'user'>('user');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ id: '', email: '', role: 'editor' });

  const currentUid = auth?.currentUser?.uid || '';
  const currentEmail = auth?.currentUser?.email || '';

  useEffect(() => {
    const qAdmins = query(collection(db, 'admins'), limit(50));
    const unSubAdmins = onSnapshot(
      qAdmins,
      (snapshot) => {
        setAdmins(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminRecord, 'id'>) }))
        );
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'admins');
        } catch (wrapped) {
          showError(extractFriendlyError(wrapped, 'Unable to load admins.'));
        }
      }
    );

    const qUsers = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(50));
    const unSubUsers = onSnapshot(
      qUsers,
      (snapshot) => {
        setUsers(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserRecord, 'id'>) }))
        );
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, 'users');
        } catch (wrapped) {
          showError(extractFriendlyError(wrapped, 'Unable to load users.'));
        }
      }
    );

    return () => {
      unSubAdmins();
      unSubUsers();
    };
  }, [showError]);

  const openForm = (type: 'admin' | 'user', record?: AdminRecord | UserRecord) => {
    setFormType(type);
    if (record) {
      setIsEditing(true);
      setFormData({
        id: record.id || '',
        email: record.email || '',
        role: record.role || (type === 'admin' ? 'admin' : 'editor'),
      });
    } else {
      setIsEditing(false);
      setFormData({
        id: '',
        email: '',
        role: type === 'admin' ? 'admin' : 'editor',
      });
    }
    setIsFormOpen(true);
  };

  const saveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (formType === 'admin') {
        const cleanUid = formData.id.trim();
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
          showError(
            'Enter a valid Firebase Auth UID (letters, numbers, hyphens, or underscores).'
          );
          setSaving(false);
          return;
        }

        if (isEditing) {
          await updateDoc(doc(db, 'admins', cleanUid), { role: formData.role });
          success(`Updated role for admin ${formData.email}.`);
        } else {
          await setDoc(doc(db, 'admins', cleanUid), {
            email: formData.email.trim(),
            role: formData.role,
          });
          success(`Assigned admin role to ${formData.email.trim()}.`);
        }
      } else if (isEditing) {
        await updateDoc(doc(db, 'users', formData.id), { role: formData.role });
        success(`Updated role for ${formData.email}.`);
      } else {
        const id = `user-${Date.now()}`;
        await setDoc(doc(db, 'users', id), {
          email: formData.email.trim(),
          role: formData.role,
          createdAt: serverTimestamp(),
        });
        success(`Added staff user ${formData.email.trim()}.`);
      }
      setIsFormOpen(false);
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          formType === 'admin' ? 'admins' : 'users'
        );
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to save record.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (type: 'admin' | 'user', id: string, email: string) => {
    const ok = await confirm({
      title: type === 'admin' ? 'Remove Administrator?' : 'Remove Staff User?',
      description: `Revoke access record for "${email}"?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;

    try {
      await deleteDoc(doc(db, type === 'admin' ? 'admins' : 'users', id));
      success(`Removed ${email}.`);
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `${type === 'admin' ? 'admins' : 'users'}/${id}`
        );
      } catch (wrapped) {
        showError(extractFriendlyError(wrapped, 'Failed to remove record.'));
      }
    }
  };

  if (loading) {
    return <TabSkeleton variant="table" />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Users &amp; Roles
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage staff records and UID-verified administrators
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openForm('user')}
            className="bg-white border border-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Staff User</span>
          </button>
          <button
            type="button"
            onClick={() => openForm('admin')}
            className="bg-brand-blue text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Assign Admin by UID</span>
          </button>
        </div>
      </div>

      {/* Signed-in admin quick UID helper */}
      {currentUid && (
        <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-slate-900">Your Signed-In Account:</span>{' '}
            <span className="text-slate-700">{currentEmail}</span>
            <div className="font-mono text-slate-600 mt-0.5 break-all">UID: {currentUid}</div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextSafe(currentUid);
              if (ok) success('Your UID copied to clipboard.');
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-200 rounded-lg font-semibold text-brand-blue hover:bg-blue-100/60"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy My UID</span>
          </button>
        </div>
      )}

      {isFormOpen && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-5 py-3.5 flex justify-between items-center border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {isEditing ? 'Edit' : 'Add'}{' '}
              {formType === 'admin' ? 'Administrator' : 'Staff User'}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={saveRecord} className="p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formType === 'admin' && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Firebase Auth UID *
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      required
                      type="text"
                      value={formData.id}
                      disabled={isEditing}
                      onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-sm font-mono focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none disabled:bg-slate-100 disabled:text-slate-500"
                      placeholder="Paste Firebase Auth user UID"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    required
                    type="email"
                    value={formData.email}
                    disabled={isEditing}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-sm focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue outline-none disabled:bg-slate-100 disabled:text-slate-500"
                    placeholder="user@rayansports.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Role
                </label>
                <Dropdown
                  value={formData.role}
                  onChange={(value) => setFormData({ ...formData, role: value })}
                  options={
                    formType === 'admin'
                      ? [
                          { label: 'Super Administrator', value: 'superadmin' },
                          { label: 'Administrator', value: 'admin' },
                          { label: 'Store Manager', value: 'manager' },
                        ]
                      : [
                          { label: 'Content Editor', value: 'editor' },
                          { label: 'Store Manager', value: 'manager' },
                          { label: 'Viewer (Read Only)', value: 'viewer' },
                        ]
                  }
                  className="w-full"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-brand-blue text-white px-5 py-2 rounded-lg text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Record'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-blue" />
              <span>System Administrators</span>
            </h3>
          </div>
          {admins.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              Primary owner (rayansportsofficial@gmail.com) is authorized by security rules. Add additional admin UIDs above.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {admins.map((admin) => (
                <div
                  key={admin.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center font-bold text-xs shrink-0">
                      {(admin.email || 'A')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 text-sm truncate">
                        {admin.email}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="capitalize font-medium text-brand-blue">
                          {admin.role || 'admin'}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 truncate">
                          {admin.id}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openForm('admin', admin)}
                      className="p-1.5 text-slate-500 hover:text-brand-blue hover:bg-blue-50 rounded-lg"
                      title="Edit role"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {admin.id !== currentUid && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord('admin', admin.id, admin.email)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Remove admin"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200">
            <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <span>Staff Directory</span>
            </h3>
          </div>
          {users.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              No additional staff records added yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {users.map((user) => {
                const dateObj = toDateSafe(user.createdAt);
                return (
                  <div
                    key={user.id}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0">
                        {(user.email || 'U')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 text-sm truncate">
                          {user.email}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                          <span className="capitalize font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                            {user.role}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-slate-400">
                            {dateObj ? format(dateObj, 'MMM d, yyyy') : 'Recent'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openForm('user', user)}
                        className="p-1.5 text-slate-500 hover:text-brand-blue hover:bg-blue-50 rounded-lg"
                        title="Edit role"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord('user', user.id, user.email)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        title="Remove staff user"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
