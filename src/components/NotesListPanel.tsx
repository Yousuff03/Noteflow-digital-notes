import {
  ArrowUpDown,
  CheckSquare,
  Folder,
  Menu,
  Pin,
  SquarePen,
} from 'lucide-react';
import type {
  Note,
  NoteCategory,
  SidebarSection,
  SortOption,
} from '../types/note';
import { getChecklistProgress, getNotePlainText } from '../utils/notesLogic';

interface NotesListPanelProps {
  notes: Note[];
  selectedNoteId: string | null;
  activeSection: SidebarSection;
  activeCategory: NoteCategory | 'All';
  searchQuery: string;
  sortBy: SortOption;
  onSelectNote: (note: Note) => void;
  onSortChange: (sort: SortOption) => void;
  onCreateNote: () => void;
  onResetFilters: () => void;
  onOpenSidebar: () => void;
  onRequestEmptyTrash: () => void;
}

const SECTION_TITLES: Record<SidebarSection, string> = {
  all: 'All Notes',
  my: 'All Notes',
  recent: 'Recent Notes',
  pinned: 'Pinned Notes',
  archived: 'Archived Notes',
  trash: 'Recently Deleted',
};

function formatCompactListDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }

  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
}

export function NotesListPanel({
  notes,
  selectedNoteId,
  activeSection,
  activeCategory,
  searchQuery,
  sortBy,
  onSelectNote,
  onSortChange,
  onCreateNote,
  onResetFilters,
  onOpenSidebar,
  onRequestEmptyTrash,
}: NotesListPanelProps) {
  const heading =
    activeCategory !== 'All' ? activeCategory : SECTION_TITLES[activeSection];

  const showPinnedGrouping =
    (activeSection === 'all' || activeSection === 'my' || activeSection === 'recent') &&
    notes.some((n) => n.pinned) &&
    notes.some((n) => !n.pinned);

  const pinnedNotes = showPinnedGrouping ? notes.filter((n) => n.pinned) : [];
  const otherNotes = showPinnedGrouping ? notes.filter((n) => !n.pinned) : notes;

  const renderNoteRow = (note: Note, showDivider: boolean) => {
    const isSelected = note.id === selectedNoteId;
    const displayTitle = note.title.trim() || 'New Note';
    const plainContent = getNotePlainText(note.content);
    const snippet = note.description.trim() || plainContent || 'No additional text';
    const compactDate = formatCompactListDate(note.updatedAt);
    const checklist = getChecklistProgress(note.content);

    return (
      <div key={note.id} className="px-2">
        <button
          type="button"
          data-testid="note-list-item"
          data-selected={isSelected ? 'true' : 'false'}
          onClick={() => onSelectNote(note)}
          className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B949] ${
            isSelected
              ? 'bg-[#E8E8ED] dark:bg-[#3A3A3C]'
              : 'hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E]/70'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold leading-snug text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {displayTitle}
            </h3>
            {note.pinned && !note.trashed && !note.archived && (
              <Pin
                aria-label="Pinned"
                className="h-3 w-3 shrink-0 text-[#E9B949] fill-current"
              />
            )}
          </div>

          <div className="mt-0.5 flex items-baseline gap-2 text-[12.5px] leading-snug">
            <span className="shrink-0 font-mono-tabular text-[#1D1D1F]/70 dark:text-[#F5F5F7]/75">
              {compactDate}
            </span>
            <span className="truncate text-[#86868B] dark:text-[#98989D]">
              {snippet}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[#86868B] dark:text-[#98989D]">
            <span className="inline-flex items-center gap-1 truncate">
              <Folder className="h-3 w-3 shrink-0 text-[#86868B]/80 dark:text-[#98989D]/80" />
              <span className="truncate">{note.category}</span>
            </span>
            {checklist.total > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-tabular shrink-0">
                  <CheckSquare className="h-3 w-3" />
                  {checklist.completed}/{checklist.total}
                </span>
              </>
            )}
          </div>
        </button>

        {showDivider && !isSelected && (
          <div className="mx-3 h-px bg-[#E5E5EA]/80 dark:bg-[#3A3A3C]/80" />
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="Notes list"
      className="flex h-full w-full md:w-[288px] lg:w-[304px] shrink-0 flex-col bg-[#FFFFFF] dark:bg-[#1C1C1E] border-r border-[#E5E5EA] dark:border-[#3A3A3C]"
    >
      {/* Middle Column Header */}
      <header className="flex h-12 items-center justify-between gap-2 border-b border-[#E5E5EA] dark:border-[#3A3A3C] px-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open folders sidebar"
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-md text-[#86868B] dark:text-[#98989D] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="h-[17px] w-[17px]" />
          </button>

          <div className="flex items-baseline gap-1.5 min-w-0">
            <h1 className="text-[14px] font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {heading}
            </h1>
            <span
              data-testid="notes-result-count"
              className="text-[12px] font-mono-tabular text-[#86868B] dark:text-[#98989D] shrink-0"
            >
              {notes.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {activeSection === 'trash' && notes.length > 0 ? (
            <button
              type="button"
              onClick={onRequestEmptyTrash}
              className="rounded-md px-2 py-1 text-[12px] font-medium text-[#C41A16] dark:text-[#FF6961] hover:bg-[#FFF5F5] dark:hover:bg-[#3A1E1E] transition-colors cursor-pointer whitespace-nowrap"
            >
              Empty
            </button>
          ) : (
            <div className="relative flex items-center">
              <label htmlFor="notes-sort-select" className="sr-only">
                Sort notes
              </label>
              <ArrowUpDown
                aria-hidden="true"
                className="pointer-events-none absolute left-1.5 h-3 w-3 text-[#86868B] dark:text-[#98989D]"
              />
              <select
                id="notes-sort-select"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="h-7 rounded-md bg-transparent pl-5 pr-1.5 text-[12px] text-[#86868B] dark:text-[#98989D] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#E9B949] cursor-pointer"
              >
                <option value="updated" className="bg-[#FFFFFF] text-[#1D1D1F] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]">
                  Edited
                </option>
                <option value="newest" className="bg-[#FFFFFF] text-[#1D1D1F] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]">
                  Newest
                </option>
                <option value="oldest" className="bg-[#FFFFFF] text-[#1D1D1F] dark:bg-[#2C2C2E] dark:text-[#F5F5F7]">
                  Oldest
                </option>
              </select>
            </div>
          )}

          {/* Mobile quick compose button */}
          <button
            type="button"
            onClick={onCreateNote}
            aria-label="Create new note"
            title="New Note"
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-md text-[#E9B949] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors cursor-pointer"
          >
            <SquarePen className="h-[17px] w-[17px]" strokeWidth={1.85} />
          </button>
        </div>
      </header>

      {/* Scrollable Note Rows */}
      <div className="flex-1 overflow-y-auto py-2" data-testid="notes-container">
        {notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <p className="text-[13.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              {searchQuery.trim()
                ? 'No matching notes'
                : activeSection === 'trash'
                ? 'No deleted notes'
                : activeSection === 'archived'
                ? 'No archived notes'
                : 'No Notes'}
            </p>
            <p className="mt-1 text-[12.5px] text-[#86868B] dark:text-[#98989D]">
              {searchQuery.trim()
                ? 'Try a different search term or folder.'
                : activeSection === 'trash'
                ? 'Deleted notes appear here until permanently removed.'
                : 'Create a note to start writing.'}
            </p>
            {searchQuery.trim() || activeCategory !== 'All' ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-3.5 rounded-md border border-[#E5E5EA] dark:border-[#3A3A3C] px-3 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            ) : activeSection !== 'trash' && activeSection !== 'archived' ? (
              <button
                type="button"
                onClick={onCreateNote}
                className="mt-3.5 rounded-md border border-[#E5E5EA] dark:border-[#3A3A3C] px-3 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] transition-colors cursor-pointer"
              >
                New Note
              </button>
            ) : null}
          </div>
        ) : showPinnedGrouping ? (
          <div className="space-y-3">
            <div>
              <p className="px-5 pb-1 text-[11px] font-medium text-[#86868B] dark:text-[#98989D]">
                Pinned
              </p>
              <div className="space-y-0.5">
                {pinnedNotes.map((note, idx) =>
                  renderNoteRow(note, idx < pinnedNotes.length - 1)
                )}
              </div>
            </div>

            <div>
              <p className="px-5 pb-1 text-[11px] font-medium text-[#86868B] dark:text-[#98989D]">
                Notes
              </p>
              <div className="space-y-0.5">
                {otherNotes.map((note, idx) =>
                  renderNoteRow(note, idx < otherNotes.length - 1)
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-0.5">
            {notes.map((note, idx) => renderNoteRow(note, idx < notes.length - 1))}
          </div>
        )}
      </div>
    </section>
  );
}
