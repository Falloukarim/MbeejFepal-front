'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import { getProfiles, deleteProfile, getRouter, type HotspotProfile, type Router } from '@/lib/api';
import Link from 'next/link';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/ui/ConfirmModal';
import GrantAccessModal from '@/components/GrantAccessModal';
import { useSubscription } from '@/app/context/SubscriptionContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';

type Filter = 'all' | 'active' | 'inactive';

const formatDuration = (minutes: number) => {
  if (!minutes || minutes <= 0) return '—';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  return h ? `${d} j ${h} h` : `${d} jour${d > 1 ? 's' : ''}`;
};

const formatAmount = (price: number) => (price ?? 0).toLocaleString('fr-FR');

export default function RouterProfilesPage() {
  const params = useParams();
  const router = useRouter();

  // ✅ Fix : NaN guard (identique à tickets/page.tsx)
  const rawId = params?.id ? parseInt(params.id as string, 10) : NaN;
  const routerId = Number.isFinite(rawId) ? rawId : null;

  const [profiles, setProfiles] = useState<HotspotProfile[]>([]);
  const [currentRouter, setCurrentRouter] = useState<Router | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [toDelete, setToDelete] = useState<HotspotProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showGrantModal, setShowGrantModal] = useState(false);

  const { status: subscriptionStatus } = useSubscription();
  const canWrite = subscriptionStatus?.active ?? false;

  const guardWrite = (e: React.MouseEvent, action = 'effectuer cette action') => {
    if (!canWrite) {
      e.preventDefault();
      toast.error(`Renouvelez votre abonnement pour ${action}.`);
      return false;
    }
    return true;
  };

  const openGrantModal = () => {
    if (!routerId) {
      toast.error('Routeur introuvable.');
      return;
    }
    if (!canWrite) {
      toast.error('Renouvelez votre abonnement pour accorder un accès.');
      return;
    }
    setShowGrantModal(true);
  };

  useEffect(() => {
    if (!routerId) return;
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routerId]);

  const loadData = async () => {
    if (!routerId) return;
    try {
      const [routerData, profilesData] = await Promise.all([
        getRouter(routerId),
        getProfiles(routerId),
      ]);

      const adaptedRouter: Router = {
        id: (routerData as any).ID ?? (routerData as any).id,
        name: (routerData as any).Name ?? (routerData as any).name ?? '',
        config_token: (routerData as any).ConfigToken ?? (routerData as any).config_token ?? '',
        is_active: (routerData as any).IsActive ?? (routerData as any).is_active ?? false,
        last_seen: (routerData as any).LastSeen ?? (routerData as any).last_seen ?? null,
        created_at: (routerData as any).CreatedAt ?? (routerData as any).created_at ?? '',
      };

      const transformedProfiles: HotspotProfile[] = Array.isArray(profilesData)
        ? profilesData.map((item: any): HotspotProfile => ({
            id: item.ID ?? item.id,
            router_id: item.RouterID ?? item.router_id,
            profile_name: item.ProfileName ?? item.profile_name,
            duration_minutes: item.DurationMinutes ?? item.duration_minutes,
            price: item.Price ?? item.price,
            currency: item.Currency ?? item.currency ?? 'XOF',
            bandwidth_limit: item.BandwidthLimit ?? item.bandwidth_limit,
            max_devices: item.MaxDevices ?? item.max_devices ?? 1,
            is_active: item.IsActive ?? item.is_active ?? false,
            created_at: item.CreatedAt ?? item.created_at,
            updated_at: item.UpdatedAt ?? item.updated_at,
          }))
        : [];

      setCurrentRouter(adaptedRouter);
      setProfiles(transformedProfiles);
    } catch {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteProfile(toDelete.id);
      toast.success('Forfait supprimé');
      setToDelete(null);
      loadData();
    } catch {
      toast.error('Erreur lors de la suppression');
    } finally {
      setDeleting(false);
    }
  };

  const requestDelete = (profile: HotspotProfile) => {
    if (!canWrite) {
      toast.error('Renouvelez votre abonnement pour supprimer un forfait.');
      return;
    }
    setToDelete(profile);
  };

  const stats = useMemo(() => {
    const active = profiles.filter((p) => p.is_active).length;
    return { total: profiles.length, active, inactive: profiles.length - active };
  }, [profiles]);

  const visible = useMemo(() => {
    if (filter === 'active') return profiles.filter((p) => p.is_active);
    if (filter === 'inactive') return profiles.filter((p) => !p.is_active);
    return profiles;
  }, [profiles, filter]);

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'Tous', count: stats.total },
    { key: 'active', label: 'Actifs', count: stats.active },
    { key: 'inactive', label: 'Inactifs', count: stats.inactive },
  ];

  const routerDisplayName =
    currentRouter?.name?.trim() || (loading ? 'Chargement…' : 'Routeur');

  if (loading) {
    return (
      <Layout>
        <LoadingSpinner message="Chargement des forfaits..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mx-auto w-full max-w-6xl pb-28">
        <header className="sticky top-0 z-30 -mx-4 mb-6 flex items-end justify-between gap-3 border-b border-neutral-800/60 bg-[#0a0a0a]/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => router.back()}
              aria-label="Retour"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-white active:scale-90"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-orange-500">Forfaits</p>
              <h1 className="mt-0.5 truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                {routerDisplayName}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={openGrantModal}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition-all sm:px-4 sm:text-sm ${
                canWrite
                  ? 'bg-amber-500 text-black active:scale-95'
                  : 'bg-white/5 text-gray-500 cursor-not-allowed'
              }`}
              title={!canWrite ? 'Renouvelez votre abonnement' : ''}
            >
              🔑 Accès direct par MAC
            </button>

            <Link
              href={canWrite ? `/profiles/new?router_id=${routerId}` : '#'}
              onClick={(e) => guardWrite(e, 'créer un forfait')}
              className={`hidden shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all sm:inline-flex ${
                canWrite
                  ? 'bg-[#d97706] text-white shadow-lg shadow-amber-600/20 hover:bg-[#b45309] active:scale-95'
                  : 'bg-white/5 text-gray-500 cursor-not-allowed'
              }`}
              title={!canWrite ? 'Renouvelez votre abonnement' : ''}
            >
              <span className="text-lg leading-none">+</span>
              Nouveau forfait
            </Link>
          </div>
        </header>

        {profiles.length > 0 && (
          <div className="mb-6 grid grid-cols-3 gap-3">
            {[
              { label: 'Total', value: stats.total, color: 'text-white' },
              { label: 'Actifs', value: stats.active, color: 'text-green-400' },
              { label: 'Inactifs', value: stats.inactive, color: 'text-neutral-400' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-neutral-800/80 bg-[#111] px-4 py-3">
                <div className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.value}</div>
                <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-neutral-500">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {profiles.length > 0 && (
          <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  filter === f.key
                    ? 'bg-orange-500/15 text-orange-400 ring-1 ring-orange-500/30'
                    : 'text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200'
                }`}
              >
                {f.label}
                <span className={`ml-2 text-xs ${filter === f.key ? 'text-orange-400/70' : 'text-neutral-600'}`}>
                  {f.count}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((profile) => (
            <article
              key={profile.id}
              className={`group relative overflow-hidden rounded-2xl border bg-[#111] transition-colors ${
                profile.is_active ? 'border-orange-500/20' : 'border-neutral-800/80'
              }`}
            >
              {profile.is_active && (
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/60 to-transparent" />
              )}

              <div className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span className={`h-1.5 w-1.5 rounded-full ${profile.is_active ? 'bg-green-400 animate-pulse' : 'bg-neutral-500'}`} />
                    <span className={profile.is_active ? 'text-green-400' : 'text-neutral-400'}>
                      {profile.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-neutral-600">#{profile.id}</span>
                </div>

                <h3 className="truncate text-base font-semibold text-white">{profile.profile_name}</h3>
                <div className="mt-1 mb-4 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums tracking-tight text-orange-400">
                    {formatAmount(profile.price)}
                  </span>
                  <span className="text-xs font-medium text-orange-400/60">{profile.currency}</span>
                </div>

                <div className="mb-4 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-neutral-300 ring-1 ring-white/5">
                    {formatDuration(profile.duration_minutes)}
                  </span>
                  {profile.bandwidth_limit && (
                    <span className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-neutral-300 ring-1 ring-white/5">
                      {profile.bandwidth_limit}
                    </span>
                  )}
                   <span
  className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-neutral-300 ring-1 ring-white/5"
  title="Nombre de codes générés par achat — 1 code = 1 appareil"
>
  {profile.max_devices} code{profile.max_devices > 1 ? 's' : ''}
</span>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-neutral-800/60 pt-4">
                  <Link
                    href={canWrite ? `/profiles/${profile.id}` : '#'}
                    onClick={(e) => guardWrite(e, 'modifier un forfait')}
                    className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                      canWrite
                        ? 'text-orange-400 ring-1 ring-orange-500/20 hover:bg-orange-500/10 active:scale-95'
                        : 'text-gray-600 ring-1 ring-white/5 cursor-not-allowed'
                    }`}
                    title={!canWrite ? 'Renouvelez votre abonnement' : ''}
                  >
                    Modifier
                  </Link>
                  <button
                    onClick={() => requestDelete(profile)}
                    className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                      canWrite
                        ? 'text-neutral-400 ring-1 ring-neutral-700/60 hover:bg-red-500/10 hover:text-red-400 active:scale-95'
                        : 'text-gray-600 ring-1 ring-white/5 cursor-not-allowed'
                    }`}
                    title={!canWrite ? 'Renouvelez votre abonnement' : ''}
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </article>
          ))}
          {profiles.length === 0 && (
            <div className="col-span-full flex flex-col items-center rounded-2xl border border-neutral-800/80 bg-[#111] px-6 py-16 text-center">
              <div className="mb-4 text-3xl text-neutral-700">
                <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <path d="M7 7h.01" />
                </svg>
              </div>
              <h2 className="mb-1 text-base font-semibold text-white">Aucun forfait</h2>
              <p className="mb-6 max-w-xs text-sm text-neutral-500">
                Créez le premier forfait de ce routeur pour commencer à vendre l'accès WiFi.
              </p>
              <Link
                href={canWrite ? `/profiles/new?router_id=${routerId}` : '#'}
                onClick={(e) => guardWrite(e, 'créer un forfait')}
                className={`inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition-transform ${
                  canWrite
                    ? 'bg-[#d97706] text-white shadow-lg shadow-amber-600/20 active:scale-95'
                    : 'bg-white/5 text-gray-500 cursor-not-allowed'
                }`}
                title={!canWrite ? 'Renouvelez votre abonnement' : ''}
              >
                <span className="text-lg leading-none">+</span>
                Créer un forfait
              </Link>
            </div>
          )}

          {profiles.length > 0 && visible.length === 0 && (
            <div className="col-span-full rounded-2xl border border-neutral-800/80 bg-[#111] py-12 text-center text-sm text-neutral-500">
              Aucun forfait dans cette catégorie
            </div>
          )}
        </div>
      </div>

      {profiles.length > 0 && (
        <Link
          href={canWrite ? `/profiles/new?router_id=${routerId}` : '#'}
          onClick={(e) => guardWrite(e, 'créer un forfait')}
          aria-label="Nouveau forfait"
          className={`fixed bottom-6 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full text-3xl font-light shadow-xl transition-transform sm:hidden ${
            canWrite
              ? 'bg-[#d97706] text-white shadow-amber-600/40 active:scale-90'
              : 'bg-white/10 text-gray-500 cursor-not-allowed'
          }`}
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
          title={!canWrite ? 'Renouvelez votre abonnement' : ''}
        >
          +
        </Link>
      )}

      <ConfirmModal
        isOpen={toDelete !== null}
        title="Supprimer ce forfait ?"
        message={`« ${toDelete?.profile_name} » sera définitivement supprimé. Cette action est irréversible et empêchera les futurs achats de ce forfait.`}
        confirmText="Oui, supprimer"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        isLoading={deleting}
      />

      {routerId !== null && (
        <GrantAccessModal
          routerId={routerId}
          profiles={profiles}
          isOpen={showGrantModal}
          onClose={() => setShowGrantModal(false)}
          onSuccess={loadData}
        />
      )}
    </Layout>
  );
}