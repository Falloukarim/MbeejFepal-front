'use client';

import { useEffect, useState } from 'react';
import { getQuotaStatus, type QuotaStatus } from '@/lib/api';
import { Infinity as InfinityIcon, Calendar } from 'lucide-react';

export function QuotaWidget({ routerId }: { routerId: number }) {
  const [quota, setQuota] = useState<QuotaStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fetchQuota = async () => {
      try {
        const data = await getQuotaStatus(routerId);
        if (!cancelled) setQuota(data);
      } catch {
        // silencieux
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchQuota();
    const t = setInterval(fetchQuota, 60_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [routerId]);

  if (loading) {
    return <div className="h-32 animate-pulse rounded-xl bg-white/5" />;
  }
  if (!quota) {
    return <p className="text-sm text-neutral-500">Indisponible</p>;
  }

  const dailyUnlimited = quota.daily_quota_gb === 0;
  const dailyPercent = Math.min(100, quota.percent);

  return (
    <div className="space-y-5">
      {/* ─── AUJOURD'HUI ─── */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Aujourd'hui
          </span>
          {dailyUnlimited ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-400">
              <InfinityIcon className="h-3.5 w-3.5" /> Illimité
            </span>
          ) : (
            <span
              className={`text-sm font-bold tabular-nums ${
                quota.is_blocked ? 'text-red-400' : 'text-white'
              }`}
            >
              {quota.used_gb.toFixed(2)} / {quota.daily_quota_gb} Go
            </span>
          )}
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-neutral-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              quota.is_blocked ? 'bg-red-500' : 'bg-amber-500'
            }`}
            style={{ width: `${dailyUnlimited ? 0 : dailyPercent}%` }}
          />
        </div>

        <div className="mt-1.5 flex justify-between text-[11px] text-neutral-500">
          {quota.is_blocked && (
  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/30 px-2.5 py-1 text-[11px] font-semibold text-red-400">
    🔒 Internet coupé — quota dépassé
  </div>
)}
          <span>{quota.date}</span>
          {!dailyUnlimited && <span>{quota.percent.toFixed(0)}%</span>}
        </div>
      </div>

      {/* ─── CE MOIS ─── */}
      <div className="border-t border-neutral-800/60 pt-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <Calendar className="h-3.5 w-3.5" />
            {quota.month_label}
          </span>
          <span className="text-base font-bold tabular-nums text-white">
            {quota.monthly_used_gb.toFixed(2)} Go
          </span>
        </div>
        <p className="mt-1 text-[11px] text-neutral-500">
          Consommation cumulée ce mois-ci
        </p>
      </div>
    </div>
  );
}