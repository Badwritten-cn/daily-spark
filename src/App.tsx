import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Flame,
  Lightbulb,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  ARCHETYPE_META,
  type CreationItem,
  type DailyIssue,
  type IssueIndex,
  type SparkNote,
} from './types/issue';
import { CreationPlayerModal } from './components/CreationPlayerModal';
import { ArchiveDrawer } from './components/ArchiveDrawer';
import { NotebookDrawer } from './components/NotebookDrawer';

const NOTES_STORAGE_KEY = 'daily-spark-notes-v1';

function toRelativeUrl(path: string): string {
  return path.startsWith('/') ? `.${path}` : path;
}

function loadNotes(): SparkNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SparkNote[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [indexData, setIndexData] = useState<IssueIndex | null>(null);
  const [currentDate, setCurrentDate] = useState<string>('');
  const [issue, setIssue] = useState<DailyIssue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeCreation, setActiveCreation] = useState<CreationItem | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('全部');
  const [onlyLanded, setOnlyLanded] = useState(false);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [notes, setNotes] = useState<SparkNote[]>(() => loadNotes());
  const [draftTarget, setDraftTarget] = useState<{
    type: SparkNote['targetType'];
    title: string;
  } | null>(null);

  // Sync notes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage quota errors
    }
  }, [notes]);

  // Load index.json once
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      try {
        const res = await fetch('./issues/index.json', { cache: 'no-cache' });
        if (!res.ok) throw new Error(`无法加载期数索引 (${res.status})`);
        const data = (await res.json()) as IssueIndex;
        if (cancelled) return;
        setIndexData(data);

        const params = new URLSearchParams(window.location.search);
        const requestedDate = params.get('issue');
        const validRequested =
          requestedDate && data.issues.some((i) => i.date === requestedDate)
            ? requestedDate
            : data.latest;
        setCurrentDate(validRequested);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '加载索引失败');
          setLoading(false);
        }
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load selected issue.json
  useEffect(() => {
    if (!currentDate) return;
    let cancelled = false;
    async function loadIssue() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`./issues/${currentDate}/issue.json`, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`无法加载 ${currentDate} 期内容`);
        const data = (await res.json()) as DailyIssue;
        if (cancelled) return;
        setIssue(data);
        setSelectedCategory('全部');
        setOnlyLanded(false);

        // Deep-link auto-open creation via ?play=<id>
        const params = new URLSearchParams(window.location.search);
        const playId = params.get('play');
        if (playId) {
          const found = data.top3Creations.find((c) => c.id === playId);
          if (found) setActiveCreation(found);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '加载当日内容失败');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadIssue();
    return () => {
      cancelled = true;
    };
  }, [currentDate]);

  const handleSelectDate = (date: string) => {
    setCurrentDate(date);
    setActiveCreation(null);
    const url = new URL(window.location.href);
    url.searchParams.set('issue', date);
    url.searchParams.delete('play');
    window.history.replaceState({}, '', url.toString());
  };

  const handleOpenCreation = (creation: CreationItem) => {
    setActiveCreation(creation);
    const url = new URL(window.location.href);
    if (currentDate) url.searchParams.set('issue', currentDate);
    url.searchParams.set('play', creation.id);
    window.history.replaceState({}, '', url.toString());
  };

  const handleCloseCreation = () => {
    setActiveCreation(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('play');
    window.history.replaceState({}, '', url.toString());
  };

  const currentIssueIdx = useMemo(() => {
    if (!indexData || !currentDate) return -1;
    return indexData.issues.findIndex((i) => i.date === currentDate);
  }, [indexData, currentDate]);

  const newerDate =
    currentIssueIdx > 0 && indexData ? indexData.issues[currentIssueIdx - 1].date : null;
  const olderDate =
    currentIssueIdx >= 0 && indexData && currentIssueIdx < indexData.issues.length - 1
      ? indexData.issues[currentIssueIdx + 1].date
      : null;

  const categories = useMemo(() => {
    if (!issue) return ['全部'];
    const set = new Set(issue.top10.map((item) => item.category));
    return ['全部', ...Array.from(set)];
  }, [issue]);

  const filteredTop10 = useMemo(() => {
    if (!issue) return [];
    return issue.top10.filter((item) => {
      if (onlyLanded && !item.creationId) return false;
      if (selectedCategory !== '全部' && item.category !== selectedCategory) return false;
      return true;
    });
  }, [issue, onlyLanded, selectedCategory]);

  const openNoteFor = (type: SparkNote['targetType'], title: string) => {
    setDraftTarget({ type, title });
    setNotebookOpen(true);
  };

  const handleSaveNote = (newNote: Omit<SparkNote, 'id' | 'createdAt'>) => {
    setNotes((prev) => [
      {
        ...newNote,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#141413]">
      {/* Sticky Editorial Masthead */}
      <header className="sticky top-0 z-30 border-b-2 border-[#141413] bg-[#FAF8F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#141413] bg-[#E8452C] text-white studio-shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-sm font-black tracking-tight sm:text-base">
                  DAILY SPARK
                </span>
                <span className="hidden rounded-full border border-[#141413] bg-[#C9F04B] px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase sm:inline-block">
                  GLOBAL LAB
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#5C5B57]">
                每日全球 10 大灵感 · 前 3 强制编码落地
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Date Navigator */}
            <div className="flex items-center rounded-lg border-2 border-[#141413] bg-white">
              <button
                type="button"
                disabled={!olderDate}
                onClick={() => olderDate && handleSelectDate(olderDate)}
                className="p-1.5 text-[#141413] transition hover:bg-[#FAF8F4] disabled:opacity-30"
                title="前一期"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="flex items-center gap-1.5 border-x border-[#141413]/20 px-2.5 py-1 font-mono-tech text-xs font-bold hover:bg-[#FAF8F4]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#E8452C]" />
                <span>{currentDate || '...'}</span>
              </button>
              <button
                type="button"
                disabled={!newerDate}
                onClick={() => newerDate && handleSelectDate(newerDate)}
                className="p-1.5 text-[#141413] transition hover:bg-[#FAF8F4] disabled:opacity-30"
                title="下一期"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftTarget(null);
                setNotebookOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#141413] bg-[#C9F04B] px-3 py-1.5 text-xs font-bold studio-shadow-sm transition hover:-translate-y-0.5"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">脑洞本</span>
              <span className="font-mono-tech">({notes.length})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6">
        {loading && (
          <div className="rounded-2xl border-2 border-[#141413] bg-white p-12 text-center studio-shadow">
            <p className="font-mono-tech text-sm font-bold">LOADING TODAY&apos;S SPARK LAB...</p>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl border-2 border-[#141413] bg-[#FFE5DF] p-8 text-center">
            <p className="font-bold text-[#B42914]">{error}</p>
          </div>
        )}

        {issue && !loading && (
          <>
            {/* Editorial Hero Lead */}
            <section className="relative overflow-hidden rounded-2xl border-2 border-[#141413] bg-white bg-dot-grid p-6 studio-shadow sm:p-10">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#141413] bg-[#141413] px-3 py-1 font-mono-tech text-xs font-bold text-[#C9F04B]">
                  ISSUE #{String(issue.issueNumber).padStart(3, '0')}
                </span>
                <span className="rounded-full border border-[#141413] bg-white px-3 py-1 font-mono-tech text-xs font-semibold">
                  {issue.date} · GLOBAL SIGNAL RADAR
                </span>
                <span className="rounded-full border border-[#141413] bg-[#FFE5DF] px-3 py-1 text-xs font-bold text-[#B42914]">
                  TOP 10 灵感 · TOP 3 真落地
                </span>
              </div>

              <h1 className="mt-5 max-w-4xl text-2xl font-black leading-tight tracking-tight text-[#141413] sm:text-4xl lg:text-[42px]">
                {issue.headline}
              </h1>

              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#43423E] sm:text-base">
                {issue.editorNote}
              </p>

              {/* Quick Archetype Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="font-mono-tech text-xs font-bold text-[#5C5B57]">
                  今日落地阵容 →
                </span>
                {issue.top3Creations.map((c, idx) => {
                  const meta = ARCHETYPE_META[c.archetype] ?? ARCHETYPE_META.wildcard;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleOpenCreation(c)}
                      className={`inline-flex items-center gap-1.5 rounded-full border border-[#141413] px-3 py-1 text-xs font-bold transition hover:-translate-y-0.5 ${meta.badgeBg} ${meta.badgeText}`}
                    >
                      <span className="font-mono-tech">0{idx + 1}</span>
                      <span>{meta.emoji}</span>
                      <span>{c.title}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* TOP 3 LANDED CREATIONS STAGE */}
            <section id="top3-stage" className="mt-12">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold uppercase tracking-widest text-[#E8452C]">
                    <Flame className="h-4 w-4" />
                    TODAY&apos;S TOP 3 LANDED CREATIONS
                  </div>
                  <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                    今日前三 · 强制落地展台
                  </h2>
                </div>
                <p className="text-xs font-medium text-[#5C5B57] sm:text-sm">
                  不止于阅读——每一个都是独立可运行的交互成品，点开即玩
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {issue.top3Creations.map((creation, idx) => {
                  const meta = ARCHETYPE_META[creation.archetype] ?? ARCHETYPE_META.wildcard;
                  const coverUrl = toRelativeUrl(creation.coverPath);
                  const entryUrl = toRelativeUrl(creation.entryPath);

                  return (
                    <article
                      key={creation.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border-2 border-[#141413] bg-white studio-shadow studio-shadow-hover"
                    >
                      {/* Cover Preview */}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenCreation(creation)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') handleOpenCreation(creation);
                        }}
                        className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden border-b-2 border-[#141413] bg-[#141413]"
                      >
                        <img
                          src={coverUrl}
                          alt={creation.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute left-3 top-3 flex items-center gap-1.5">
                          <span className="rounded-md border border-[#141413] bg-[#141413] px-2 py-0.5 font-mono-tech text-xs font-bold text-[#C9F04B]">
                            LANDED #0{idx + 1}
                          </span>
                          <span
                            className={`rounded-md border border-[#141413] px-2 py-0.5 text-xs font-bold ${meta.badgeBg} ${meta.badgeText}`}
                          >
                            {meta.emoji} {creation.archetypeLabel || meta.label}
                          </span>
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center bg-[#141413]/0 transition group-hover:bg-[#141413]/25">
                          <span className="inline-flex translate-y-2 items-center gap-1.5 rounded-full border-2 border-[#141413] bg-[#C9F04B] px-4 py-2 text-xs font-black text-[#141413] opacity-0 studio-shadow-sm transition group-hover:translate-y-0 group-hover:opacity-100">
                            <Play className="h-3.5 w-3.5 fill-current" />
                            立即上手体验
                          </span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center justify-between text-xs text-[#5C5B57]">
                          <span className="font-mono-tech font-semibold">
                            源自 TOP #{creation.fromRank} 灵感
                          </span>
                          <button
                            type="button"
                            onClick={() => openNoteFor('creation', creation.title)}
                            className="inline-flex items-center gap-1 font-semibold text-[#141413] hover:text-[#E8452C]"
                          >
                            <Lightbulb className="h-3.5 w-3.5" />
                            记脑洞
                          </button>
                        </div>

                        <h3 className="mt-2 text-xl font-black leading-snug text-[#141413]">
                          {creation.title}
                        </h3>

                        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#43423E]">
                          {creation.pitch}
                        </p>

                        {creation.highlights && creation.highlights.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {creation.highlights.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#5C5B57] ring-1 ring-[#141413]/15"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-5 flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleOpenCreation(creation)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#141413] bg-[#141413] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#E8452C]"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            打开体验
                          </button>
                          <a
                            href={entryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-xl border-2 border-[#141413] bg-white px-3 py-2.5 text-sm font-bold text-[#141413] transition hover:bg-[#FAF8F4]"
                            title="新窗口全屏打开"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* TOP 10 GLOBAL SIGNAL RADAR */}
            <section id="top10-radar" className="mt-16">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-bold uppercase tracking-widest text-[#234FE3]">
                    <Compass className="h-4 w-4" />
                    GLOBAL SIGNAL RADAR · TOP 10
                  </div>
                  <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                    今日全球 Top 10 灵感墙
                  </h2>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-full border border-[#141413] px-3 py-1 text-xs font-bold transition ${
                        selectedCategory === cat
                          ? 'bg-[#141413] text-white'
                          : 'bg-white text-[#141413] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOnlyLanded((v) => !v)}
                    className={`rounded-full border border-[#141413] px-3 py-1 text-xs font-bold transition ${
                      onlyLanded
                        ? 'bg-[#E8452C] text-white'
                        : 'bg-[#FFE5DF] text-[#B42914] hover:brightness-95'
                    }`}
                  >
                    只看已落地 Top 3
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredTop10.map((item) => {
                  const linkedCreation = item.creationId
                    ? issue.top3Creations.find((c) => c.id === item.creationId)
                    : undefined;

                  return (
                    <article
                      key={item.rank}
                      className="flex flex-col justify-between rounded-2xl border-2 border-[#141413] bg-white p-5 studio-shadow-sm transition hover:shadow-[4px_4px_0px_#141413]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#141413] font-mono-tech text-xs font-black ${
                                item.rank <= 3
                                  ? 'bg-[#E8452C] text-white'
                                  : 'bg-[#FAF8F4] text-[#141413]'
                              }`}
                            >
                              {String(item.rank).padStart(2, '0')}
                            </span>
                            <span className="rounded-md border border-[#141413]/25 bg-[#FAF8F4] px-2 py-0.5 text-xs font-bold text-[#141413]">
                              {item.category}
                            </span>
                            <span className="font-mono-tech text-[11px] font-semibold text-[#5C5B57]">
                              {item.region}
                            </span>
                          </div>

                          {linkedCreation && (
                            <button
                              type="button"
                              onClick={() => handleOpenCreation(linkedCreation)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#141413] bg-[#C9F04B] px-2.5 py-0.5 text-xs font-black text-[#141413] transition hover:brightness-95"
                            >
                              <span>已落地 · 体验</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <h3 className="mt-3 text-lg font-extrabold leading-snug text-[#141413]">
                          {item.title}
                        </h3>

                        <p className="mt-2 text-sm leading-relaxed text-[#43423E]">
                          {item.summary}
                        </p>

                        {/* Brainstorm Spark Callout */}
                        <div className="mt-3.5 rounded-xl border border-[#141413]/20 bg-[#FAF8F4] px-3.5 py-2.5">
                          <p className="text-xs leading-relaxed text-[#141413]">
                            <span className="mr-1.5 font-mono-tech font-bold text-[#234FE3]">
                              SPARK?
                            </span>
                            {item.sparkQuestion}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#141413]/10 pt-3 text-xs">
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#5C5B57] hover:text-[#234FE3] hover:underline"
                        >
                          <span>信源：{item.sourceName}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>

                        <button
                          type="button"
                          onClick={() => openNoteFor('top10', `#${item.rank} ${item.title}`)}
                          className="inline-flex items-center gap-1 font-bold text-[#141413] hover:text-[#E8452C]"
                        >
                          <Lightbulb className="h-3.5 w-3.5" />
                          记脑洞
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Studio Footer */}
      <footer className="border-t-2 border-[#141413] bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#5C5B57] sm:px-6">
          <div className="flex items-center gap-2 font-mono-tech">
            <span className="font-bold text-[#141413]">DAILY SPARK</span>
            <span>·</span>
            <span>ZERO-API AGENT-CRAFTED DAILY LAB</span>
          </div>
          <div>每条内容保留原始出处，Top 3 成品均在浏览器沙箱内安全运行。</div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <CreationPlayerModal
        creation={activeCreation}
        issueDate={currentDate}
        onClose={handleCloseCreation}
        onAddNote={(title) => openNoteFor('creation', title)}
      />

      <ArchiveDrawer
        open={archiveOpen}
        issues={indexData?.issues ?? []}
        currentDate={currentDate}
        onSelect={handleSelectDate}
        onClose={() => setArchiveOpen(false)}
      />

      <NotebookDrawer
        open={notebookOpen}
        notes={notes}
        draftTarget={draftTarget}
        issueDate={currentDate || 'today'}
        onSaveNote={handleSaveNote}
        onDeleteNote={handleDeleteNote}
        onClearDraftTarget={() => setDraftTarget(null)}
        onClose={() => setNotebookOpen(false)}
      />
    </div>
  );
}
