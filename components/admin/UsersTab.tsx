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
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import Dropdown from './Dropdown';

interface AdminRecord {
  id: string;
  email: string;
  role: string;
}

interface UserRecord {
  id: string;
  email: string;
  role: string;
  createdAt?: { toDate?: () => Date };
}

export default function UsersTab() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'admin' | 'user'; id: string } | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formType, setFormType] = useState<'admin' | 'user'>('user');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({ id: '', email: '', role: 'editor' });

  const currentUid = auth?.currentUser?.uid || '';

  useEffect(() => {
    const qAdmins = query(collection(db, 'admins'), limit(50));
    const unSubAdmins = onSnapshot(
      qAdmins,
      (snapshot) => {
        setAdmins(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminRecord, 'id'>) }))
        );
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'admins');
        } catch (err) {
          setNotice({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load admins.',
          });
        }
      }
    );

    const qUsers = query(
      collection(db, 'users'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unSubUsers = onSnapshot(
      qUsers,
      (snapshot) => {
        setUsers(
          snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserRecord, 'id'>) }))
        );
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'users');
        } catch (err) {
          setNotice({
            type: 'error',
            message: err instanceof Error ? err.message : 'Unable to load users.',
          });
        }
      }
    );

    return () => {
      unSubAdmins();
      unSubUsers();
    };
  }, []);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => {
      setNotice((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  const openForm = (type: 'admin' | 'user', record?: AdminRecord | UserRecord) => {
    setNotice(null);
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
          showNotice(
            'error',
            'Enter a valid Firebase Auth UID (letters, numbers, hyphens, or underscores).'
          );
          setSaving(false);
          return;
        }

        if (isEditing) {
          await updateDoc(doc(db, 'admins', cleanUid), {
            role: formData.role,
          });
          showNotice('success', `Updated role for admin ${formData.email}.`);
        } else {
          await setDoc(doc(db, 'admins', cleanUid), {
            email: formData.email.trim(),
            role: formData.role,
          });
          showNotice('success', `Assigned admin role to ${formData.email.trim()}.`);
        }
      } else {
        if (isEditing) {
          await updateDoc(doc(db, 'users', formData.id), {
            role: formData.role,
          });
          showNotice('success', `Updated role for ${formData.email}.`);
        } else {
          const id = `user-${Date.now()}`;
          await setDoc(doc(db, 'users', id), {
            email: formData.email.trim(),
            role: formData.role,
            createdAt: serverTimestamp(),
          });
          showNotice('success', `Added staff user ${formData.email.trim()}.`);
        }
      }
      setIsFormOpen(false);
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          formType === 'admin' ? 'admins' : 'users'
        );
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to save user record.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (type: 'admin' | 'user', id: string, email: string) => {
    try {
      await deleteDoc(doc(db, type === 'admin' ? 'admins' : 'users', id));
      setConfirmDelete(null);
      showNotice('success', `Removed ${email}.`);
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `${type === 'admin' ? 'admins' : 'users'}/${id}`
        );
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Failed to delete record.'
        );
      }
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-slate-900 leading-none">
            Administration &amp; Roles
          </h2>
          <p className="text-xs font-bold text-slate-500 mt-2 uppercase tracking-widest">
            Manage staff records and UID-verified administrators
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => openForm('user')}
            className="bg-white border-2 border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:border-slate-300 hover:bg-slate-50 transition shadow-sm flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Add Staff User
          </button>
          <button
            type="button"
            onClick={() => openForm('admin')}
            className="bg-brand-blue border-2 border-brand-blue text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 hover:border-blue-700 transition shadow-sm flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" /> Assign Admin by UID
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-bold ${
            notice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isFormOpen && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden mb-8 border-b-4 border-b-brand-blue">
          <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-b border-slate-200">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800">
              {isEditing ? 'Edit' : 'Add'}{' '}
              {formType === 'admin' ? 'Administrator' : 'Staff User'}
            </h3>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="text-slate-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={saveRecord} className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {formType === 'admin' && (
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                    Firebase Auth UID
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      required
                      type="text"
                      value={formData.id}
                      disabled={isEditing}
                      onChange={(e) =>
                        setFormData({ ...formData, id: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg p-3 pl-10 text-sm font-mono focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all disabled:bg-slate-100 disabled:text-slate-500"
                      placeholder="Paste Firebase Auth user UID"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    Firestore security rules verify administrator permissions by matching the signed-in user&apos;s Firebase UID document.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    required
                    type="email"
                    value={formData.email}
                    disabled={isEditing}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg p-3 pl-10 text-sm focus:ring-2 focus:ring-brand-blue focus:border-brand-blue outline-none transition-all disabled:bg-slate-100 disabled:text-slate-500"
                    placeholder="user@rayansports.com"
                  />
                </div>
                {isEditing && (
                  <p className="text-[10px] uppercase font-bold text-slate-400 mt-1">
                    Email cannot be changed after creation.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                  Role Assignment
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
            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-brand-blue text-white px-8 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition shadow-sm flex items-center gap-2 disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Admins Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-blue" /> System Administrators
            </h3>
          </div>
          {admins.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm font-medium">
              Primary owner (rayansportsofficial@gmail.com) is built into security rules. Assign additional admin UIDs above.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {admins.map((admin) => (
                <div
                  key={admin.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-brand-blue flex items-center justify-center font-black shrink-0">
                      {(admin.email || 'A')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-sm truncate">
                        {admin.email}
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                        {admin.role || 'admin'} &bull;{' '}
                        <span className="font-mono normal-case text-slate-400">
                          {admin.id}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openForm('admin', admin)}
                      className="p-2 text-slate-400 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit role"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {admin.id !== currentUid && (
                      confirmDelete?.type === 'admin' &&
                      confirmDelete.id === admin.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              deleteRecord('admin', admin.id, admin.email)
                            }
                            className="px-2 py-1 bg-red-600 text-white rounded text-[10px] font-black uppercase"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-black uppercase"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ type: 'admin', id: admin.id })
                          }
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete admin"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Users Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-500" /> System Users &amp; Staff
            </h3>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm font-medium animate-pulse">
              Loading users...
            </div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm font-medium">
              No additional staff users found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-black shrink-0">
                      {(user.email || 'U')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-sm truncate">
                        {user.email}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-600 px-2 py-0.5 rounded leading-none">
                          {user.role}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          Added{' '}
                          {user.createdAt?.toDate?.()?.toLocaleDateString() ||
                            'Recently'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openForm('user', user)}
                      className="p-2 text-slate-400 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit role"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {confirmDelete?.type === 'user' &&
                    confirmDelete.id === user.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            deleteRecord('user', user.id, user.email)
                          }
                          className="px-2 py-1 bg-red-600 text-white rounded text-[10px] font-black uppercase"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-black uppercase"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ type: 'user', id: user.id })
                        }
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete user"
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
      </div>
    </div>
  );
}
