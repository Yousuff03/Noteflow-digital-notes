export type NoteCategory =
  | 'Personal'
  | 'Education'
  | 'Projects'
  | 'Work'
  | 'Ideas'
  | 'Other';

export const NOTE_CATEGORIES: readonly NoteCategory[] = [
  'Personal',
  'Education',
  'Projects',
  'Work',
  'Ideas',
  'Other',
] as const;

export type SidebarSection =
  | 'all'
  | 'my'
  | 'pinned'
  | 'recent'
  | 'archived'
  | 'trash';

export type SortOption = 'updated' | 'newest' | 'oldest';

export type ThemeMode = 'light' | 'dark';

export type AiAssistAction =
  | 'summarize'
  | 'key_points'
  | 'revision'
  | 'bullets'
  | 'suggest_title'
  | 'explain_simple'
  | 'qa';

export interface Note {
  id: string;
  title: string;
  description: string;
  content: string; // Sanitized rich text HTML
  category: NoteCategory;
  tags: string[];
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface NoteFilterOptions {
  section: SidebarSection;
  category: NoteCategory | 'All';
  searchQuery: string;
  sortBy: SortOption;
  referenceTime?: number;
}

export interface DashboardStats {
  totalActive: number;
  pinnedCount: number;
  recentCount: number;
  archivedCount: number;
  trashCount: number;
  categoryCounts: Record<NoteCategory, number>;
  recentlyUpdated: Note[];
}
