"use client";

import { useMemo, useState } from "react";
import { Box, CheckCircle2, ExternalLink, PlayCircle, Search, X } from "lucide-react";
import { MUSCLE_GROUPS } from "@/lib/constants";
import { getFormGuide } from "@/lib/data/form-guides";
import type { ExerciseDTO } from "@/server/repositories/exercise.repository";
import { Form3DCanvas } from "./Form3DCanvas";
import { FormVideoPlayer } from "./FormVideoPlayer";

export function CorrectFormGuide({ exercises }: { exercises: ExerciseDTO[] }) {
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("");
  const [selected3DId, setSelected3DId] = useState<string | null>(exercises[0]?.id ?? null);
  const [selectedYTId, setSelectedYTId] = useState<string | null>(null);
  const [unavailableVideos, setUnavailableVideos] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter(
      (e) =>
        (!q || e.name.toLowerCase().includes(q) || e.equipment.toLowerCase().includes(q)) &&
        (!muscle || e.primaryMuscle === muscle || e.secondaryMuscles.includes(muscle)),
    );
  }, [exercises, query, muscle]);

  const selected3D = exercises.find((e) => e.id === selected3DId) ?? null;
  const selectedYT = exercises.find((e) => e.id === selectedYTId) ?? null;
  const guide3D = selected3D ? getFormGuide(selected3D) : null;
  const guideYT = selectedYT ? getFormGuide(selectedYT) : null;

  return (
    <div className="space-y-8">
      {/* Search & Muscle Filter */}
      <div className="card grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <label htmlFor="cf-search" className="label">Search exercise</label>
          <Search className="pointer-events-none absolute left-3 top-[38px] h-4 w-4 text-zinc-400" aria-hidden />
          <input
            id="cf-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Bench press, squat, deadlift…"
            className="input pl-9"
          />
        </div>
        <div>
          <label htmlFor="cf-muscle" className="label">Muscle group</label>
          <select
            id="cf-muscle"
            value={muscle}
            onChange={(e) => setMuscle(e.target.value)}
            className="input"
          >
            <option value="">All muscles</option>
            {MUSCLE_GROUPS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Section 1: 3D Visualization */}
      <section aria-labelledby="sec-3d" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="sec-3d" className="flex items-center gap-2 text-lg font-bold">
              <Box className="h-5 w-5 text-brass-400" aria-hidden />
              1. 3D Posture Visualization
            </h2>
            <p className="muted">Tap any exercise flashcard to view its 3D correct form animation and posture cues.</p>
          </div>
        </div>

        {selected3D && guide3D && (
          <div className="card !border-brass-400/50">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brass-400">
                  {selected3D.primaryMuscle} · {selected3D.equipment}
                </p>
                <h3 className="text-xl font-bold">{selected3D.name}</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close 3D viewer"
                onClick={() => setSelected3DId(null)}
              >
                <X className="h-4 w-4" aria-hidden /> Close
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-center">
              {guide3D.videoUrl && !unavailableVideos[guide3D.videoUrl] ? (
                <FormVideoPlayer
                  videoUrl={guide3D.videoUrl}
                  exerciseName={selected3D.name}
                  onUnavailable={() =>
                    setUnavailableVideos((prev) => ({
                      ...prev,
                      [guide3D.videoUrl!]: true,
                    }))
                  }
                />
              ) : (
                <Form3DCanvas
                  pattern={guide3D.pattern}
                  exerciseName={selected3D.name}
                  primaryMuscle={selected3D.primaryMuscle}
                  secondaryMuscles={selected3D.secondaryMuscles}
                  equipment={selected3D.equipment}
                />
              )}
              <div className="space-y-3">
                <p className="text-sm font-semibold">Posture & Form Checklist</p>
                <ul className="space-y-2.5">
                  {guide3D.cues.map((cue, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-zinc-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brass-400" aria-hidden />
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ex) => {
            const active = ex.id === selected3DId;
            return (
              <button
                key={`3d-${ex.id}`}
                type="button"
                aria-pressed={active}
                onClick={() => setSelected3DId(ex.id)}
                className={`card text-left transition hover:border-brass-400/60 ${
                  active ? "!border-brass-400 bg-brass-400/10" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{ex.name}</p>
                    <p className="muted text-xs">
                      {ex.primaryMuscle} · {ex.equipment}
                    </p>
                  </div>
                  <Box className={`h-4 w-4 shrink-0 ${active ? "text-brass-400" : "text-zinc-400"}`} aria-hidden />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: YouTube Form Videos */}
      <section aria-labelledby="sec-yt" className="space-y-4">
        <div>
          <h2 id="sec-yt" className="flex items-center gap-2 text-lg font-bold">
            <PlayCircle className="h-5 w-5 text-brass-400" aria-hidden />
            2. YouTube Form Tutorials
          </h2>
          <p className="muted">Tap any exercise flashcard to play its form video in a compact mini-player right here.</p>
        </div>

        {selectedYT && guideYT && (
          <div className="card max-w-2xl !border-brass-400/50">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brass-400">
                  Now playing · {selectedYT.primaryMuscle}
                </p>
                <h3 className="text-lg font-bold">{selectedYT.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={guideYT.youtubeSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  More on YouTube <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label="Close video player"
                  onClick={() => setSelectedYTId(null)}
                >
                  <X className="h-4 w-4" aria-hidden /> Close
                </button>
              </div>
            </div>

            <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
              <iframe
                key={selectedYT.id}
                src={`https://www.youtube-nocookie.com/embed/${guideYT.youtubeId}?rel=0`}
                title={`${selectedYT.name} proper form video`}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ex) => {
            const active = ex.id === selectedYTId;
            return (
              <button
                key={`yt-${ex.id}`}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedYTId(ex.id)}
                className={`card text-left transition hover:border-brass-400/60 ${
                  active ? "!border-brass-400 bg-brass-400/10" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{ex.name}</p>
                    <p className="muted text-xs">
                      {ex.primaryMuscle} · {ex.equipment}
                    </p>
                  </div>
                  <PlayCircle
                    className={`h-4 w-4 shrink-0 ${active ? "text-brass-400" : "text-zinc-400"}`}
                    aria-hidden
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
