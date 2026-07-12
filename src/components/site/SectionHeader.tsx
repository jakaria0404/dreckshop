import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

export function SectionHeader({
  title,
  tabs,
  activeTab,
  onTabChange,
  right,
  showArrows = true,
}: {
  title: string;
  tabs?: string[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  right?: ReactNode;
  showArrows?: boolean;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="flex items-center gap-6">
        <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
          {title}
        </h2>
        {tabs && (
          <div className="hidden items-center gap-5 text-sm md:flex">
            {tabs.map((t, i) => {
              const isActive = activeTab ? t === activeTab : i === 0;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTabChange?.(t)}
                  className={
                    isActive
                      ? "font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }
                >
                  {t}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        {right}
        {showArrows && (
          <>
            <button className="grid h-8 w-8 place-items-center rounded-full border border-border bg-card text-foreground/70 hover:bg-muted/40">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground hover:brightness-110">
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

