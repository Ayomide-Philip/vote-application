"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight01Icon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  Shield01Icon,
} from "hugeicons-react";

interface VerificationResult {
  found: true;
  election_title: string;
  election_code: string;
  cast_at: string;
  end_time: string;
  concluded: boolean;
  selections_recorded: number;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function VerifyReceiptPage() {
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "No recorded ballot matches that receipt code.",
        );
        return;
      }

      setResult(data as VerificationResult);
    } catch {
      setError("Network error while checking the receipt. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto px-4 py-12 sm:py-20 flex flex-col items-center">
      <div className="w-full bg-card border-2 border-border p-6 sm:p-8">
        <div className="mb-6 pb-5 border-b-2 border-dashed border-border text-center">
          <h1 className="text-2xl sm:text-3xl font-medium font-heading tracking-tight text-foreground">
            Verify a ballot receipt
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm mt-1.5 leading-relaxed max-w-sm mx-auto">
            Check that your ballot sits in the final tally without revealing your
            choices to anyone.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div>
            <label
              htmlFor="receipt-code"
              className="block text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground mb-1.5"
            >
              Receipt Code or Hash
            </label>
            <input
              id="receipt-code"
              type="text"
              value={code}
              onChange={(event) => {
                setCode(
                  event.target.value
                    .toLowerCase()
                    .replace(/[^a-f0-9]/g, "")
                    .slice(0, 16),
                );
                if (error) setError(null);
              }}
              placeholder="e.g. 8f94a2b10cd47e91"
              aria-describedby="receipt-code-hint"
              maxLength={16}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="text-input code-input h-12 w-full text-sm uppercase [&::placeholder]:text-muted-foreground!"
              required
            />
            <p
              id="receipt-code-hint"
              className="text-xs text-muted-foreground mt-1.5 leading-relaxed"
            >
              The 16-character code shown once after you voted. Only its hash is
              stored, so it cannot be recovered later.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 bg-status-rejected/10 border border-status-rejected/30 text-xs font-medium text-status-rejected flex items-start gap-2 text-left"
            >
              <InformationCircleIcon size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || code.length !== 16}
              className="btn btn-primary group w-full h-12 text-xs font-bold tracking-wider flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <span className="flex items-center gap-2 font-mono text-[11px]">
                  <span className="inline-block w-3 h-3 border-2 border-background border-t-transparent animate-spin" />
                  Checking Receipt...
                </span>
              ) : (
                <>
                  <span>Search Receipt</span>
                  <ArrowRight01Icon size={16} className="btn-arrow-icon" />
                </>
              )}
            </button>
          </div>
        </form>

        {result && (
          <section
            className="mt-6 pt-6 border-t-2 border-dashed border-border text-left"
            aria-live="polite"
          >
            <div
              className={`flex items-center gap-2 ${
                result.concluded ? "text-status-confirmed" : "text-brand"
              }`}
            >
              {result.concluded ? (
                <CheckmarkCircle02Icon size={16} className="shrink-0" />
              ) : (
                <Shield01Icon size={16} className="shrink-0" />
              )}
              <h2 className="text-xs font-bold uppercase tracking-wider font-heading">
                {result.concluded ? "Verified and counted" : "Ballot recorded"}
              </h2>
            </div>

            <p className="mt-3 font-heading text-base font-medium text-foreground wrap-break-word">
              {result.election_title}
            </p>

            <dl className="mt-3 divide-y divide-border/60 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Election code</dt>
                <dd className="font-mono font-semibold text-brand uppercase">
                  {result.election_code}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground shrink-0">Recorded at</dt>
                <dd className="text-right text-foreground tabular-nums">
                  {formatDate(result.cast_at)}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground shrink-0">Status</dt>
                <dd className="text-right text-foreground">
                  {result.concluded
                    ? `Included in final tally · ${result.selections_recorded} selections`
                    : `Counted when voting closes ${formatDate(result.end_time)}`}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
              Your identity is stored separately to prevent duplicate votes.
              This receipt contains no voter name and no candidate choices.
            </p>
          </section>
        )}

        <div className="mt-6 pt-5 border-t border-border/60 text-center text-xs text-muted-foreground">
          <span>Need to cast a ballot? </span>
          <Link href="/login" className="text-brand font-medium hover:underline">
            Sign in to your dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
