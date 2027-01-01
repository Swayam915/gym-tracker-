"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Play, PlayCircle, Search, X } from "lucide-react";
import {
  getYoutubeEmbedUrl,
  getYoutubeSearchUrl,
  getYoutubeThumbnailUrl,
  getYoutubeWatchUrl,
  type FormExerciseItem,
} from "@/lib/data/correct-form-videos";

export function CorrectFormClient({
  exercises,
  featuredIds,
}: {
  exercises: FormExerciseItem[];
  featuredIds: string[];
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FormExerciseItem | null>(null);

  const trimmed = query.trim().toLowerCase();

  const displayed = useMemo(() => {
    if (!trimmed) {
      const byId = new Map(exercises.map((e) => [e.id, e]));
      const featured = featuredIds
        .map((id) => byId.get(id))
        .filter((e): e is FormExerciseItem => Boolean(e))
        .slice(0, 6);
      return featured.length > 0 ? featured : exercises.slice(0, 6);
    }
    return exercises.filter(
      (e) =>
        e.name.toLowerCase().includes(trimmed) ||
        e.primaryMuscle.toLowerCase().includes(trimmed) ||
        e.equipment.toLowerCase().includes(trimmed),
    );
  }, [exercises, featuredIds, trimmed]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  const embedUrl = selected?.youtubeId ? getYoutubeEmbedUrl(selected.youtubeId) : null;
  const watchUrl = selected?.youtubeId ? getYoutubeWatchUrl(selected.youtubeId) : null;

  return (
    <div className="il-stack">
      {/* Header & Quote */}
      <div className="il-page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="il-page-title">Correct Form</h1>
          <p className="mt-1 text-[15px] italic" style={{ color: "var(--text-secondary)" }}>
            &ldquo;Find the correct form of the exercise.&rdquo;
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
          style={{ color: "var(--text-muted)" }}
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search any exercise, muscle, or equipment…"
          aria-label="Search exercises for form reference videos"
          className="input !pl-10 !pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      {/* Section Label */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <h2 className="flex items-center gap-2 text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
          <PlayCircle className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} aria-hidden />
          <span>YouTube-based reference videos</span>
        </h2>
        {trimmed && (
          <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            {displayed.length} result{displayed.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {/* Flashcards: 3 above & 3 below by default; full search results when typing */}
      {displayed.length === 0 ? (
        <div className="card py-10 text-center">
          <p className="font-semibold">No matching exercises found</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Try another name or clear your search to view featured exercises.
          </p>
          <button type="button" onClick={() => setQuery("")} className="btn btn-secondary btn-sm mt-4">
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayed.map((ex) => {
            const thumb = ex.youtubeId ? getYoutubeThumbnailUrl(ex.youtubeId) : null;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelected(ex)}
                className="card card-3d group flex flex-col overflow-hidden !p-0 text-left"
              >
                <div
                  className="relative aspect-video w-full overflow-hidden"
                  style={{ background: "var(--bg-input)" }}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`${ex.name} tutorial thumbnail`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center gap-1.5"
                      style={{
                        background:
                          "radial-gradient(circle at 50% 45%, var(--accent-soft), var(--bg-input) 75%)",
                        color: "var(--accent)",
                      }}
                    >
                      <PlayCircle className="h-9 w-9 opacity-85" aria-hidden />
                      <span className="text-[11px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                        Search on YouTube
                      </span>
                    </div>
                  )}

                  {thumb && (
                    <span
                      className="absolute inset-0 flex items-center justify-center transition"
                      style={{ background: "rgba(0, 0, 0, 0.28)" }}
                    >
                      <span
                        className="flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition group-hover:scale-110"
                        style={{
                          background: "var(--accent)",
                          color: "var(--accent-text)",
                        }}
                      >
                        <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden />
                      </span>
                    </span>
                  )}
                </div>

                <div className="px-3.5 py-3">
                  <p className="truncate text-[14.5px] font-bold" style={{ color: "var(--text-primary)" }}>
                    {ex.name}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Video Pop-up Modal */}
      {selected && (
        <div
          className="il-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cf-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="il-modal" style={{ maxWidth: 720 }}>
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="cf-modal-title" className="truncate text-lg font-extrabold">
                  {selected.name}
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                  {selected.primaryMuscle} · {selected.equipment}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm shrink-0"
                onClick={() => setSelected(null)}
                aria-label="Close video popup"
              >
                <X className="h-4 w-4" aria-hidden /> Close
              </button>
            </div>

            {embedUrl ? (
              <div className="overflow-hidden rounded-xl" style={{ border: "1px solid var(--border-subtle)" }}>
                <div className="relative aspect-video w-full" style={{ background: "#000" }}>
                  <iframe
                    src={embedUrl}
                    title={`${selected.name} YouTube form video`}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              </div>
            ) : (
              <div
                className="rounded-xl px-5 py-10 text-center"
                style={{
                  background: "var(--bg-input)",
                  border: "1px dashed var(--border-strong)",
                }}
              >
                <PlayCircle className="mx-auto mb-3 h-10 w-10" style={{ color: "var(--accent)" }} aria-hidden />
                <p className="font-bold">YouTube Reference Search</p>
                <p className="mx-auto mt-1 max-w-md text-sm" style={{ color: "var(--text-secondary)" }}>
                  No embedded clip is pinned for {selected.name} yet. Open YouTube to watch proper form tutorials directly.
                </p>
                <a
                  href={getYoutubeSearchUrl(selected.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm mt-4"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  <span>Watch {selected.name} on YouTube</span>
                </a>
              </div>
            )}

            {watchUrl && (
              <div className="mt-3 flex justify-end">
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  <span>Open on YouTube</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
