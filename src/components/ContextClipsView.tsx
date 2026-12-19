import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { ContextClip, RawVideoPayload } from '../types/pipeline';
import {
  formatTimecode,
  generatePhase2ClipperCode,
  generateSrtForRange,
} from '../engine/edlEngine';

interface ContextClipsViewProps {
  clips: ContextClip[];
  rawPayload: RawVideoPayload;
}

export function ContextClipsView({ clips, rawPayload }: ContextClipsViewProps) {
  const [selectedClipId, setSelectedClipId] = useState(clips[0]?.clip_id || 'CLIP_01');
  const [includeEnglishSrt, setIncludeEnglishSrt] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeClip = useMemo(
    () => clips.find((c) => c.clip_id === selectedClipId) || clips[0],
    [clips, selectedClipId]
  );

  const srtContent = useMemo(
    () =>
      generateSrtForRange(
        rawPayload.speech_segments,
        activeClip.start,
        activeClip.end,
        includeEnglishSrt
      ),
    [rawPayload.speech_segments, activeClip, includeEnglishSrt]
  );

  const colabPhase2Code = useMemo(
    () => generatePhase2ClipperCode(clips, rawPayload),
    [clips, rawPayload]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in headless browser; ignore silently
    }
  };

  const handleDownloadSrt = () => {
    const blob = new Blob([srtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeClip.clip_id}_${rawPayload.source.video_slug}.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-100">
            Phase 2 · Chronological Standalone Context Clips
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Five self-contained 1m44s&ndash;4m35s chapters ordered chronologically with zero-encode <code className="text-amber-300">-c copy</code> Colab commands, trimmed mid-clip pauses, and Drive-synced SRT subtitles.
          </p>
        </div>
        <div className="font-mono text-xs text-slate-400 tabular-nums">
          Drive Target: /MyDrive/ai_video_pipeline/{rawPayload.source.video_slug}/
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Chronological Clip List */}
        <div className="lg:col-span-5 space-y-3">
          {clips.map((clip) => {
            const selected = clip.clip_id === activeClip.clip_id;
            return (
              <button
                key={clip.clip_id}
                type="button"
                onClick={() => setSelectedClipId(clip.clip_id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selected
                    ? 'border-amber-500/60 bg-[#171E2E]'
                    : 'border-slate-800/80 bg-[#121722] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono font-medium text-amber-400 tabular-nums">
                    {clip.clip_id} · #{clip.order_index}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatTimecode(clip.start)} &rarr; {formatTimecode(clip.end)} ({Math.round(clip.raw_duration_sec)}s)
                  </span>
                </div>
                <div className="mt-1.5 font-display text-base font-semibold text-slate-100">
                  {clip.title}
                </div>
                <div dir="rtl" className="mt-1 text-xs text-slate-300">
                  {clip.persian_title}
                </div>
                <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-400">
                  <span>{clip.segment_refs.length} segments</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {clip.trimmed_silence_cuts.length}{' '}
                    {clip.trimmed_silence_cuts.length === 1 ? 'long pause flagged' : 'long pauses flagged'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active Clip Context, Subtitles & Single -c copy Command */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-800/80 bg-[#121722] p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="text-xs text-slate-400 font-mono tabular-nums">
                  {activeClip.clip_id} · {formatTimecode(activeClip.start)} &ndash; {formatTimecode(activeClip.end)}
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-100">
                  {activeClip.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleDownloadSrt}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {activeClip.clip_id}.srt
              </button>
            </div>

            <p className="text-sm leading-relaxed text-slate-300">
              {activeClip.audience_context}
            </p>

            <div className="grid grid-cols-3 gap-4 border-y border-slate-800/80 py-4 text-xs">
              <div>
                <div className="text-slate-400">Source Span</div>
                <div className="mt-1 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {activeClip.raw_duration_sec.toFixed(1)}s
                </div>
              </div>
              <div>
                <div className="text-slate-400">Silence-Trimmed Net</div>
                <div className="mt-1 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                  {activeClip.trimmed_duration_sec.toFixed(1)}s
                </div>
              </div>
              <div>
                <div className="text-slate-400">Suggested Style</div>
                <div className="mt-1 font-mono text-sm font-semibold text-amber-400">
                  {activeClip.recommended_style_id}
                </div>
              </div>
            </div>

            {/* Single-Clip Zero-Encode FFmpeg Command */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  Zero-Encode Stream Copy Command
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'single_ffmpeg',
                      `ffmpeg -y -ss ${activeClip.start.toFixed(3)} -to ${activeClip.end.toFixed(3)} -i "$RAW_VIDEO" -c copy -avoid_negative_ts make_zero -movflags +faststart "${activeClip.clip_id}.mp4"`
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300"
                >
                  {copiedId === 'single_ffmpeg' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy FFmpeg
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800 bg-[#0B0E14] p-3 text-xs text-emerald-300">
                {`ffmpeg -y -ss ${activeClip.start.toFixed(3)} -to ${activeClip.end.toFixed(3)} -i "$RAW_VIDEO" -c copy -avoid_negative_ts make_zero -movflags +faststart "${activeClip.clip_id}.mp4"`}
              </pre>
            </div>

            {/* Generated .SRT Preview */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  Clip-Normalized Subtitles (.SRT)
                </span>
                <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEnglishSrt}
                    onChange={(e) => setIncludeEnglishSrt(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-900 text-amber-500"
                  />
                  Include English summary line
                </label>
              </div>
              <pre className="mt-2 max-h-60 overflow-y-auto rounded-lg border border-slate-800 bg-[#0B0E14] p-3.5 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">
                {srtContent}
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* Complete Phase 2 Colab Batch Clipper Cell */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Google Colab Snippet · Batch Zero-Encode Context Clips &amp; Drive Archiver
            </h2>
            <p className="text-xs text-slate-400">
              Cuts all 5 chronological clips with <code className="text-amber-300">-c copy</code>, writes per-clip <code className="text-slate-200">.srt</code> + context metadata, and archives <code className="text-slate-200">General_Data.json</code> in <code className="text-slate-200">DRIVE_ROOT/{rawPayload.source.video_slug}/</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('phase2_cell', colabPhase2Code)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            {copiedId === 'phase2_cell' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Copied Colab Cell
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Phase 2 Colab Cell
              </>
            )}
          </button>
        </div>

        <pre className="mt-4 max-h-96 overflow-auto rounded-lg border border-slate-800 bg-[#0B0E14] p-4 text-xs leading-relaxed text-slate-200">
          {colabPhase2Code}
        </pre>
      </section>
    </div>
  );
}
