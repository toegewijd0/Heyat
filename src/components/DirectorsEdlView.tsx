import { useMemo, useState } from 'react';
import { Download, RotateCcw, Wand2 } from 'lucide-react';
import type {
  EdlCue,
  StyleBlueprint,
  StyleId,
  TopicCluster,
} from '../types/pipeline';
import { formatTimecode } from '../engine/edlEngine';

interface DirectorsEdlViewProps {
  topics: TopicCluster[];
  blueprints: Record<StyleId, StyleBlueprint>;
  topicStyleMap: Record<string, StyleId>;
  onChangeTopicStyle: (topicId: string, styleId: StyleId) => void;
  onReplaceTopicStyleMap: (nextMap: Record<string, StyleId>) => void;
  onResetStyles: () => void;
  edlCues: EdlCue[];
  onGoToColab: () => void;
}

export function DirectorsEdlView({
  topics,
  blueprints,
  topicStyleMap,
  onChangeTopicStyle,
  onReplaceTopicStyleMap,
  onResetStyles,
  edlCues,
  onGoToColab,
}: DirectorsEdlViewProps) {
  const [selectedStyleFilter, setSelectedStyleFilter] = useState<string>('all');
  const [directive, setDirective] = useState(
    'Keep analytical Quranic segments in split-screen duotone, use documentary flow for martyrdom/vision, and finish the China bus story with high-emotion cinema push-ins.'
  );
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle');
  const [aiMessage, setAiMessage] = useState<string>('');

  const totalEditedDuration = useMemo(
    () => (edlCues.length ? edlCues[edlCues.length - 1].timeline_end : 0),
    [edlCues]
  );

  const visibleCues = useMemo(() => {
    if (selectedStyleFilter === 'all') return edlCues;
    return edlCues.filter((c) => c.style_id === selectedStyleFilter);
  }, [edlCues, selectedStyleFilter]);

  const handleDownloadEdl = () => {
    const payload = {
      schema_version: '2.0.0',
      total_cues: edlCues.length,
      edited_duration_sec: Number(totalEditedDuration.toFixed(3)),
      topic_style_assignments: topicStyleMap,
      cues: edlCues,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'directors_edl.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAiOptimize = async () => {
    if (!directive.trim()) return;
    setAiStatus('loading');
    setAiMessage('');
    try {
      const res = await fetch('/api/analyze-edl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directive: directive.trim(),
          topics,
          currentMap: topicStyleMap,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiStatus('error');
        setAiMessage(data?.error || 'Could not compute AI style recommendation.');
        return;
      }
      if (data?.style_map) {
        const validIds = Object.keys(blueprints);
        const sanitized: Record<string, StyleId> = { ...topicStyleMap };
        for (const [k, v] of Object.entries(data.style_map)) {
          if (typeof v === 'string' && validIds.includes(v)) {
            sanitized[k] = v as StyleId;
          }
        }
        onReplaceTopicStyleMap(sanitized);
      }
      setAiStatus('done');
      setAiMessage(data?.director_rationale || 'Updated style assignments.');
    } catch (err: any) {
      setAiStatus('error');
      setAiMessage(err?.message || 'Network error calling /api/analyze-edl.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-100">
            Phase 3 · Style Blueprint Mixer &amp; Director&rsquo;s EDL
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Assign any of the 6 style blueprints per topic act. Every cue updates timestamps, VFX parameters, transitions, and Colab Cells A&ndash;C live.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetStyles}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleDownloadEdl}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download EDL JSON
          </button>
          <button
            type="button"
            onClick={onGoToColab}
            className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            Open Colab Cells
          </button>
        </div>
      </div>

      {/* Topic-to-Style Matrix */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Narrative Act &amp; Style Blueprint Assignments
            </h2>
            <p className="text-xs text-slate-400">
              Blends Styles 1, 2, 4, 5, and custom Style 6 across the 6 chronological lecture chapters.
            </p>
          </div>
          <div className="font-mono text-xs text-slate-300 tabular-nums">
            {edlCues.length} EDL Cues · Net Cut Duration {formatTimecode(totalEditedDuration)}
          </div>
        </div>

        {/* Continuous EDL Color Strip */}
        <div className="mt-4 flex h-4 w-full overflow-hidden rounded-md border border-slate-800 bg-[#0B0E14]">
          {edlCues.map((cue) => {
            const widthPct = totalEditedDuration > 0 ? (cue.duration / totalEditedDuration) * 100 : 1;
            const color = blueprints[cue.style_id]?.accent_hex || '#64748B';
            return (
              <div
                key={cue.cue_id}
                title={`${cue.cue_id} · ${cue.style_id} · ${cue.vfx_effect}`}
                style={{ width: `${widthPct}%`, backgroundColor: color }}
                className="h-full border-r border-[#0B0E14]/60 opacity-85 hover:opacity-100"
              />
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {topics.map((topic) => {
            const assigned = topicStyleMap[topic.topic_id] || topic.recommended_style_id;
            const bp = blueprints[assigned];
            return (
              <div
                key={topic.topic_id}
                className="flex flex-col justify-between rounded-lg border border-slate-800 bg-[#0B0E14] p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono font-medium text-slate-200">
                      {topic.topic_id}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatTimecode(topic.start)} &rarr; {formatTimecode(topic.end)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-sm font-semibold text-slate-100">
                    {topic.topic_label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {topic.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/80">
                  <label
                    htmlFor={`style-select-${topic.topic_id}`}
                    className="block text-[11px] font-medium text-slate-400 mb-1.5"
                  >
                    Active Style Blueprint
                  </label>
                  <select
                    id={`style-select-${topic.topic_id}`}
                    value={assigned}
                    onChange={(e) => onChangeTopicStyle(topic.topic_id, e.target.value as StyleId)}
                    className="w-full rounded-lg border border-slate-700 bg-[#121722] px-2.5 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    {Object.values(blueprints).map((opt) => (
                      <option key={opt.style_id} value={opt.style_id}>
                        {opt.display_name}
                      </option>
                    ))}
                  </select>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                    <span>Avg cut: {bp.pacing_rules.target_avg_cut_interval_sec}s</span>
                    <span>J-cut: {bp.pacing_rules.j_cut_lead_sec}s</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional Server-Side AI Creative Director Remix */}
        <div className="mt-6 border-t border-slate-800/80 pt-5">
          <label htmlFor="ai-directive-input" className="block text-xs font-medium text-slate-300">
            AI Creative Director Brief (Server-Side Gemini Style Optimizer)
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="ai-directive-input"
              type="text"
              value={directive}
              onChange={(e) => setDirective(e.target.value)}
              className="flex-1 rounded-lg border border-slate-700 bg-[#0B0E14] px-3.5 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              placeholder="Describe pacing & visual goals across topics..."
            />
            <button
              type="button"
              onClick={handleAiOptimize}
              disabled={aiStatus === 'loading'}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              {aiStatus === 'loading' ? 'Optimizing...' : 'Optimize Mix with AI'}
            </button>
          </div>
          {aiMessage && (
            <p
              className={`mt-2 text-xs ${
                aiStatus === 'error' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {aiMessage}
            </p>
          )}
        </div>
      </section>

      {/* Cue Sheet Table */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Compiled Director&rsquo;s EDL Cue Sheet
            </h2>
            <p className="text-xs text-slate-400">
              Showing {visibleCues.length} cues mapped directly to Cell A, Cell B, and Cell C execution parameters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedStyleFilter('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                selectedStyleFilter === 'all'
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({edlCues.length})
            </button>
            {Object.values(blueprints).map((bp) => {
              const count = edlCues.filter((c) => c.style_id === bp.style_id).length;
              if (count === 0) return null;
              return (
                <button
                  key={bp.style_id}
                  type="button"
                  onClick={() => setSelectedStyleFilter(bp.style_id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    selectedStyleFilter === bp.style_id
                      ? 'bg-slate-800 text-amber-400'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {bp.style_id.replace('_', ' ')} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-3 font-medium">Cue</th>
                <th className="py-2.5 pr-3 font-medium">Source Span</th>
                <th className="py-2.5 pr-3 font-medium">Edit Timeline</th>
                <th className="py-2.5 pr-3 font-medium">Style</th>
                <th className="py-2.5 pr-3 font-medium">Shot / 9:16 X</th>
                <th className="py-2.5 pr-3 font-medium">VFX Effect</th>
                <th className="py-2.5 font-medium">Transition &amp; Callout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {visibleCues.map((cue) => (
                <tr key={cue.cue_id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 pr-3 font-mono text-slate-200 tabular-nums whitespace-nowrap">
                    {cue.cue_id}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                    {formatTimecode(cue.source_start)} &rarr; {formatTimecode(cue.source_end)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-amber-300 tabular-nums whitespace-nowrap">
                    {formatTimecode(cue.timeline_start)} &rarr; {formatTimecode(cue.timeline_end)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300 whitespace-nowrap">
                    {cue.style_id}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                    {cue.shot_type} · x={cue.crop_9x16_x}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-emerald-300 whitespace-nowrap">
                    {cue.vfx_effect}
                  </td>
                  <td className="py-2.5 text-slate-300">
                    <span className="font-mono text-slate-400">{cue.transition_in}</span>
                    {cue.callout_text ? (
                      <span className="ml-2 text-amber-200">[{cue.callout_text}]</span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
