import { Calendar, ChevronRight, X } from 'lucide-react';
import type { IssueIndexEntry } from '../types/issue';

interface ArchiveDrawerProps {
  open: boolean;
  issues: IssueIndexEntry[];
  currentDate: string;
  onSelect: (date: string) => void;
  onClose: () => void;
}

export function ArchiveDrawer({
  open,
  issues,
  currentDate,
  onSelect,
  onClose,
}: ArchiveDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141413]/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col border-l-2 border-[#141413] bg-[#FAF8F4]">
        <div className="flex items-center justify-between border-b-2 border-[#141413] bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#E8452C]" />
            <h2 className="text-base font-bold">历期创意年鉴</h2>
            <span className="rounded-full border border-[#141413] bg-[#FAF8F4] px-2 py-0.5 font-mono-tech text-xs">
              {issues.length} 期
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#141413] p-1.5 hover:bg-[#FAF8F4]"
            aria-label="关闭归档"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {issues.map((entry) => {
            const active = entry.date === currentDate;
            return (
              <button
                key={entry.date}
                type="button"
                onClick={() => {
                  onSelect(entry.date);
                  onClose();
                }}
                className={`group w-full rounded-xl border-2 border-[#141413] p-4 text-left transition ${
                  active
                    ? 'bg-[#C9F04B] studio-shadow-sm'
                    : 'bg-white hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_#141413]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[#5C5B57]">
                    ISSUE #{String(entry.issueNumber).padStart(3, '0')} · {entry.date}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#141413] transition group-hover:translate-x-0.5" />
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#141413]">{entry.headline}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {entry.top3Titles.map((title) => (
                    <span
                      key={title}
                      className="rounded-md border border-[#141413]/30 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#141413]"
                    >
                      {title}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
