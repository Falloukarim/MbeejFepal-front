'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MoreHorizontal } from 'lucide-react';
import { User } from '@/lib/api'; // ✅ Import User
// ✅ Import du filtre
import { primaryNav, secondaryNav, adminNav, isActivePath, filterNavByRole } from './navigation';

interface BottomNavProps {
  onMenuClick: () => void;
  isMenuOpen: boolean;
  user: User | null; // ✅ Ajout de user
}

export default function BottomNav({ onMenuClick, isMenuOpen, user }: BottomNavProps) {
  const pathname = usePathname();

  // ✅ On filtre la nav principale
  const allowedPrimaryNav = filterNavByRole(primaryNav, user?.role);
  
  // ✅ Pour le technicien, on filtre aussi le tiroir pour voir s'il y a quelque chose dedans
  const allowedSecondaryNav = filterNavByRole(secondaryNav, user?.role);
  const allowedAdminNav = filterNavByRole(adminNav, user?.role);
  const hasMorePages = allowedSecondaryNav.length > 0 || allowedAdminNav.length > 0;

  const onMorePage = [...allowedSecondaryNav, ...allowedAdminNav].some((n) => isActivePath(pathname, n.href));

  // ✅ Adaptation dynamique de la grille (4 colonnes pour le technicien, 5 pour le patron)
  const totalColumns = allowedPrimaryNav.length + (hasMorePages ? 1 : 0);
  const gridClass = totalColumns === 4 ? 'grid-cols-4' : totalColumns === 3 ? 'grid-cols-3' : 'grid-cols-5';

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0a0a0a]/85 backdrop-blur-xl border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${gridClass} px-2 pt-1.5 pb-1.5 max-w-xl mx-auto`}>
        {allowedPrimaryNav.map((item) => {
          const active = isActivePath(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center gap-0.5 min-h-14 rounded-2xl active:scale-95 transition-transform"
            >
              {active && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-amber-500" />}
              <span className={`w-11 h-8 flex items-center justify-center rounded-full transition-all ${active ? 'bg-amber-500/15 text-amber-400' : 'text-gray-500'}`}>
                <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.4 : 2} />
              </span>
              <span className={`text-[10px] font-bold ${active ? 'text-amber-400' : 'text-gray-500'}`}>{item.short}</span>
            </Link>
          );
        })}

        {hasMorePages && (
          <button
            type="button"
            onClick={onMenuClick}
            className="relative flex flex-col items-center justify-center gap-0.5 min-h-14 rounded-2xl active:scale-95 transition-transform"
          >
            {(isMenuOpen || onMorePage) && <span className="absolute -top-1.5 h-1 w-8 rounded-full bg-amber-500" />}
            <span className={`w-11 h-8 flex items-center justify-center rounded-full transition-all ${isMenuOpen || onMorePage ? 'bg-amber-500/15 text-amber-400' : 'text-gray-500'}`}>
              <MoreHorizontal className="w-[22px] h-[22px]" />
            </span>
            <span className={`text-[10px] font-bold ${isMenuOpen || onMorePage ? 'text-amber-400' : 'text-gray-500'}`}>Plus</span>
          </button>
        )}
      </div>
    </nav>
  );
}