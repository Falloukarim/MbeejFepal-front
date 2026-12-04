'use client';

import { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/layout/Layout';
import { getUsers, updateUserRole, type User } from '@/lib/api';
import toast from 'react-hot-toast';
import { Shield, User as UserIcon, Wrench, Loader2 } from 'lucide-react';

const ROLE_BADGE: Record<
  User['role'],
  { label: string; color: string; Icon: typeof Shield }
> = {
  ADMIN: {
    label: 'Admin',
    color: 'bg-orange-500/15 border-orange-500/30 text-orange-400',
    Icon: Shield,
  },
  USER: {
    label: 'Utilisateur',
    color: 'bg-neutral-500/15 border-neutral-500/30 text-neutral-300',
    Icon: UserIcon,
  },
  TECHNICIAN: {
    label: 'Technicien',
    color: 'bg-blue-500/15 border-blue-500/30 text-blue-400',
    Icon: Wrench,
  },
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Erreur chargement utilisateurs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // ✅ Type strict : uniquement ADMIN | USER (aligné sur le backend)
  const handleRoleChange = async (
    userId: string,
    currentRole: 'ADMIN' | 'USER'
  ) => {
    const newRole: 'ADMIN' | 'USER' = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    const label = newRole === 'ADMIN' ? 'administrateur' : 'utilisateur';

    if (!confirm(`Changer le rôle de cet utilisateur en ${label} ?`)) return;

    setBusyId(userId);
    try {
      await updateUserRole(userId, newRole);
      toast.success(`Rôle mis à jour : ${label}`);
      await loadUsers();
    } catch (error: any) {
      const data = error?.response?.data;
      const msg = typeof data === 'string' ? data : data?.message || null;
      toast.error(msg || 'Erreur lors du changement de rôle');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 pt-4 pb-10">
        <header className="mb-6">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Utilisateurs
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            {users.length} utilisateur{users.length > 1 ? 's' : ''} sur la plateforme
          </p>
        </header>

        <div className="rounded-2xl border border-white/10 bg-[#111] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-3 text-left">Nom</th>
                  <th className="px-5 py-3 text-left">Email</th>
                  <th className="px-5 py-3 text-left">Téléphone</th>
                  <th className="px-5 py-3 text-left">Rôle</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
  const badge = ROLE_BADGE[user.role];
  const BadgeIcon = badge.Icon;
  const isBusy = busyId === user.id;

  // ✅ Narrowing via ternaire typé
  const roleForUpdate: 'ADMIN' | 'USER' | null =
    user.role === 'ADMIN' || user.role === 'USER' ? user.role : null;

  return (
    <tr
      key={user.id}
      className="border-t border-white/5 hover:bg-white/[0.02]"
    >
      <td className="px-5 py-4 font-medium text-white">
        {user.name}
      </td>
      <td className="px-5 py-4 text-neutral-400">{user.email}</td>
      <td className="px-5 py-4 text-neutral-400">{user.phone}</td>
      <td className="px-5 py-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badge.color}`}
        >
          <BadgeIcon className="w-3 h-3" />
          {badge.label}
        </span>
      </td>
      <td className="px-5 py-4 text-right">
        {roleForUpdate ? (
          <button
            onClick={() => handleRoleChange(user.id, roleForUpdate)}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-500 hover:text-amber-400 transition disabled:opacity-50"
          >
            {isBusy ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Mise à jour...
              </>
            ) : (
              'Changer le rôle'
            )}
          </button>
        ) : (
          <span className="text-xs italic text-neutral-500">
            Géré via Techniciens
          </span>
        )}
      </td>
    </tr>
  );
})}
                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-neutral-500"
                    >
                      Aucun utilisateur
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}