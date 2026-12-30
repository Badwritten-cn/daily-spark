import { useState } from 'react';
import {
  Download,
  ExternalLink,
  Lightbulb,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { ARCHETYPE_META, type CreationItem } from '../types/issue';

interface CreationPlayerModalProps {
  creation: CreationItem | null;
  issueDate: string;
  onClose: () => void;
  onAddNote: (targetTitle: string) => void;
}

function toRelativeUrl(path: string): string {
  return path.startsWith('/') ? `.${path}` : path;
}

export function CreationPlayerModal({
  creation,
  issueDate,
  onClose,
  onAddNote,
}: CreationPlayerModalProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [reloadKey, setReloadKey] = useState(0);

  if (!creation) return null;

  const meta = ARCHETYPE_META[creation.archetype] ?? ARCHETYPE_META.wildcard;
  const resolvedUrl = toRelativeUrl(creation.entryPath);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/75 p-2 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={creation.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border-2 border-[#141413] bg-[#FAF8F4] studio-shadow">
        {/* Top Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#141413] bg-white px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-[#141413] px-2.5 py-0.5 text-xs font-semibold ${meta.badgeBg} ${meta.badgeText}`}
            >
              <span>{meta.emoji}</span>
              <span>{creation.archetypeLabel || meta.label}</span>
            </span>
            <h2 className="truncate text-base font-bold text-[#141413] sm:text-lg">
              {creation.title}
            </h2>
            <span className="hidden font-mono-tech text-xs text-[#5C5B57] md:inline">
              · {issueDate} · 源自 TOP #{creation.fromRank}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden items-center rounded-lg border border-[#141413] bg-[#FAF8F4] p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`rounded-md p-1.5 transition ${
                  viewport === 'desktop'
                    ? 'bg-[#141413] text-white'
                    : 'text-[#5C5B57] hover:text-[#141413]'
                }`}
                title="桌面视图"
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`rounded-md p-1.5 transition ${
                  viewport === 'mobile'
                    ? 'bg-[#141413] text-white'
                    : 'text-[#5C5B57] hover:text-[#141413]'
                }`}
                title="手机视图"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#141413] bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-[#FAF8F4]"
              title="重新载入成品"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重载</span>
            </button>

            <button
              type="button"
              onClick={() => onAddNote(creation.title)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#141413] bg-[#C9F04B] px-2.5 py-1.5 text-xs font-bold text-[#141413] hover:brightness-95"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">记脑洞</span>
            </button>

            <a
              href={resolvedUrl}
              download={`${issueDate}-${creation.id}.html`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#141413] bg-white px-2.5 py-1.5 text-xs font-semibold hover:bg-[#FAF8F4]"
              title="下载独立 HTML 源码"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">源码</span>
            </a>

            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[#141413] bg-[#141413] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2E2E2B]"
              title="新窗口全屏打开"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">全屏</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg border border-[#141413] bg-white p-1.5 text-[#141413] hover:bg-[#FFE5DF]"
              aria-label="关闭"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sandboxed Canvas Stage */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#ECEAE4] bg-dot-grid p-2 sm:p-4">
          <div
            className={`h-full overflow-hidden rounded-lg border-2 border-[#141413] bg-white transition-all duration-200 ${
              viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
            }`}
          >
            <iframe
              key={`${creation.id}-${reloadKey}`}
              src={resolvedUrl}
              title={creation.title}
              sandbox="allow-scripts allow-forms allow-downloads allow-pointer-lock"
              className="h-full w-full border-0 bg-white"
            />
          </div>
        </div>

        {/* Footer Safety & Pitch Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#141413] bg-white px-4 py-2 text-xs text-[#5C5B57]">
          <p className="line-clamp-1 flex-1">{creation.pitch}</p>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono-tech text-[11px] text-[#395408]">
            <ShieldCheck className="h-3.5 w-3.5" />
            SANDBOX ISOLATED
          </span>
        </div>
      </div>
    </div>
  );
}
