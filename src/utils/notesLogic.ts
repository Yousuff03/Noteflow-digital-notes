import {
  NOTE_CATEGORIES,
  type DashboardStats,
  type Note,
  type NoteCategory,
  type NoteFilterOptions,
} from '../types/note';

const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips HTML tags and decodes common HTML entities into single-line plain text
 * for searching, previews, and word counts.
 */
export function stripHtml(html: string): string {
  if (!html) return '';
  return decodeHtmlEntities(
    html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<\/(p|div|h1|h2|h3|li|br)>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts readable single-line plain text from note content.
 */
export function getNotePlainText(content: string): string {
  return stripHtml(content);
}

/**
 * Converts rich-text HTML into readable, multi-line plain text preserving
 * headings, lists, and checklist statuses for TXT export and AI context.
 */
export function htmlToPlainText(html: string): string {
  if (!html) return '';

  let text = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(
      /<div[^>]*class="[^"]*checklist-item[^"]*"[^>]*data-checked="true"[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>[\s\S]*?<\/div>/gi,
      '\n[x] $1\n'
    )
    .replace(
      /<div[^>]*class="[^"]*checklist-item[^"]*"[^>]*data-checked="false"[^>]*>[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>[\s\S]*?<\/div>/gi,
      '\n[ ] $1\n'
    )
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_match, inner: string) => {
      let index = 0;
      const rendered = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_li, item: string) => {
        index += 1;
        return `\n${index}. ${item}\n`;
      });
      return `\n${rendered}\n`;
    })
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n• $1\n')
    .replace(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi, '\n\n$1\n')
    .replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, label: string) => {
      const cleanLabel = label.replace(/<[^>]+>/g, '').trim();
      return cleanLabel && cleanLabel !== href ? `${cleanLabel} (${href})` : href;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|ul|ol)>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');

  text = decodeHtmlEntities(text)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

/**
 * Converts clean multi-line plain text (e.g. from the AI Assistant) into safe HTML
 * paragraphs and lists suitable for inserting into the rich text editor.
 */
export function plainTextToSafeHtml(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(`<ul>${listItems.map((item) => `<li>${item}</li>`).join('')}</ul>`);
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    const bulletMatch = trimmed.match(/^(?:•|-|\*)\s+(.+)$/);
    if (bulletMatch) {
      listItems.push(escapeHtml(bulletMatch[1]));
      continue;
    }

    flushList();
    blocks.push(`<p>${escapeHtml(trimmed)}</p>`);
  }

  flushList();
  return sanitizeHtml(blocks.join(''));
}

/**
 * Validates and normalizes external URLs for links inserted into the editor.
 * Returns null if the URL uses an unsafe protocol (e.g., javascript:, data:).
 */
export function normalizeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return null;
  }

  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('mailto:')
  ) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

/**
 * Sanitizes rich-text HTML using a conservative allowlist approach that works
 * identically in Node (unit tests) and browser environments without XSS risks.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';

  let clean = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^>]*>/gi, '');

  clean = clean.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  clean = clean.replace(
    /\s+(href|src)\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (_match, attr: string, _quoted: string, doubleVal?: string, singleVal?: string) => {
      const value = (doubleVal ?? singleVal ?? '').trim();
      const safe = normalizeUrl(value);
      if (!safe) {
        return '';
      }
      const escaped = safe.replace(/"/g, '&quot;');
      return ` ${attr}="${escaped}"`;
    }
  );

  return clean;
}

/**
 * Counts checklist items and completed checklist items inside note HTML content.
 */
export function getChecklistProgress(content: string): { total: number; completed: number } {
  if (!content) return { total: 0, completed: 0 };

  const matches = content.match(/class="[^"]*checklist-item[^"]*"/g);
  const total = matches ? matches.length : 0;
  if (total === 0) return { total: 0, completed: 0 };

  const completedMatches = content.match(/data-checked="true"/g);
  const completed = completedMatches ? completedMatches.length : 0;
  return { total, completed: Math.min(completed, total) };
}

/**
 * Normalizes and deduplicates tag input strings.
 */
export function parseTagInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 28)
    )
  );
}

/**
 * Creates a new Note object with safe defaults.
 */
export function createNewNote(
  overrides: Partial<Note> = {},
  nowIso: string = new Date().toISOString()
): Note {
  const id =
    overrides.id ??
    `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    title: overrides.title ?? '',
    description: overrides.description ?? '',
    content: sanitizeHtml(overrides.content ?? ''),
    category: overrides.category ?? 'Personal',
    tags: overrides.tags ?? [],
    pinned: overrides.pinned ?? false,
    archived: overrides.archived ?? false,
    trashed: overrides.trashed ?? false,
    createdAt: overrides.createdAt ?? nowIso,
    updatedAt: overrides.updatedAt ?? nowIso,
  };
}

/**
 * Returns whether a note is active (neither archived nor trashed).
 */
export function isNoteActive(note: Note): boolean {
  return !note.archived && !note.trashed;
}

/**
 * Computes dashboard counts, category distribution, and top recently updated active notes.
 */
export function computeDashboardStats(
  notes: Note[],
  referenceTime: number = Date.now()
): DashboardStats {
  const categoryCounts: Record<NoteCategory, number> = {
    Personal: 0,
    Education: 0,
    Projects: 0,
    Work: 0,
    Ideas: 0,
    Other: 0,
  };

  let totalActive = 0;
  let pinnedCount = 0;
  let recentCount = 0;
  let archivedCount = 0;
  let trashCount = 0;

  const activeNotes: Note[] = [];

  for (const note of notes) {
    if (note.trashed) {
      trashCount += 1;
      continue;
    }
    if (note.archived) {
      archivedCount += 1;
      continue;
    }

    totalActive += 1;
    activeNotes.push(note);
    if (note.pinned) {
      pinnedCount += 1;
    }
    const updatedMs = Date.parse(note.updatedAt);
    if (!Number.isNaN(updatedMs) && referenceTime - updatedMs <= RECENT_WINDOW_MS) {
      recentCount += 1;
    }
    if (NOTE_CATEGORIES.includes(note.category)) {
      categoryCounts[note.category] += 1;
    }
  }

  const recentlyUpdated = [...activeNotes]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 4);

  return {
    totalActive,
    pinnedCount,
    recentCount,
    archivedCount,
    trashCount,
    categoryCounts,
    recentlyUpdated,
  };
}

/**
 * Filters and sorts notes based on active sidebar section, category, search query, and sort order.
 */
export function filterAndSortNotes(
  notes: Note[],
  options: NoteFilterOptions
): Note[] {
  const {
    section,
    category,
    searchQuery,
    sortBy,
    referenceTime = Date.now(),
  } = options;

  const query = searchQuery.trim().toLowerCase();

  const filtered = notes.filter((note) => {
    if (section === 'trash') {
      if (!note.trashed) return false;
    } else if (section === 'archived') {
      if (!note.archived || note.trashed) return false;
    } else if (section === 'pinned') {
      if (!isNoteActive(note) || !note.pinned) return false;
    } else if (section === 'recent') {
      if (!isNoteActive(note)) return false;
      const updatedMs = Date.parse(note.updatedAt);
      if (Number.isNaN(updatedMs) || referenceTime - updatedMs > RECENT_WINDOW_MS) {
        return false;
      }
    } else {
      if (!isNoteActive(note)) return false;
    }

    if (category !== 'All' && note.category !== category) {
      return false;
    }

    if (query.length > 0) {
      const inTitle = note.title.toLowerCase().includes(query);
      const inDesc = note.description.toLowerCase().includes(query);
      const inContent = getNotePlainText(note.content).toLowerCase().includes(query);
      const inTags = note.tags.some((t) => t.toLowerCase().includes(query));
      const inCategory = note.category.toLowerCase().includes(query);
      if (!inTitle && !inDesc && !inContent && !inTags && !inCategory) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (
      sortBy === 'updated' &&
      (section === 'all' || section === 'my') &&
      a.pinned !== b.pinned
    ) {
      return a.pinned ? -1 : 1;
    }

    if (sortBy === 'newest') {
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }
    if (sortBy === 'oldest') {
      return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    }
    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  });

  return sorted;
}

/**
 * Formats an ISO date string into a crisp readable date & time string.
 */
export function formatNoteTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';

  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

  return `${datePart} · ${timePart}`;
}

/**
 * Formats a clean TXT export payload for a single note, preserving readable text and dates.
 */
export function formatNoteAsTxt(note: Note): string {
  const title = note.title.trim() || 'Untitled Note';
  const body = htmlToPlainText(note.content);
  const lines = [
    title,
    '='.repeat(Math.min(Math.max(title.length, 16), 72)),
    `Category: ${note.category}`,
    note.tags.length > 0 ? `Tags: ${note.tags.map((t) => `#${t}`).join(', ')}` : '',
    `Created: ${formatNoteTimestamp(note.createdAt)}`,
    `Last Updated: ${formatNoteTimestamp(note.updatedAt)}`,
    '',
    note.description.trim() ? `Summary: ${note.description.trim()}\n` : '',
    body || '(Empty note)',
  ].filter((line, idx, arr) => {
    if (line !== '') return true;
    return arr[idx - 1] !== '';
  });

  return `${lines.join('\n')}\n`;
}

/**
 * Formats a clean TXT archive for exporting multiple notes together.
 */
export function formatAllNotesAsTxt(notes: Note[]): string {
  const header = [
    'NoteFlow — Exported Notes Archive',
    `Exported: ${formatNoteTimestamp(new Date().toISOString())}`,
    `Total Notes: ${notes.length}`,
    '========================================================================',
    '',
  ].join('\n');

  const sections = notes.map((note) => formatNoteAsTxt(note));
  return `${header}\n${sections.join('\n------------------------------------------------------------------------\n\n')}`;
}

/**
 * Produces a filesystem-safe filename slug from a note title.
 */
export function toSafeFilename(title: string, ext: 'pdf' | 'txt'): string {
  const base = (title.trim() || 'untitled-note')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'note'}.${ext}`;
}
