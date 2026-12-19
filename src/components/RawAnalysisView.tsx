import { useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import type {
  RawVideoPayload,
  ShotTelemetry,
  TopicCluster,
} from '../types/pipeline';
import { formatTimecode } from '../engine/edlEngine';

interface RawAnalysisViewProps {
  rawPayload: RawVideoPayload;
  shots: ShotTelemetry[];
  topics: TopicCluster[];
  onSelectTopicForClips: () => void;
}

const SAMPLED_FRAMES: {
  timeSec: number;
  src: string;
  label: string;
  shotType: string;
  cropX: number;
  subjectX: number;
  subjectY: number;
}[] = [
  {
    timeSec: 5,
    src: '/frames/frame_0005.jpg',
    label: '00:05 · Wide Hall Establishing',
    shotType: 'wide',
    cropX: 656,
    subjectX: 960,
    subjectY: 575,
  },
  {
    timeSec: 155,
    src: '/frames/frame_0155.jpg',
    label: '02:35 · Center-Stage Banner',
    shotType: 'medium',
    cropX: 691,
    subjectX: 995,
    subjectY: 525,
  },
  {
    timeSec: 335,
    src: '/frames/frame_0335.jpg',
    label: '05:35 · Tight Speaker Close-Up',
    shotType: 'closeup',
    cropX: 751,
    subjectX: 1055,
    subjectY: 420,
  },
  {
    timeSec: 485,
    src: '/frames/frame_0485.jpg',
    label: '08:05 · Dramatic Close-Up',
    shotType: 'closeup',
    cropX: 751,
    subjectX: 1055,
    subjectY: 420,
  },
  {
    timeSec: 635,
    src: '/frames/frame_0635.jpg',
    label: '10:35 · 3/4 Portrait & Crowd Peak',
    shotType: 'audience_broll',
    cropX: 336,
    subjectX: 640,
    subjectY: 395,
  },
  {
    timeSec: 785,
    src: '/frames/frame_0785.jpg',
    label: '13:05 · Closing Story Close-Up',
    shotType: 'closeup',
    cropX: 751,
    subjectX: 1055,
    subjectY: 420,
  },
];

export function RawAnalysisView({
  rawPayload,
  shots,
  topics,
  onSelectTopicForClips,
}: RawAnalysisViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'silences' | 'hooks'>('all');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('all');
  const [showVerticalCrop, setShowVerticalCrop] = useState(true);
  const [hoverSec, setHoverSec] = useState<number | null>(null);

  const { media_telemetry: media, silence_telemetry: silences, rms_dbfs_per_sec: rms } = rawPayload;

  const filteredSegments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawPayload.speech_segments.filter((seg) => {
      if (selectedTopicId !== 'all') {
        const topic = topics.find((t) => t.topic_id === selectedTopicId);
        if (topic && !topic.segment_refs.includes(seg.seg_id)) return false;
      }
      if (segmentFilter === 'silences' && seg.silence_before < 0.45) return false;
      if (segmentFilter === 'hooks' && seg.hook_strength < 8) return false;
      if (!q) return true;
      return (
        seg.persian_text.toLowerCase().includes(q) ||
        seg.english_summary.toLowerCase().includes(q) ||
        seg.topic_label.toLowerCase().includes(q) ||
        seg.seg_id.toLowerCase().includes(q)
      );
    });
  }, [rawPayload.speech_segments, searchQuery, segmentFilter, selectedTopicId, topics]);

  const waveformBars = useMemo(() => {
    // Downsample 823 seconds into 165 crisp 5-second visual bins
    const bins: { startSec: number; avgDb: number; maxDb: number; hasLongSilence: boolean }[] = [];
    for (let i = 0; i < rms.length; i += 5) {
      const slice = rms.slice(i, i + 5);
      const avgDb = slice.reduce((a, b) => a + b, 0) / slice.length;
      const maxDb = Math.max(...slice);
      const hasLongSilence = silences.pauses_gt_250ms.some(
        (s) => s.duration >= 0.6 && s.start >= i && s.start < i + 5
      );
      bins.push({ startSec: i, avgDb, maxDb, hasLongSilence });
    }
    return bins;
  }, [rms, silences.pauses_gt_250ms]);

  const hoveredShot = useMemo(() => {
    if (hoverSec === null) return null;
    return shots.find((s) => hoverSec >= s.start && hoverSec < s.end) || null;
  }, [hoverSec, shots]);

  return (
    <div className="space-y-8">
      {/* Primary Media Overview & Telemetry Strip */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{rawPayload.source.video_slug}</span>
              <span aria-hidden="true">·</span>
              <span>{rawPayload.source.language}</span>
              <span aria-hidden="true">·</span>
              <span>{rawPayload.source.speaker}</span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
              <span dir="rtl" className="inline-block">هیئت نریمانی</span>{' '}
              <span className="font-mono text-xl sm:text-2xl text-slate-300">1080.mp4</span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {rawPayload.source.event}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={onSelectTopicForClips}
              className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Inspect 5 Standalone Clips
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-5 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <div className="text-xs text-slate-400">Duration</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {formatTimecode(media.duration_sec)}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {media.total_frames.toLocaleString()} frames
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Video Stream</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {media.width}×{media.height}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {media.fps} fps · {media.video_codec.toUpperCase()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Audio Stream</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {(media.audio_sample_rate_hz / 1000).toFixed(0)} kHz
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              Stereo · {media.audio_bitrate_kbps} kbps
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Silences (&le; -40 dBFS)</div>
            <div className="mt-1 font-mono text-lg font-semibold text-amber-400 tabular-nums">
              {silences.total_intervals}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {silences.silences_gt_600ms_count} gaps &ge; 0.6s
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Phrase Segments</div>
            <div className="mt-1 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
              {rawPayload.speech_segments.length}
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {topics.length} semantic clusters
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Source Size</div>
            <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {(media.file_size_bytes / (1024 * 1024)).toFixed(1)} MB
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              SAR {media.sar} · DAR {media.dar}
            </div>
          </div>
        </div>
      </section>

      {/* Acoustic RMS Energy & Silence Interval Strip */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Acoustic Waveform &amp; Silence Boundaries
            </h2>
            <p className="text-xs text-slate-400">
              Per-second RMS energy (-60.3 to -4.9 dBFS) with FFmpeg silence markers (&ge; 0.6s highlighted in amber).
            </p>
          </div>
          <div className="font-mono text-xs text-slate-300 tabular-nums">
            {hoverSec !== null && hoveredShot
              ? `t=${formatTimecode(hoverSec)} · ${rms[hoverSec] ?? -20} dBFS · ${hoveredShot.camera_label}`
              : 'Hover waveform to inspect acoustic level & camera shot'}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div
            className="flex h-28 min-w-[680px] items-end gap-[2px] rounded-lg border border-slate-800/70 bg-[#0B0E14] p-3"
            onMouseLeave={() => setHoverSec(null)}
          >
            {waveformBars.map((bar) => {
              // Map -60 dB .. -4 dB to 10% .. 100% height
              const norm = Math.max(0.08, Math.min(1, (bar.avgDb + 55) / 48));
              const isPeak = bar.maxDb >= -7.0;
              return (
                <button
                  key={bar.startSec}
                  type="button"
                  aria-label={`Inspect second ${bar.startSec}`}
                  onMouseEnter={() => setHoverSec(bar.startSec)}
                  onClick={() => setHoverSec(bar.startSec)}
                  className="group relative flex h-full flex-1 items-end focus-visible:outline-1 focus-visible:outline-amber-400"
                >
                  <span
                    style={{ height: `${Math.round(norm * 100)}%` }}
                    className={`w-full rounded-t-[1px] transition-opacity ${
                      bar.hasLongSilence
                        ? 'bg-amber-400/90'
                        : isPeak
                        ? 'bg-emerald-400'
                        : 'bg-slate-500/75 group-hover:bg-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-5">
            <span>Slate bars: Standard speech RMS</span>
            <span className="text-emerald-400">Emerald: Vocal / crowd peak (&ge; -7 dBFS)</span>
            <span className="text-amber-400">Amber: Cut-safe pause (&ge; 0.6s)</span>
          </div>
          <span className="font-mono tabular-nums">
            00:00.0 &mdash; 13:42.5
          </span>
        </div>
      </section>

      {/* Spatial Framing & Sampled Frames (Zone 2) */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Visual Telemetry &amp; 9:16 Subject Framing
            </h2>
            <p className="text-xs text-slate-400">
              Real sampled 16:9 keyframes with calibrated 608&times;1080 vertical crop coordinates keeping the speaker centered.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowVerticalCrop((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700/70 whitespace-nowrap shrink-0"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {showVerticalCrop ? 'Hide 9:16 Crop Box' : 'Show 9:16 Crop Box'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {SAMPLED_FRAMES.map((frame) => {
            const leftPct = (frame.cropX / 1920) * 100;
            const widthPct = (608 / 1920) * 100;
            const centerXPct = (frame.subjectX / 1920) * 100;
            const centerYPct = (frame.subjectY / 1080) * 100;
            return (
              <div
                key={frame.timeSec}
                className="overflow-hidden rounded-lg border border-slate-800 bg-[#0B0E14]"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  <img
                    src={frame.src}
                    alt={frame.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  {showVerticalCrop && (
                    <div
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className="pointer-events-none absolute inset-y-0 border-2 border-amber-400/90 bg-amber-400/10"
                    >
                      <span className="absolute top-1.5 left-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-amber-300 tabular-nums">
                        9:16 x={frame.cropX}
                      </span>
                    </div>
                  )}
                  <span
                    style={{ left: `${centerXPct}%`, top: `${centerYPct}%` }}
                    className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-emerald-400"
                  />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-slate-100">
                    <span className="font-medium">{frame.label}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 text-xs text-slate-400">
                  <span>Type: {frame.shotType}</span>
                  <span className="font-mono tabular-nums">
                    ({frame.subjectX}, {frame.subjectY})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Topic Clusters & Searchable Speech Segment Table (Zone 1) */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Silence-Snapped Speech &amp; Topic Segments
            </h2>
            <p className="text-xs text-slate-400">
              Showing {filteredSegments.length} of {rawPayload.speech_segments.length} segments snapped to -40 dBFS waveform boundaries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Persian text or topic..."
                aria-label="Search segments"
                className="w-60 rounded-lg border border-slate-700 bg-[#0B0E14] py-1.5 pr-3 pl-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#0B0E14] p-1 border border-slate-800">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'silences', label: 'Pauses ≥ 0.45s' },
                  { id: 'hooks', label: 'Hook ≥ 8' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSegmentFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    segmentFilter === tab.id
                      ? 'bg-slate-800 text-amber-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Topic Filter Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-slate-800/80 pb-4">
          <button
            type="button"
            onClick={() => setSelectedTopicId('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedTopicId === 'all'
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                : 'border border-slate-800 bg-[#0B0E14] text-slate-400 hover:text-slate-200'
            }`}
          >
            All Topics ({topics.length})
          </button>
          {topics.map((tp) => (
            <button
              key={tp.topic_id}
              type="button"
              onClick={() => setSelectedTopicId(tp.topic_id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTopicId === tp.topic_id
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                  : 'border border-slate-800 bg-[#0B0E14] text-slate-400 hover:text-slate-200'
              }`}
            >
              {tp.topic_id.replace('TOPIC_', 'T')} · {tp.topic_label.split(':')[0]}
            </button>
          ))}
        </div>

        {/* Data Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-3 font-medium">Seg</th>
                <th className="py-2.5 pr-3 font-medium">Timecode</th>
                <th className="py-2.5 pr-3 font-medium text-right">Pause</th>
                <th className="py-2.5 pr-3 font-medium text-right">RMS</th>
                <th className="py-2.5 pr-4 font-medium">Topic &amp; English Summary</th>
                <th className="py-2.5 font-medium text-right">Persian Transcript</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSegments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No speech segments match the active filter. Clear search or select &ldquo;All Topics&rdquo;.
                  </td>
                </tr>
              ) : (
                filteredSegments.map((seg) => (
                  <tr key={seg.seg_id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-3 font-mono text-slate-300 tabular-nums align-top whitespace-nowrap">
                      {seg.seg_id}
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-200 tabular-nums align-top whitespace-nowrap">
                      {formatTimecode(seg.start)} &rarr; {formatTimecode(seg.end)}
                    </td>
                    <td className="py-3 pr-3 font-mono text-right tabular-nums align-top whitespace-nowrap">
                      <span
                        className={
                          seg.silence_before >= 0.45
                            ? 'text-amber-400'
                            : 'text-slate-400'
                        }
                      >
                        {seg.silence_before.toFixed(2)}s
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-right text-slate-300 tabular-nums align-top whitespace-nowrap">
                      {seg.avg_rms_dbfs.toFixed(1)} dB
                    </td>
                    <td className="py-3 pr-4 align-top max-w-md">
                      <div className="font-medium text-slate-200">
                        {seg.topic_label}
                      </div>
                      <div className="mt-0.5 text-slate-400 leading-relaxed">
                        {seg.english_summary}
                      </div>
                    </td>
                    <td
                      dir="rtl"
                      className="py-3 text-right text-slate-200 align-top max-w-sm leading-relaxed"
                    >
                      {seg.persian_text}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
