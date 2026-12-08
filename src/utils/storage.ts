import { NOTE_CATEGORIES, type Note, type NoteCategory, type ThemeMode } from '../types/note';
import { SEED_NOTES } from '../data/seedNotes';
import { sanitizeHtml } from './notesLogic';

const NOTES_STORAGE_KEY = 'noteflow_notes_v1';
const THEME_STORAGE_KEY = 'noteflow_theme_v1';

function normalizeStoredNote(raw: unknown): Note | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;

  const category: NoteCategory = NOTE_CATEGORIES.includes(item.category as NoteCategory)
    ? (item.category as NoteCategory)
    : 'Personal';

  const nowIso = new Date().toISOString();

  return {
    id: item.id,
    title: typeof item.title === 'string' ? item.title : '',
    description: typeof item.description === 'string' ? item.description : '',
    content: typeof item.content === 'string' ? sanitizeHtml(item.content) : '',
    category,
    tags: Array.isArray(item.tags)
      ? item.tags.filter((t): t is string => typeof t === 'string')
      : [],
    pinned: Boolean(item.pinned),
    archived: Boolean(item.archived),
    trashed: Boolean(item.trashed),
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : nowIso,
    updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : nowIso,
  };
}

export function loadNotesFromStorage(): Note[] {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (raw === null) {
      saveNotesToStorage(SEED_NOTES);
      return SEED_NOTES;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SEED_NOTES;
    }
    return parsed
      .map(normalizeStoredNote)
      .filter((note): note is Note => note !== null);
  } catch {
    return SEED_NOTES;
  }
}

export function saveNotesToStorage(notes: Note[]): void {
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

export function loadThemeFromStorage(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeToStorage(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}
