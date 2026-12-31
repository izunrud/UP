import { Activity, Dumbbell, List } from 'lucide-react';
import type { ActiveTab } from '../types/workout';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  keyboardOpen?: boolean;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Dumbbell }[] = [
  { id: 'workout', label: 'Тренировка', icon: Dumbbell },
  { id: 'history', label: 'История', icon: List },
  { id: 'progress', label: 'Статистика', icon: Activity },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  keyboardOpen = false,
}: BottomNavProps) {
  if (keyboardOpen) return null;

  return (
    <nav
      aria-label="Нижняя навигация"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#111111]/95 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid h-[58px] max-w-lg grid-cols-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 px-2 text-[11px] font-semibold tracking-wide whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#10E881] active:scale-[0.97] ${
                active ? 'text-[#10E881]' : 'text-[#71717A] hover:text-[#A1A1AA]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/4 right-1/4 h-[2.5px] rounded-b-full bg-[#10E881]"
                />
              )}
              <Icon
                className="h-[22px] w-[22px]"
                strokeWidth={active ? 2.4 : 2}
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
