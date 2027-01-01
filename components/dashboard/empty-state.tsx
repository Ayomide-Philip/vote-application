import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`bg-card border border-border p-12 h-100 text-center col-span-full flex flex-col items-center justify-center ${className}`}
    >
      <div className="w-12 h-12 mx-auto bg-muted border border-border flex items-center justify-center text-muted-foreground mb-3">
        {icon}
      </div>
      <h3 className="text-base font-heading font-medium text-foreground">
        {title}
      </h3>
      <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto font-sans">
        {description}
      </p>
    </div>
  );
}
