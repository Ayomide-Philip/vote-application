"use client";

import { useState } from "react";
import Link from "next/link";
import { gooeyToast } from "goey-toast";

interface CreatePositionFormProps {
  electionId: string;
  electionStartTime: string;
  existingTitles: string[];
}

function toLocalDateTimeValue(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function CreatePositionForm({
  electionId,
  electionStartTime,
  existingTitles,
}: CreatePositionFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<"single" | "multiple">("single");
  const [maxSelections, setMaxSelections] = useState(2);
  const [allowApplications, setAllowApplications] = useState(false);
  const [applicationStartTime, setApplicationStartTime] = useState("");
  const [applicationEndTime, setApplicationEndTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const electionStartLocal = toLocalDateTimeValue(electionStartTime);
  const nowLocal = toLocalDateTimeValue(new Date().toISOString());

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      gooeyToast.error("Title must be between 3 and 100 characters.");
      return;
    }

    if (
      existingTitles.some(
        (existingTitle) =>
          existingTitle.toLowerCase() === cleanTitle.toLowerCase(),
      )
    ) {
      gooeyToast.error("A position with this title already exists.");
      return;
    }

    if (!cleanDescription || cleanDescription.length > 255) {
      gooeyToast.error("Description must be between 1 and 255 characters.");
      return;
    }

    let applicationStartIso: string | null = null;
    let applicationEndIso: string | null = null;

    if (allowApplications) {
      if (!applicationStartTime || !applicationEndTime) {
        gooeyToast.error("Set both application dates to enable applications.");
        return;
      }

      const applicationStart = new Date(applicationStartTime);
      const applicationEnd = new Date(applicationEndTime);
      const electionStart = new Date(electionStartTime);
      const now = new Date();

      if (
        Number.isNaN(applicationStart.getTime()) ||
        Number.isNaN(applicationEnd.getTime()) ||
        applicationStart >= applicationEnd
      ) {
        gooeyToast.error("Application end time must be after its start time.");
        return;
      }

      if (applicationStart.getTime() < now.getTime() - 60_000) {
        gooeyToast.error("Application start time cannot be in the past.");
        return;
      }

      if (applicationEnd.getTime() < now.getTime() - 60_000) {
        gooeyToast.error("Application end time cannot be in the past.");
        return;
      }

      if (applicationEnd >= electionStart) {
        gooeyToast.error("Applications must close before the election starts.");
        return;
      }

      applicationStartIso = applicationStart.toISOString();
      applicationEndIso = applicationEnd.toISOString();
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/positions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            description: cleanDescription,
            mode,
            max_selections: mode === "single" ? 1 : maxSelections,
            allow_applications: allowApplications,
            application_start_time: applicationStartIso,
            application_end_time: applicationEndIso,
          }),
        },
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        gooeyToast.error(result.error || "Unable to create position.");
        return;
      }

      gooeyToast.success(result.message || "Position created successfully.");
      if (result.position) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = `/dashboard/elections/${encodeURIComponent(electionId)}/positions`;
      }
    } catch {
      gooeyToast.error("Network error while creating position.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-left">
      <div className="flex items-center justify-between gap-4 border-b-2 border-border pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
            Add Position
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
            Set the position details and how candidates can be selected.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 border border-border bg-card p-5 sm:p-7"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="position-title"
            className="block text-xs font-sans font-medium text-foreground"
          >
            Position title
          </label>
          <input
            id="position-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            placeholder="e.g. Treasurer"
            className="text-input h-10 w-full text-xs font-sans"
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="position-description"
            className="block text-xs font-sans font-medium text-foreground"
          >
            Description
          </label>
          <textarea
            id="position-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={4}
            maxLength={255}
            placeholder="Describe the responsibilities of this position."
            className="text-input w-full resize-none p-3 text-xs font-sans"
            disabled={isSubmitting}
            required
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-sans font-medium text-foreground">
            Selection mode
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {(["single", "multiple"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                disabled={isSubmitting}
                aria-pressed={mode === value}
                className={`border px-3 py-2.5 text-xs font-sans transition-colors cursor-pointer disabled:opacity-50 ${
                  mode === value
                    ? "border-brand bg-brand/10 text-foreground"
                    : "border-border bg-muted/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                {value === "single" ? "Single choice" : "Multiple choice"}
              </button>
            ))}
          </div>
        </fieldset>

        {mode === "single" ? (
          <p className="text-xs text-muted-foreground">
            Voters can select one candidate for this position.
          </p>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="position-max-selections"
              className="block text-xs font-sans font-medium text-foreground"
            >
              Maximum candidates each voter can select
            </label>
            <input
              id="position-max-selections"
              type="number"
              min={2}
              step={1}
              value={maxSelections}
              onChange={(event) =>
                setMaxSelections(Number(event.target.value))
              }
              className="text-input h-10 w-full text-xs font-sans sm:max-w-48"
              disabled={isSubmitting}
              required
            />
            <p className="text-[11px] font-sans text-muted-foreground">
              Choose at least two. Voters may choose up to this number.
            </p>
          </div>
        )}

        <div className="space-y-4 border-t border-border pt-5">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={allowApplications}
              onChange={(event) => setAllowApplications(event.target.checked)}
              disabled={isSubmitting}
              className="mt-0.5 accent-brand"
            />
            <span className="space-y-1">
              <span className="block text-xs font-sans font-medium text-foreground">
                Allow users to apply for this position
              </span>
              <span className="block text-[11px] font-sans text-muted-foreground">
                Turn this off if candidates for this position will be added by
                an administrator.
              </span>
            </span>
          </label>

          {allowApplications && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="application-start"
                  className="block text-xs font-sans font-medium text-foreground"
                >
                  Applications open
                </label>
                <input
                  id="application-start"
                  type="datetime-local"
                  value={applicationStartTime}
                  onChange={(event) =>
                    setApplicationStartTime(event.target.value)
                  }
                  min={nowLocal}
                  max={electionStartLocal}
                  disabled={isSubmitting}
                  required
                  className="text-input h-10 w-full px-3 text-xs font-sans"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="application-end"
                  className="block text-xs font-sans font-medium text-foreground"
                >
                  Applications close
                </label>
                <input
                  id="application-end"
                  type="datetime-local"
                  value={applicationEndTime}
                  onChange={(event) =>
                    setApplicationEndTime(event.target.value)
                  }
                  min={applicationStartTime || nowLocal}
                  max={electionStartLocal}
                  disabled={isSubmitting}
                  required
                  className="text-input h-10 w-full px-3 text-xs font-sans"
                />
              </div>
              <p className="sm:col-span-2 text-[11px] font-sans text-muted-foreground">
                Application times cannot be in the past and must close before
                the election starts ({new Date(electionStartTime).toLocaleString()}).
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-border pt-5">
          <Link
            href={`/dashboard/elections/${encodeURIComponent(electionId)}/positions`}
            className="btn btn-secondary h-10 px-4 text-xs text-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary h-10 px-5 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? "Creating..." : "Create Position"}
          </button>
        </div>
      </form>
    </div>
  );
}
