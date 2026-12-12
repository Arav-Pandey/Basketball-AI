import type { CSSProperties } from "react";

export function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = (seconds % 60)
    .toFixed(2)
    .padStart(5, "0");

  return `${minutes}:${remainingSeconds}`;
}

interface ClipRangeControlsProps {
  duration: number;
  clipStart: number;
  clipEnd: number;
  isExporting: boolean;
  onClipStartChange: (value: number) => void;
  onClipEndChange: (value: number) => void;
}

interface RangeInputProps {
  label: string;
  value: number;
  duration: number;
  isExporting: boolean;
  className: string;
  onChange: (value: number) => void;
}

function ClipRangeInput({
  label,
  value,
  duration,
  isExporting,
  className,
  onChange,
}: RangeInputProps) {
  return (
    <input
      type="range"
      min={0}
      max={duration}
      step={0.01}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      disabled={!duration || isExporting}
      aria-label={label}
      className={className}
    />
  );
}

function ClipRangeSummary({
  clipStart,
  clipEnd,
}: {
  clipStart: number;
  clipEnd: number;
}) {
  return (
    <div className="mt-2 flex justify-between gap-4 text-xs text-slate-300">
      <span className="tabular-nums">
        Start: {formatTime(clipStart)}
      </span>
      <span className="tabular-nums">
        End: {formatTime(clipEnd)}
      </span>
    </div>
  );
}

function ClipRangeDetails({
  duration,
  clipStart,
  clipEnd,
}: {
  duration: number;
  clipStart: number;
  clipEnd: number;
}) {
  const selectedLength = Math.max(0, clipEnd - clipStart);
  const remainingLength = Math.max(0, duration - selectedLength);

  return (
    <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-slate-400">
      <div className="rounded-lg border border-white/10 bg-slate-950/40 px-3 py-2">
        <span className="block text-slate-500">Selected</span>
        <span className="mt-1 block tabular-nums text-slate-200">
          {formatTime(selectedLength)}
        </span>
      </div>
      <div className="rounded-lg border border-white/10 bg-slate-950/40 px-3 py-2">
        <span className="block text-slate-500">Trimmed outside range</span>
        <span className="mt-1 block tabular-nums text-slate-200">
          {formatTime(remainingLength)}
        </span>
      </div>
    </div>
  );
}

export function ClipRangeControls({
  duration,
  clipStart,
  clipEnd,
  isExporting,
  onClipStartChange,
  onClipEndChange,
}: ClipRangeControlsProps) {
  const startPercent = duration ? (clipStart / duration) * 100 : 0;
  const endPercent = duration ? (clipEnd / duration) * 100 : 0;
  const trimRangeStyle = {
    "--clip-start": `${startPercent}%`,
    "--clip-end": `${endPercent}%`,
  } as CSSProperties;

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-left sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-white">Clip range</h2>
        <span className="text-sm tabular-nums text-emerald-300">
          {formatTime(clipStart)} – {formatTime(clipEnd)}
        </span>
      </div>

      <div
        className="clip-timeline mt-5"
        style={trimRangeStyle}
        role="group"
        aria-label="Select the video clip range"
      >
        <div className="clip-timeline-track" />
        <div className="clip-timeline-selection" />
        <ClipRangeInput
          label="Clip start time"
          value={clipStart}
          duration={duration}
          isExporting={isExporting}
          className="clip-range-input clip-range-start"
          onChange={onClipStartChange}
        />
        <ClipRangeInput
          label="Clip end time"
          value={clipEnd}
          duration={duration}
          isExporting={isExporting}
          className="clip-range-input clip-range-end"
          onChange={onClipEndChange}
        />
      </div>

      <ClipRangeSummary
        clipStart={clipStart}
        clipEnd={clipEnd}
      />

      <ClipRangeDetails
        duration={duration}
        clipStart={clipStart}
        clipEnd={clipEnd}
      />

      <p className="mt-4 text-xs leading-5 text-slate-400">
        Changing the range creates a new video from the selected section.
        If unchanged, the original video is used.
      </p>
    </div>
  );
}
