"use client";

import { useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";

export function FormVideoPlayer({
  videoUrl,
  exerciseName,
  onUnavailable,
}: {
  videoUrl: string;
  exerciseName: string;
  onUnavailable?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [muted, setMuted] = useState(true);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setPlaying(true);
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const toggleSlowMo = () => {
    const vid = videoRef.current;
    const next = !slowMo;
    setSlowMo(next);
    if (vid) {
      vid.playbackRate = next ? 0.5 : 1;
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    const next = !muted;
    setMuted(next);
    if (vid) {
      vid.muted = next;
    }
  };

  const restart = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    void vid.play();
    setPlaying(true);
  };

  return (
    <div className="space-y-3">
      <div className="relative flex justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
        <video
          ref={videoRef}
          src={videoUrl}
          aria-label={`3D correct form video for ${exerciseName}`}
          autoPlay
          loop
          muted={muted}
          playsInline
          onError={() => onUnavailable?.()}
          className="h-[420px] w-full object-contain"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Play
              </>
            )}
          </button>
          <button
            type="button"
            onClick={toggleSlowMo}
            className={`px-3 py-1.5 text-xs ${
              slowMo ? "btn-primary" : "btn-secondary"
            }`}
          >
            0.5× Slow-mo
          </button>
          <button
            type="button"
            onClick={restart}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </button>
        </div>

        <button
          type="button"
          onClick={toggleMute}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          {muted ? (
            <>
              <VolumeX className="h-3.5 w-3.5" /> Unmute
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" /> Sound On
            </>
          )}
        </button>
      </div>
    </div>
  );
}
