import { Download } from 'lucide-react';

export type StudioTab = 'raw' | 'clips' | 'edl' | 'colab';

interface TopBarProps {
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  onDownloadGeneralData: () => void;
}

const NAV_ITEMS: { id: StudioTab; label: string }[] = [
  { id: 'raw', label: 'Raw Analysis' },
  { id: 'clips', label: 'Context Clips' },
  { id: 'edl', label: "Director's EDL" },
  { id: 'colab', label: 'Colab Engine' },
];

export function TopBar({
  activeTab,
  onTabChange,
  onDownloadGeneralData,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0E14]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 md:gap-8 px-4 md:px-6 py-3">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onTabChange('raw');
          }}
          className="font-display text-base md:text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          Heyat PostProd Studio
        </a>

        <nav className="hidden md:flex items-center gap-6" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 ${
                  isActive
                    ? 'text-amber-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-amber-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onDownloadGeneralData}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3 md:px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Download General_Data.json</span>
            <span className="sm:hidden">General_Data</span>
          </button>
        </div>
      </div>

      {/* Mobile single-row scrollable tab strip (< md), stays <= 15% viewport height */}
      <nav
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-800/60 px-4 py-2"
        aria-label="Mobile workspace sections"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                isActive ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
