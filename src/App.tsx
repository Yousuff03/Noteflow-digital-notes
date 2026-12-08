import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Note,
  NoteCategory,
  SidebarSection,
  SortOption,
  ThemeMode,
} from './types/note';
import {
  computeDashboardStats,
  createNewNote,
  filterAndSortNotes,
  getNotePlainText,
} from './utils/notesLogic';
import {
  downloadAllNotesAsPdf,
  downloadAllNotesAsTxt,
} from './utils/exportNotes';
import {
  loadNotesFromStorage,
  loadThemeFromStorage,
  saveNotesToStorage,
  saveThemeToStorage,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { NotesListPanel } from './components/NotesListPanel';
import { NoteEditorPane } from './components/NoteEditorPane';
import { SettingsModal } from './components/SettingsModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast, type ToastMessage } from './components/Toast';

type ConfirmState =
  | { type: 'none' }
  | { type: 'delete-single'; note: Note }
  | { type: 'empty-trash' };

const SECTION_LABELS: Record<SidebarSection, string> = {
  all: 'All Notes',
  my: 'All Notes',
  recent: 'Recent',
  pinned: 'Pinned',
  archived: 'Archived',
  trash: 'Deleted',
};

export default function App() {
  const [notes, setNotes] = useState<Note[]>(() => loadNotesFromStorage());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeFromStorage());
  const [activeSection, setActiveSection] = useState<SidebarSection>('all');
  const [activeCategory, setActiveCategory] = useState<NoteCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>({ type: 'none' });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemeToStorage(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback(
    (text: string, options?: { undoLabel?: string; onUndo?: () => void }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        text,
        undoLabel: options?.undoLabel,
        onUndo: options?.onUndo,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4500);
    },
    []
  );

  const updateLocalNotes = useCallback((updater: (prev: Note[]) => Note[]) => {
    setNotes((prev) => {
      const next = updater(prev);
      saveNotesToStorage(next);
      return next;
    });
  }, []);

  // Remove completely blank newly created draft when switching away
  const finalizeCurrentSelection = useCallback(
    (nextNoteId: string | null) => {
      if (!selectedNoteId || selectedNoteId === nextNoteId) return;
      const current = notes.find((n) => n.id === selectedNoteId);
      const isBlankNewDraft =
        selectedNoteId === newlyCreatedId &&
        current &&
        current.title.trim() === '' &&
        current.description.trim() === '' &&
        getNotePlainText(current.content) === '';

      if (isBlankNewDraft) {
        updateLocalNotes((prev) => prev.filter((n) => n.id !== selectedNoteId));
        setNewlyCreatedId(null);
      }
    },
    [selectedNoteId, newlyCreatedId, notes, updateLocalNotes]
  );

  const stats = useMemo(() => computeDashboardStats(notes), [notes]);

  const visibleNotes = useMemo(
    () =>
      filterAndSortNotes(notes, {
        section: activeSection,
        category: activeCategory,
        searchQuery,
        sortBy,
      }),
    [notes, activeSection, activeCategory, searchQuery, sortBy]
  );

  // Keep a note selected in the 3-column desktop view whenever notes are visible
  useEffect(() => {
    if (visibleNotes.length === 0) {
      if (selectedNoteId !== null) {
        setSelectedNoteId(null);
      }
      return;
    }
    const stillVisible = visibleNotes.some((n) => n.id === selectedNoteId);
    if (!stillVisible) {
      setSelectedNoteId(visibleNotes[0].id);
    }
  }, [visibleNotes, selectedNoteId]);

  const activeNote = useMemo(
    () => visibleNotes.find((n) => n.id === selectedNoteId) ?? null,
    [visibleNotes, selectedNoteId]
  );

  const handleCreateNote = useCallback(() => {
    finalizeCurrentSelection(null);
    const defaultCategory: NoteCategory =
      activeCategory !== 'All' ? activeCategory : 'Personal';
    const created = createNewNote({
      category: defaultCategory,
      pinned: activeSection === 'pinned',
    });
    updateLocalNotes((prev) => [created, ...prev]);
    if (activeSection === 'archived' || activeSection === 'trash') {
      setActiveSection('all');
    }
    setNewlyCreatedId(created.id);
    setSelectedNoteId(created.id);
    setMobileView('editor');

    window.requestAnimationFrame(() => {
      document.getElementById('note-title-input')?.focus();
    });
  }, [activeCategory, activeSection, finalizeCurrentSelection, updateLocalNotes]);

  // Global macOS-style keyboard shortcuts: Cmd/Ctrl+K (Search), Alt+N (New Note)
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateNote();
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [handleCreateNote]);

  const handleSelectNote = (note: Note) => {
    finalizeCurrentSelection(note.id);
    setSelectedNoteId(note.id);
    setMobileView('editor');
  };

  const handleSelectSection = (section: SidebarSection) => {
    finalizeCurrentSelection(null);
    setActiveSection(section);
    setMobileView('list');
  };

  const handleSelectCategory = (category: NoteCategory | 'All') => {
    finalizeCurrentSelection(null);
    setActiveCategory(category);
    setMobileView('list');
  };

  const handleUpdateNote = (id: string, patch: Partial<Note>) => {
    const nowIso = new Date().toISOString();
    let updatedNote: Note | null = null;
    updateLocalNotes((prev) =>
      prev.map((note) => {
        if (note.id !== id) return note;
        updatedNote = {
          ...note,
          ...patch,
          updatedAt: nowIso,
        };
        return updatedNote;
      })
    );
    if (updatedNote && id === newlyCreatedId) {
      const snapshot = updatedNote as Note;
      const hasContent =
        snapshot.title.trim() !== '' ||
        snapshot.description.trim() !== '' ||
        getNotePlainText(snapshot.content) !== '';
      if (hasContent) {
        setNewlyCreatedId(null);
      }
    }
  };

  const handleTogglePin = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const nextPinned = !target.pinned;
    const updated: Note = {
      ...target,
      pinned: nextPinned,
      updatedAt: new Date().toISOString(),
    };
    updateLocalNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    showToast(nextPinned ? 'Note pinned' : 'Note unpinned');
  };

  const handleToggleArchive = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const nextArchived = !target.archived;
    const updated: Note = {
      ...target,
      archived: nextArchived,
      pinned: nextArchived ? false : target.pinned,
      updatedAt: new Date().toISOString(),
    };
    updateLocalNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));

    showToast(nextArchived ? 'Note archived' : 'Note unarchived', {
      undoLabel: 'Undo',
      onUndo: () => {
        const reverted: Note = {
          ...updated,
          archived: !nextArchived,
          pinned: target.pinned,
          updatedAt: new Date().toISOString(),
        };
        updateLocalNotes((prev) => prev.map((n) => (n.id === id ? reverted : n)));
      },
    });
  };

  const handleMoveToTrash = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const updated: Note = {
      ...target,
      trashed: true,
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    updateLocalNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    setMobileView('list');

    showToast('Moved to Recently Deleted', {
      undoLabel: 'Undo',
      onUndo: () => {
        const reverted: Note = {
          ...updated,
          trashed: false,
          pinned: target.pinned,
          archived: target.archived,
          updatedAt: new Date().toISOString(),
        };
        updateLocalNotes((prev) => prev.map((n) => (n.id === id ? reverted : n)));
      },
    });
  };

  const handleRestoreFromTrash = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    const updated: Note = {
      ...target,
      trashed: false,
      archived: false,
      updatedAt: new Date().toISOString(),
    };
    updateLocalNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    showToast('Note restored');
  };

  const handleConfirmPermanentDelete = () => {
    if (confirmState.type === 'delete-single') {
      const targetId = confirmState.note.id;
      updateLocalNotes((prev) => prev.filter((n) => n.id !== targetId));
      if (selectedNoteId === targetId) {
        setSelectedNoteId(null);
        setMobileView('list');
      }
      showToast('Note permanently deleted');
    } else if (confirmState.type === 'empty-trash') {
      updateLocalNotes((prev) => prev.filter((n) => !n.trashed));
      if (activeNote?.trashed) {
        setSelectedNoteId(null);
        setMobileView('list');
      }
      showToast('Recently Deleted emptied');
    }
    setConfirmState({ type: 'none' });
  };

  const handleExportAllPdf = () => {
    const exportSet = notes.filter((n) => !n.trashed);
    if (exportSet.length === 0) return;
    downloadAllNotesAsPdf(exportSet);
    showToast(`Exported ${exportSet.length} notes as PDF`);
  };

  const handleExportAllTxt = () => {
    const exportSet = notes.filter((n) => !n.trashed);
    if (exportSet.length === 0) return;
    downloadAllNotesAsTxt(exportSet);
    showToast(`Exported ${exportSet.length} notes as TXT`);
  };

  const handleTagClick = (tag: string) => {
    setSearchQuery(tag);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveCategory('All');
  };

  const backLabel =
    activeCategory !== 'All' ? activeCategory : SECTION_LABELS[activeSection];

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-[#F5F5F7]">
      {/* Column 1: Left Sidebar (Desktop persistent, Tablet/Mobile slide-over) */}
      <Sidebar
        activeSection={activeSection}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        searchInputRef={searchInputRef}
        stats={stats}
        theme={theme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSearchChange={setSearchQuery}
        onSelectSection={handleSelectSection}
        onSelectCategory={handleSelectCategory}
        onCreateNote={handleCreateNote}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Column 2: Middle Notes List (Hidden on mobile when editing a note) */}
      <div
        className={`${
          mobileView === 'editor' ? 'hidden md:flex' : 'flex'
        } h-full w-full md:w-auto shrink-0`}
      >
        <NotesListPanel
          notes={visibleNotes}
          selectedNoteId={selectedNoteId}
          activeSection={activeSection}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          sortBy={sortBy}
          onSelectNote={handleSelectNote}
          onSortChange={setSortBy}
          onCreateNote={handleCreateNote}
          onResetFilters={handleResetFilters}
          onOpenSidebar={() => setMobileMenuOpen(true)}
          onRequestEmptyTrash={() => setConfirmState({ type: 'empty-trash' })}
        />
      </div>

      {/* Column 3: Right Note Editor (Hidden on mobile when viewing list) */}
      <div
        className={`${
          mobileView === 'list' ? 'hidden md:flex' : 'flex'
        } flex-1 h-full min-w-0`}
      >
        <NoteEditorPane
          note={activeNote}
          backLabel={backLabel}
          onMobileBack={() => setMobileView('list')}
          onCreateNote={handleCreateNote}
          onUpdateNote={handleUpdateNote}
          onTogglePin={handleTogglePin}
          onToggleArchive={handleToggleArchive}
          onMoveToTrash={handleMoveToTrash}
          onRestoreFromTrash={handleRestoreFromTrash}
          onRequestPermanentDelete={(target) =>
            setConfirmState({ type: 'delete-single', note: target })
          }
          onExportAllPdf={handleExportAllPdf}
          onExportAllTxt={handleExportAllTxt}
          onTagClick={handleTagClick}
          onNotify={(msg) => showToast(msg)}
        />
      </div>

      {/* Settings Sheet Modal */}
      <SettingsModal
        open={settingsOpen}
        theme={theme}
        totalNotesCount={notes.filter((n) => !n.trashed).length}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onExportAllPdf={handleExportAllPdf}
        onExportAllTxt={handleExportAllTxt}
      />

      {/* Permanent Deletion Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState.type !== 'none'}
        title={
          confirmState.type === 'empty-trash'
            ? 'Empty Recently Deleted?'
            : 'Delete note permanently?'
        }
        message={
          confirmState.type === 'empty-trash'
            ? `All ${stats.trashCount} ${
                stats.trashCount === 1 ? 'note' : 'notes'
              } in Recently Deleted will be permanently removed. This cannot be undone.`
            : `"${
                confirmState.type === 'delete-single'
                  ? confirmState.note.title || 'New Note'
                  : ''
              }" will be permanently deleted. This cannot be undone.`
        }
        confirmLabel={
          confirmState.type === 'empty-trash' ? 'Empty' : 'Delete Permanently'
        }
        onConfirm={handleConfirmPermanentDelete}
        onCancel={() => setConfirmState({ type: 'none' })}
      />

      {/* Minimal macOS Toast */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
