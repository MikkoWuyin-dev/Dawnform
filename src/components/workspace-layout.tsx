import type { ReactNode } from "react";

export interface WorkspaceLayoutProps {
  /** Persistent desktop navigation region. */
  sidebar?: ReactNode;
  /** Optional compact navigation rendered in a native disclosure on narrow screens. */
  mobileNavigation?: ReactNode;
  /** Top-level header slot. */
  header?: ReactNode;
  children: ReactNode;
  sidebarLabel?: string;
  className?: string;
  minHeight?: string | number;
}

/** Route-agnostic workspace frame; navigation and page behavior remain consumer-owned. */
export function WorkspaceLayout({
  sidebar,
  mobileNavigation,
  header,
  children,
  sidebarLabel = "Primary navigation",
  className = "",
  minHeight = "100dvh",
}: WorkspaceLayoutProps) {
  return (
    <div className={`bg-background text-foreground ${className}`.trim()} style={{ minHeight }}>
      {mobileNavigation && (
        <details className="border-b border-border/70 bg-surface lg:hidden">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Navigation</summary>
          <div className="border-t border-border/60 px-3 py-3">{mobileNavigation}</div>
        </details>
      )}
      <div className="flex" style={{ minHeight }}>
        {sidebar && (
          <aside aria-label={sidebarLabel} className="hidden w-64 shrink-0 border-r border-border/70 bg-surface lg:block">
            {sidebar}
          </aside>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          {header && <header className="sticky top-0 z-20 shrink-0 border-b border-border/70 bg-background/90 backdrop-blur">{header}</header>}
          <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
