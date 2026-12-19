import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { ColabCell } from '../types/pipeline';

interface ColabEngineViewProps {
  cells: ColabCell[];
}

export function ColabEngineView({ cells }: ColabEngineViewProps) {
  const [activeCellId, setActiveCellId] = useState(cells[0]?.id || 'cell_0');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeCell = cells.find((c) => c.id === activeCellId) || cells[0];

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handleDownloadFullNotebookScript = () => {
    const combined = cells
      .map((c) => `# %%\n# [${c.label}] ${c.title}\n${c.code}`)
      .join('\n\n');
    const blob = new Blob([combined], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'heyat_narimani_colab_pipeline.py';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-100">
            Phase 4 · Modular Google Colab Python Cells
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Production-ready Colab cells wired to your live EDL timestamps and Drive paths. Zero <code className="text-amber-300">zoompan</code>, zero placeholders, and stream-normalized prior to <code className="text-amber-300">xfade</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadFullNotebookScript}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download Full .py Pipeline
        </button>
      </div>

      {/* Engineering Guardrails Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#121722] p-4">
          <div className="text-xs font-medium text-emerald-400">Zoom &amp; Push-In Safety</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Uses <code className="text-slate-100">scale=trunc(W*expr/2)*2 + crop</code> with probed durations—never FFmpeg <code className="text-slate-400">zoompan</code>.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#121722] p-4">
          <div className="text-xs font-medium text-emerald-400">Fast 2D VFX Engine</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Vectorized NumPy rawvideo pipes + PIL overlay plates instead of slow Blender 2D compositor roundtrips.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#121722] p-4">
          <div className="text-xs font-medium text-emerald-400">Stream Uniformity</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            All cuts normalize to <code className="text-slate-100">1920×1080 @ 30fps</code>, <code className="text-slate-100">setsar=1</code>, <code className="text-slate-100">yuv420p</code>, and <code className="text-slate-100">48kHz stereo</code>.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#121722] p-4">
          <div className="text-xs font-medium text-emerald-400">Broadcast Audio Master</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Static PNG overlays use <code className="text-slate-100">-framerate 30 -loop 1 + :shortest=1</code>; final export runs two-pass <code className="text-slate-100">loudnorm</code> (-14 LUFS).
          </p>
        </div>
      </section>

      {/* Cell Switcher & Viewer */}
      <section className="rounded-xl border border-slate-800/80 bg-[#121722] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {cells.map((cell) => {
              const active = cell.id === activeCell.id;
              const shortNames: Record<string, string> = {
                cell_0: 'Cell 0 · Analyzer',
                cell_phase2: 'Phase 2 · Context Clips',
                cell_a: 'Cell A · Trim & Merge',
                cell_b: 'Cell B · AE VFX',
                cell_c: 'Cell C · Master Export',
              };
              return (
                <button
                  key={cell.id}
                  type="button"
                  onClick={() => setActiveCellId(cell.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-[#0B0E14] text-slate-300 hover:text-slate-100 border border-slate-800'
                  }`}
                >
                  {shortNames[cell.id] || cell.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleCopy(activeCell.id, activeCell.code)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            {copiedId === activeCell.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Copied {activeCell.label}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy {activeCell.label}
              </>
            )}
          </button>
        </div>

        <div className="border-b border-slate-800/80 bg-[#0F141E] px-6 py-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {activeCell.label} &mdash; {activeCell.title}
            </h2>
            <span className="font-mono text-xs text-amber-300">
              Output: {activeCell.output_artifact}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{activeCell.description}</p>
        </div>

        <pre className="max-h-[620px] overflow-auto bg-[#0B0E14] p-6 text-xs leading-relaxed text-slate-200">
          {activeCell.code}
        </pre>
      </section>
    </div>
  );
}
