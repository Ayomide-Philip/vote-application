"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import {
  CheckmarkCircle02Icon,
  LockKeyIcon,
  Mail01Icon,
  Shield01Icon,
} from "hugeicons-react";

interface AccountData {
  fullname: string;
  email: string;
  domain: string;
  image_url: string | null;
  is_verified: boolean | null;
  provider: string | null;
}

const inputClass =
  "text-input h-11 w-full text-xs font-sans disabled:opacity-70";

export default function SettingsPage() {
  const router = useRouter();
  const [account, setAccount] = useState<AccountData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fullname, setFullname] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAccount() {
      try {
        const response = await fetch("/api/account", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Unable to load your account.");
          return;
        }
        const profile = data as AccountData;
        setAccount(profile);
        setFullname(profile.fullname ?? "");
        setImageUrl(profile.image_url ?? "");
      } catch {
        if (!cancelled) setError("Unable to load your account.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadAccount();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleProfileSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setError(null);
    setIsSavingProfile(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullname, image_url: imageUrl }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Unable to update your profile.");
        return;
      }
      const updated = data.account as AccountData;
      setAccount(updated);
      setFullname(updated.fullname);
      setImageUrl(updated.image_url ?? "");
      const csrfResponse = await fetch("/api/auth/csrf");
      const { csrfToken } = await csrfResponse.json();
      const sessionResponse = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csrfToken,
          data: { name: updated.fullname, image: updated.image_url ?? "" },
        }),
      });
      if (!sessionResponse.ok) {
        setError("Profile saved, but your session could not be refreshed.");
        return;
      }
      router.refresh();
      gooeyToast.success("Account profile updated.");
    } catch {
      setError("Network error while updating your profile.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setError(null);
    setIsSavingPassword(true);

    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Unable to change your password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      gooeyToast.success("Password updated.");
    } catch {
      setError("Network error while changing your password.");
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="space-y-8 text-left">
      <div className="pb-6 border-b-2 border-border">
        <h1 className="text-2xl sm:text-3xl font-medium font-heading tracking-tight text-foreground">
          Settings &amp; Access Controls
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Manage your account profile, institutional domain, and sign-in
          credentials.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-status-rejected/30 bg-status-rejected/10 p-4 text-sm text-status-rejected"
        >
          {error}
        </div>
      )}

      {isLoading && (
        <div className="bg-card border-2 border-border p-6 text-sm text-muted-foreground animate-pulse">
          Loading account settings...
        </div>
      )}

      {account && (
        <>
          <form
            onSubmit={handleProfileSubmit}
            className="bg-card border-2 border-border p-6 space-y-6"
          >
            <h2 className="text-lg font-heading font-medium text-foreground pb-3 border-b border-border/60">
              Institutional Account Affiliation
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-fullname"
                  className="text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground"
                >
                  Full Legal Name
                </label>
                <input
                  id="settings-fullname"
                  type="text"
                  value={fullname}
                  onChange={(event) => setFullname(event.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-email"
                  className="text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground"
                >
                  Institutional Email
                </label>
                <div className="relative">
                  <input
                    id="settings-email"
                    type="email"
                    readOnly
                    value={account.email}
                    className={`${inputClass} font-mono bg-muted/40 pl-9!`}
                  />
                  <Mail01Icon
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-brand"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="settings-image"
                  className="text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground"
                >
                  Profile Image URL
                </label>
                <input
                  id="settings-image"
                  type="url"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 p-3.5 bg-brand/5 border border-brand/20 text-xs">
              <Shield01Icon size={18} className="text-brand shrink-0" />
              <p className="text-muted-foreground">
                Institutional domain{" "}
                <span className="font-mono text-brand font-semibold">
                  @{account.domain}
                </span>
                . Your email is fixed to preserve election eligibility.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={
                  isSavingProfile ||
                  (fullname.trim() === account.fullname &&
                    imageUrl.trim() === (account.image_url ?? ""))
                }
                className="btn btn-primary h-10 px-5 text-xs font-bold disabled:opacity-50"
              >
                {isSavingProfile ? "Saving..." : "Save profile"}
              </button>
            </div>
          </form>

          {account.provider === "credentials" && (
            <form
              onSubmit={handlePasswordSubmit}
              className="bg-card border-2 border-border p-6 space-y-6"
            >
              <h2 className="text-lg font-heading font-medium text-foreground pb-3 border-b border-border/60">
                Change Password
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-current-password"
                    className="text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground"
                  >
                    Current Password
                  </label>
                  <input
                    id="settings-current-password"
                    type="password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-new-password"
                    className="text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground"
                  >
                    New Password
                  </label>
                  <input
                    id="settings-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    minLength={8}
                    required
                    className={inputClass}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    At least 8 characters.
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    isSavingPassword ||
                    !currentPassword ||
                    newPassword.length < 8
                  }
                  className="btn btn-secondary h-10 px-5 text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                >
                  <LockKeyIcon size={14} />
                  <span>
                    {isSavingPassword ? "Updating..." : "Update password"}
                  </span>
                </button>
              </div>
            </form>
          )}

          <div className="bg-card border-2 border-border p-6 space-y-4">
            <h2 className="text-lg font-heading font-medium text-foreground pb-3 border-b border-border/60">
              Voter Identity Decoupling Policy
            </h2>

            <div className="space-y-4 text-xs leading-relaxed text-muted-foreground">
              <div className="flex items-start gap-3">
                <CheckmarkCircle02Icon
                  size={18}
                  className="text-status-confirmed shrink-0 mt-0.5"
                />
                <div>
                  <strong className="text-foreground block font-heading text-sm">
                    Blind Signature Guarantee
                  </strong>
                  Your institutional identity authorizes ballot issuance, but is
                  stored separately from the ballot itself.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <LockKeyIcon size={18} className="text-brand shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground block font-heading text-sm">
                    Private Receipts
                  </strong>
                  A 16-character receipt code is shown once when you vote. Only
                  its hash is stored, so it can be verified publicly without
                  revealing your identity or choices.
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
