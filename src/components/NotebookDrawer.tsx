import { useState } from 'react';
import { Download, Lightbulb, Plus, Trash2, X } from 'lucide-react';
import type { SparkNote } from '../types/issue';

interface NotebookDrawerProps {
  open: boolean;
  notes: SparkNote[];
  draftTarget: { type: SparkNote['targetType']; title: string } | null;
  issueDate: string;
  onSaveNote: (note: Omit<SparkNote, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
  onClearDraftTarget: () => void;
  onClose: () => void;
}

export function NotebookDrawer({
  open,
  notes,
  draftTarget,
  issueDate,
  onSaveNote,
  onDeleteNote,
  onClearDraftTarget,
  onClose,
}: NotebookDrawerProps) {
  const [content, setContent] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    onSaveNote({
      issueDate,
      targetType: draftTarget?.type ?? 'general',
      targetTitle: draftTarget?.title ?? `${issueDate} 自由脑洞`,
      content: trimmed,
    });
    setContent('');
    onClearDraftTarget();
  };

  const handleExportMarkdown = () => {
    const md = [
      '# Daily Spark 我的脑洞随手记',
      '',
      ...notes.map(
        (n) =>
          `## [${n.issueDate}] ${n.targetTitle}\n\n${n.content}\n\n_记录于 ${new Date(
            n.createdAt
          ).toLocaleString('zh-CN')}_\n`
      ),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-spark-notes-${issueDate}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
            <Lightbulb className="h-5 w-5 text-[#E8452C]" />
            <h2 className="text-base font-bold">脑洞随手记</h2>
            <span className="rounded-full border border-[#141413] bg-[#C9F04B] px-2 py-0.5 font-mono-tech text-xs font-bold">
              {notes.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {notes.length > 0 && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1 rounded-lg border border-[#141413] bg-white px-2.5 py-1 text-xs font-semibold hover:bg-[#FAF8F4]"
              >
                <Download className="h-3.5 w-3.5" />
                导出 MD
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#141413] p-1.5 hover:bg-[#FAF8F4]"
              aria-label="关闭脑洞本"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Add Note Form */}
        <form onSubmit={handleSubmit} className="border-b-2 border-[#141413] bg-white p-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-mono-tech font-semibold text-[#5C5B57]">
              关联：{draftTarget ? draftTarget.title : `${issueDate} 自由记录`}
            </span>
            {draftTarget && (
              <button
                type="button"
                onClick={onClearDraftTarget}
                className="text-[#E8452C] hover:underline"
              >
                切换为自由记录
              </button>
            )}
          </div>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="写下你的联想、二创点子、或者想做的下一个落地实验……"
            className="w-full resize-none rounded-lg border-2 border-[#141413] bg-[#FAF8F4] p-2.5 text-sm outline-none focus:bg-white"
          />
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[11px] text-[#5C5B57]">仅保存于你的本地浏览器</span>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#141413] bg-[#141413] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E8452C]"
            >
              <Plus className="h-3.5 w-3.5" />
              记下来
            </button>
          </div>
        </form>

        {/* Saved Notes */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {notes.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-[#141413]/30 p-8 text-center text-sm text-[#5C5B57]">
              还没有记录任何脑洞。逛到激发灵感的点子时，随手点一下「记脑洞」就能存进这里。
            </div>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                className="rounded-xl border-2 border-[#141413] bg-white p-3.5 studio-shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tech text-[11px] font-bold text-[#234FE3]">
                      {note.issueDate}
                    </span>
                    <h3 className="text-xs font-bold text-[#141413]">{note.targetTitle}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    className="rounded p-1 text-[#5C5B57] hover:bg-[#FFE5DF] hover:text-[#E8452C]"
                    title="删除"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#141413]">
                  {note.content}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
