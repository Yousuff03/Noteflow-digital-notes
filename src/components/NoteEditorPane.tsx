import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  Download,
  FileText,
  Folder,
  MoreHorizontal,
  Pin,
  Plus,
  RotateCcw,
  Share,
  Sparkles,
  SquarePen,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  NOTE_CATEGORIES,
  type Note,
  type NoteCategory,
} from '../types/note';
import {
  htmlToPlainText,
  parseTagInput,
  plainTextToSafeHtml,
} from '../utils/notesLogic';
import { downloadNoteAsPdf, downloadNoteAsTxt } from '../utils/exportNotes';
import { RichTextEditor } from './RichTextEditor';
import { AiAssistantPanel } from './AiAssistantPanel';

interface NoteEditorPaneProps {
  note: Note | null;
  backLabel: string;
  onMobileBack: () => void;
  onCreateNote: () => void;
  onUpdateNote: (id: string, patch: Partial<Note>) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onMoveToTrash: (id: string) => void;
  onRestoreFromTrash: (id: string) => void;
  onRequestPermanentDelete: (note: Note) => void;
  onExportAllPdf: () => void;
  onExportAllTxt: () => void;
  onTagClick: (tag: string) => void;
  onNotify: (message: string) => void;
}

function formatAppleFullDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function NoteEditorPane({
  note,
  backLabel,
  onMobileBack,
  onCreateNote,
  onUpdateNote,
  onTogglePin,
  onToggleArchive,
  onMoveToTrash,
  onRestoreFromTrash,
  onRequestPermanentDelete,
  onExportAllPdf,
  onExportAllTxt,
  onTagClick,
  onNotify,
}: NoteEditorPaneProps) {
  const [tagDraft, setTagDraft] = useState('');
  const [addingTag, setAddingTag] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [showFormatting, setShowFormatting] = useState(true);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Reset transient editor UI when switching notes
  useEffect(() => {
    setTagDraft('');
    setAddingTag(false);
    setSaveState('saved');
    setExportMenuOpen(false);
    setMoreMenuOpen(false);
  }, [note?.id]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Close menus on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (
        exportMenuOpen &&
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
      if (
        moreMenuOpen &&
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setMoreMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen, moreMenuOpen]);

  const iconBtnClass = (active = false) =>
    `flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B949] ${
      active
        ? 'bg-[#E8E8ED] dark:bg-[#3A3A3C] text-[#E9B949]'
        : 'text-[#86868B] dark:text-[#98989D] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
    }`;

  // Empty state when no note is selected
  if (!note) {
    return (
      <main className="flex flex-1 flex-col bg-[#FFFFFF] dark:bg-[#1C1C1E] min-w-0">
        <header className="flex h-12 items-center justify-between border-b border-[#E5E5EA] dark:border-[#3A3A3C] px-4 shrink-0">
          <button
            type="button"
            onClick={onMobileBack}
            className="md:hidden inline-flex items-center gap-0.5 text-[13.5px] font-medium text-[#E9B949] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </button>
          <div className="flex-1" />
          <button
            type="button"
            onClick={onCreateNote}
            aria-label="New Note"
            title="New Note (Alt+N)"
            className={iconBtnClass(false)}
          >
            <SquarePen className="h-[16px] w-[16px]" strokeWidth={1.75} />
          </button>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-[15px] font-medium text-[#86868B] dark:text-[#98989D]">
            Select a note or create a new one
          </p>
          <button
            type="button"
            onClick={onCreateNote}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3.5 py-1.5 text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] transition-colors cursor-pointer"
          >
            <SquarePen className="h-3.5 w-3.5 text-[#E9B949]" />
            <span>New Note</span>
          </button>
        </div>
      </main>
    );
  }

  const isTrashed = note.trashed;

  const triggerUpdate = (patch: Partial<Note>) => {
    setSaveState('saving');
    onUpdateNote(note.id, patch);
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setSaveState('saved');
    }, 300);
  };

  const handleAddTags = () => {
    const parsed = parseTagInput(tagDraft);
    if (parsed.length === 0) {
      setAddingTag(false);
      return;
    }
    const merged = Array.from(new Set([...note.tags, ...parsed]));
    triggerUpdate({ tags: merged });
    setTagDraft('');
    setAddingTag(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    triggerUpdate({ tags: note.tags.filter((t) => t !== tagToRemove) });
  };

  const handleExportPdf = () => {
    downloadNoteAsPdf(note);
    setExportMenuOpen(false);
    onNotify('Exported note as PDF');
  };

  const handleExportTxt = () => {
    downloadNoteAsTxt(note);
    setExportMenuOpen(false);
    onNotify('Exported note as TXT');
  };

  const handleAiInsertContent = (textChunk: string) => {
    const safeChunkHtml = plainTextToSafeHtml(textChunk);
    const separator = note.content.trim() ? '<hr />' : '';
    triggerUpdate({ content: `${note.content}${separator}${safeChunkHtml}` });
    onNotify('Inserted AI response into note');
  };

  const handleAiApplyTitle = (suggestedTitle: string) => {
    triggerUpdate({ title: suggestedTitle });
    onNotify('Applied suggested title');
  };

  const aiReadableContent = htmlToPlainText(note.content);

  return (
    <main className="flex flex-1 flex-col bg-[#FFFFFF] dark:bg-[#1C1C1E] min-w-0 h-full overflow-hidden">
      {/* Minimal Native macOS Editor Toolbar */}
      <header className="flex h-12 items-center justify-between gap-2 border-b border-[#E5E5EA] dark:border-[#3A3A3C] px-3 sm:px-4 shrink-0">
        {/* Left: Mobile Back + Save Status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onMobileBack}
            aria-label={`Back to ${backLabel}`}
            className="md:hidden inline-flex items-center gap-0.5 text-[13.5px] font-medium text-[#E9B949] hover:opacity-80 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="truncate max-w-[110px]">{backLabel}</span>
          </button>

          <span className="hidden md:inline-block text-[12px] text-[#86868B] dark:text-[#98989D] whitespace-nowrap">
            {saveState === 'saving' ? 'Saving…' : 'Saved'}
          </span>
        </div>

        {/* Right: Monochrome Outline Toolbar Icons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* New Note */}
          <button
            type="button"
            onClick={onCreateNote}
            aria-label="New note"
            title="New Note (Alt+N)"
            className={iconBtnClass(false)}
          >
            <SquarePen className="h-[16px] w-[16px]" strokeWidth={1.75} />
          </button>

          {/* Pin Note */}
          {!isTrashed && !note.archived && (
            <button
              type="button"
              onClick={() => onTogglePin(note.id)}
              aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
              aria-pressed={note.pinned}
              title={note.pinned ? 'Unpin note' : 'Pin note'}
              className={iconBtnClass(note.pinned)}
            >
              <Pin
                className={`h-[16px] w-[16px] ${note.pinned ? 'fill-current' : ''}`}
                strokeWidth={1.75}
              />
            </button>
          )}

          {/* Formatting Strip Toggle */}
          {!isTrashed && (
            <button
              type="button"
              onClick={() => setShowFormatting((prev) => !prev)}
              aria-label={showFormatting ? 'Hide formatting' : 'Show formatting'}
              aria-pressed={showFormatting}
              title="Formatting"
              className={iconBtnClass(showFormatting)}
            >
              <Type className="h-[16px] w-[16px]" strokeWidth={1.75} />
            </button>
          )}

          {/* Share / Export Menu */}
          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setExportMenuOpen((prev) => !prev);
                setMoreMenuOpen(false);
              }}
              aria-label="Export"
              aria-haspopup="menu"
              aria-expanded={exportMenuOpen}
              title="Share / Export"
              className={iconBtnClass(exportMenuOpen)}
            >
              <Share className="h-[16px] w-[16px]" strokeWidth={1.75} />
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                aria-label="Export options"
                className="absolute right-0 mt-1.5 w-48 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#2C2C2E] p-1 shadow-lg z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportPdf}
                  className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                  <span>Download as PDF</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportTxt}
                  className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                  <span>Download as TXT</span>
                </button>
                <div className="my-1 h-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportAllPdf();
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                  <span>Export All as PDF</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportAllTxt();
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                  <span>Export All as TXT</span>
                </button>
              </div>
            )}
          </div>

          {/* AI Assistant Toolbar Icon */}
          {!isTrashed && (
            <button
              type="button"
              onClick={() => setAiPanelOpen((prev) => !prev)}
              aria-label="AI Assistant"
              aria-expanded={aiPanelOpen}
              title="AI Assistant"
              className={iconBtnClass(aiPanelOpen)}
            >
              <Sparkles className="h-[16px] w-[16px]" strokeWidth={1.75} />
            </button>
          )}

          {/* More Options Menu */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen((prev) => !prev);
                setExportMenuOpen(false);
              }}
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={moreMenuOpen}
              title="More options"
              className={iconBtnClass(moreMenuOpen)}
            >
              <MoreHorizontal className="h-[16px] w-[16px]" strokeWidth={1.75} />
            </button>

            {moreMenuOpen && (
              <div
                role="menu"
                aria-label="More note options"
                className="absolute right-0 mt-1.5 w-48 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#2C2C2E] p-1 shadow-lg z-30"
              >
                {!isTrashed ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onToggleArchive(note.id);
                        setMoreMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] cursor-pointer"
                    >
                      {note.archived ? (
                        <>
                          <ArchiveRestore className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                          <span>Unarchive Note</span>
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                          <span>Archive Note</span>
                        </>
                      )}
                    </button>

                    <div className="my-1 h-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onMoveToTrash(note.id);
                        setMoreMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#C41A16] dark:text-[#FF6961] hover:bg-[#FFF5F5] dark:hover:bg-[#3A1E1E] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Note</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onRestoreFromTrash(note.id);
                        setMoreMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#3A3A3C] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                      <span>Restore Note</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onRequestPermanentDelete(note);
                        setMoreMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-[#C41A16] dark:text-[#FF6961] hover:bg-[#FFF5F5] dark:hover:bg-[#3A1E1E] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Permanently</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Trashed Notice Strip */}
      {isTrashed && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-5 py-2 text-[12.5px] text-[#86868B] dark:text-[#98989D] shrink-0">
          <span>This note is in Recently Deleted. Restore it to make changes.</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRestoreFromTrash(note.id)}
              className="rounded-md bg-[#1D1D1F] dark:bg-[#F5F5F7] px-2.5 py-1 text-[12px] font-medium text-[#FFFFFF] dark:text-[#1D1D1F] hover:opacity-90 cursor-pointer"
            >
              Restore
            </button>
            <button
              type="button"
              onClick={() => onRequestPermanentDelete(note)}
              className="rounded-md px-2.5 py-1 text-[12px] font-medium text-[#C41A16] dark:text-[#FF6961] hover:bg-[#FFF5F5] dark:hover:bg-[#3A1E1E] cursor-pointer"
            >
              Delete Permanently
            </button>
          </div>
        </div>
      )}

      {/* Main Writing Canvas + Optional AI Inspector */}
      <div className="flex flex-1 flex-col xl:flex-row min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-[740px] flex-col px-6 sm:px-10 lg:px-12 pt-5 pb-16">
            {/* Centered Apple Notes Last Edited Timestamp */}
            <p
              title={`Created ${formatAppleFullDate(note.createdAt)}`}
              className="mb-5 text-center text-[12px] font-mono-tabular text-[#86868B] dark:text-[#98989D]"
            >
              {formatAppleFullDate(note.updatedAt)}
            </p>

            {/* Title & Optional Subtitle */}
            <div className="mb-3 space-y-1">
              <label htmlFor="note-title-input" className="sr-only">
                Note title
              </label>
              <input
                id="note-title-input"
                type="text"
                value={note.title}
                disabled={isTrashed}
                onChange={(e) => triggerUpdate({ title: e.target.value })}
                placeholder="Title"
                className="w-full bg-transparent text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] leading-snug text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B]/60 dark:placeholder:text-[#98989D]/60 focus:outline-none disabled:opacity-60"
              />

              <label htmlFor="note-description-input" className="sr-only">
                Note subtitle
              </label>
              <input
                id="note-description-input"
                type="text"
                value={note.description}
                disabled={isTrashed}
                onChange={(e) => triggerUpdate({ description: e.target.value })}
                placeholder="Add a brief summary…"
                className="w-full bg-transparent text-[13.5px] text-[#86868B] dark:text-[#98989D] placeholder:text-[#86868B]/55 dark:placeholder:text-[#98989D]/55 focus:outline-none disabled:opacity-60"
              />
            </div>

            {/* Quiet Unboxed Folder & Tags Metadata Row */}
            <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-[#86868B] dark:text-[#98989D]">
              <div className="inline-flex items-center gap-1">
                <Folder className="h-3.5 w-3.5 text-[#E9B949]" strokeWidth={1.75} />
                <label htmlFor="note-category-select" className="sr-only">
                  Note folder
                </label>
                <select
                  id="note-category-select"
                  value={note.category}
                  disabled={isTrashed}
                  onChange={(e) =>
                    triggerUpdate({ category: e.target.value as NoteCategory })
                  }
                  className="bg-transparent text-[12px] font-medium text-[#1D1D1F]/80 dark:text-[#F5F5F7]/80 hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] focus:outline-none cursor-pointer disabled:opacity-60"
                >
                  {NOTE_CATEGORIES.map((cat) => (
                    <option
                      key={cat}
                      value={cat}
                      className="bg-[#FFFFFF] text-[#1D1D1F] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]"
                    >
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <span aria-hidden="true" className="text-[#E5E5EA] dark:text-[#3A3A3C]">
                ·
              </span>

              {/* Clean inline #tags */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {note.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onTagClick(tag)}
                      className="text-[#86868B] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                    >
                      #{tag}
                    </button>
                    {!isTrashed && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="text-[#86868B]/60 hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}

                {!isTrashed &&
                  (addingTag ? (
                    <div className="inline-flex items-center gap-1">
                      <label htmlFor="note-tag-input" className="sr-only">
                        New tag name
                      </label>
                      <input
                        id="note-tag-input"
                        type="text"
                        autoFocus
                        value={tagDraft}
                        onChange={(e) => setTagDraft(e.target.value)}
                        onBlur={handleAddTags}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',') {
                            e.preventDefault();
                            handleAddTags();
                          } else if (e.key === 'Escape') {
                            setTagDraft('');
                            setAddingTag(false);
                          }
                        }}
                        placeholder="tag name"
                        className="w-24 border-b border-[#E5E5EA] dark:border-[#3A3A3C] bg-transparent px-1 py-0.5 text-[12px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#E9B949] focus:outline-none"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingTag(true)}
                      className="inline-flex items-center gap-0.5 text-[#86868B] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add tag</span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Clean Writing Editor */}
            <RichTextEditor
              noteId={note.id}
              content={note.content}
              readOnly={isTrashed}
              showToolbar={showFormatting}
              onChange={(html) => triggerUpdate({ content: html })}
            />
          </div>
        </div>

        {/* Optional Docked AI Assistant Side Panel */}
        {aiPanelOpen && !isTrashed && (
          <AiAssistantPanel
            noteTitle={note.title}
            noteContent={aiReadableContent}
            onInsertContent={handleAiInsertContent}
            onApplyTitle={handleAiApplyTitle}
            onClose={() => setAiPanelOpen(false)}
          />
        )}
      </div>
    </main>
  );
}
