import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { ArrowLeft01Icon, Home01Icon } from "hugeicons-react";

interface ElectionNotFoundProps {
  electionId?: string;
  title?: string;
  message?: string;
}

export function ElectionNotFound({
  electionId,
  title = "Election not found",
  message = "This election doesn't exist, was removed, or you don't have access to view it.",
}: ElectionNotFoundProps) {
  return (
    <div className="min-h-screen bg-background text-foreground site-grid-bg flex flex-col">
      <header className="h-16 border-b-2 border-border bg-background/95 backdrop-blur-sm px-4 sm:px-8 flex items-center justify-between">
        <Link
          href="/dashboard"
          className="font-heading font-bold text-xl tracking-tight text-foreground hover:opacity-90 transition-opacity flex items-center"
        >
          ballot<span className="text-brand">.</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-status-rejected/30 bg-status-rejected/10 text-status-rejected font-sans text-[11px] font-semibold uppercase tracking-wider">
            404 • Unavailable
          </div>

          <div className="space-y-3">
            <div className="text-6xl sm:text-7xl font-heading font-bold tracking-tight text-foreground leading-none">
              404<span className="text-brand">.</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
              {title}
            </h1>
            <p className="text-xs sm:text-sm font-sans text-muted-foreground leading-relaxed max-w-md mx-auto">
              {message}
            </p>
          </div>

          {electionId && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-border/70 bg-muted/20 text-[11px] font-sans text-muted-foreground max-w-full">
              <span className="shrink-0">ID:</span>
              <span className="text-foreground truncate">{electionId}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="btn btn-primary h-10 px-6 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft01Icon size={15} />
              <span>Back to Dashboard</span>
            </Link>
            <Link
              href="/"
              className="btn btn-secondary h-10 px-5 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home01Icon size={15} />
              <span>Home</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
