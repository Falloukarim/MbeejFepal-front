'use client';

import { useCallback, useEffect, useState } from 'react';
import Layout from '@/components/layout/Layout';
import { getUsers, updateUserRole, type User } from '@/lib/api';
import toast from 'react-hot-toast';
import { ArrowUp, Loader2, Shield } from 'lucide-react';

export default function PromoteAdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const data = await getUsers();
      // ✅ On ne garde que les USER (pas les TECHNICIAN, pas les ADMIN)
      setUsers(data.filter((u) => u.role === 'USER'));
    } catch {
      toast.error('Erreur chargement utilisateurs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const promoteToAdmin = async (userId: string) => {
    if (!confirm('Promouvoir cet utilisateur en administrateur ?')) return;
    setBusyId(userId);
    try {
      await updateUserRole(userId, 'ADMIN'); // ✅ literal 'ADMIN', type OK
      toast.success('Utilisateur promu administrateur');
      await loadUsers();
    } catch {
      toast.error('Erreur lors de la promotion');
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
            Promouvoir des admins
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            {users.length} utilisateur{users.length > 1 ? 's' : ''} éligible
            {users.length > 1 ? 's' : ''} à la promotion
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
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isBusy = busyId === user.id;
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
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => promoteToAdmin(user.id)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 transition disabled:opacity-50"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Promotion...
                            </>
                          ) : (
                            <>
                              <Shield className="w-3.5 h-3.5" />
                              Promouvoir admin
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-10 text-center text-sm text-neutral-500"
                    >
                      Aucun utilisateur éligible à la promotion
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