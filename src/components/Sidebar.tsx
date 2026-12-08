import type { RefObject } from 'react';
import {
  Archive,
  Clock,
  FileText,
  Folder,
  Moon,
  NotebookPen,
  Pin,
  Search,
  Settings,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  NOTE_CATEGORIES,
  type DashboardStats,
  type NoteCategory,
  type SidebarSection,
  type ThemeMode,
} from '../types/note';

interface SidebarProps {
  activeSection: SidebarSection;
  activeCategory: NoteCategory | 'All';
  searchQuery: string;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  stats: DashboardStats;
  theme: ThemeMode;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSearchChange: (value: string) => void;
  onSelectSection: (section: SidebarSection) => void;
  onSelectCategory: (category: NoteCategory | 'All') => void;
  onCreateNote: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

const SECTION_ITEMS: Array<{
  id: SidebarSection;
  label: string;
  icon: typeof FileText;
  getCount: (s: DashboardStats) => number;
}> = [
  { id: 'all', label: 'All Notes', icon: FileText, getCount: (s) => s.totalActive },
  { id: 'recent', label: 'Recent Notes', icon: Clock, getCount: (s) => s.recentCount },
  { id: 'pinned', label: 'Pinned Notes', icon: Pin, getCount: (s) => s.pinnedCount },
  { id: 'archived', label: 'Archived Notes', icon: Archive, getCount: (s) => s.archivedCount },
  { id: 'trash', label: 'Recently Deleted', icon: Trash2, getCount: (s) => s.trashCount },
];

export function Sidebar({
  activeSection,
  activeCategory,
  searchQuery,
  searchInputRef,
  stats,
  theme,
  mobileOpen,
  onCloseMobile,
  onSearchChange,
  onSelectSection,
  onSelectCategory,
  onCreateNote,
  onToggleTheme,
  onOpenSettings,
}: SidebarProps) {
  const handleSectionClick = (section: SidebarSection) => {
    onSelectSection(section);
    onSelectCategory('All');
    onCloseMobile();
  };

  const handleCategoryClick = (category: NoteCategory) => {
    if (activeCategory === category && activeSection !== 'trash' && activeSection !== 'archived') {
      onSelectCategory('All');
    } else {
      if (activeSection === 'trash' || activeSection === 'archived') {
        onSelectSection('all');
      }
      onSelectCategory(category);
    }
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#F5F5F7] dark:bg-[#2C2C2E] border-r border-[#E5E5EA] dark:border-[#3A3A3C] select-none">
      {/* App Title */}
      <div className="flex h-12 items-center justify-between px-3.5 shrink-0">
        <button
          type="button"
          onClick={() => handleSectionClick('all')}
          className="flex items-center gap-2 text-left rounded-md px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B949] cursor-pointer"
        >
          <NotebookPen className="h-[17px] w-[17px] text-[#E9B949] shrink-0" strokeWidth={1.85} />
          <span className="text-[14.5px] font-semibold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-nowrap">
            NoteFlow
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden flex h-7 w-7 items-center justify-center rounded-md text-[#86868B] dark:text-[#98989D] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Native macOS Search Input */}
      <div className="px-3 pb-2.5 shrink-0">
        <div className="relative">
          <label htmlFor="notes-search-input" className="sr-only">
            Search notes
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B] dark:text-[#98989D]"
          />
          <input
            ref={searchInputRef}
            id="notes-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            className="w-full rounded-lg bg-[#E8E8ED]/80 dark:bg-[#1C1C1E]/80 py-1.5 pl-8 pr-7 text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] dark:placeholder:text-[#98989D] focus:bg-[#FFFFFF] dark:focus:bg-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-[#E9B949]/60 transition-colors"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Compact New Note Action */}
      <div className="px-3 pb-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCreateNote();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#3A3A3C]/65 px-3 py-1.5 text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED]/70 dark:hover:bg-[#3A3A3C] transition-colors cursor-pointer whitespace-nowrap"
        >
          <SquarePen className="h-3.5 w-3.5 text-[#E9B949]" strokeWidth={1.85} />
          <span>New Note</span>
        </button>
      </div>

      {/* Scrollable Sections & Folders */}
      <nav aria-label="Folders and sections" className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-5">
        <div>
          <ul className="space-y-0.5">
            {SECTION_ITEMS.map(({ id, label, icon: Icon, getCount }) => {
              const isActive = activeSection === id && activeCategory === 'All';
              const count = getCount(stats);
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => handleSectionClick(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B949] ${
                      isActive
                        ? 'bg-[#E8E8ED] dark:bg-[#3A3A3C] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]'
                        : 'text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 hover:bg-[#E8E8ED]/55 dark:hover:bg-[#3A3A3C]/50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`h-[15px] w-[15px] shrink-0 ${
                          isActive
                            ? 'text-[#E9B949]'
                            : 'text-[#86868B] dark:text-[#98989D]'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="truncate whitespace-nowrap">{label}</span>
                    </span>
                    <span
                      data-testid={
                        id === 'all'
                          ? 'stat-total-notes'
                          : id === 'pinned'
                          ? 'stat-pinned-notes'
                          : undefined
                      }
                      className="text-[12px] font-mono-tabular text-[#86868B] dark:text-[#98989D]"
                    >
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Categories / Folders */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-1">
            <span className="text-[11px] font-medium text-[#86868B] dark:text-[#98989D]">
              Folders
            </span>
            {activeCategory !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectCategory('All')}
                className="text-[11px] text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <ul className="space-y-0.5">
            {NOTE_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              const count = stats.categoryCounts[category];
              return (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(category)}
                    aria-pressed={isSelected}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B949] ${
                      isSelected
                        ? 'bg-[#E8E8ED] dark:bg-[#3A3A3C] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]'
                        : 'text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 hover:bg-[#E8E8ED]/55 dark:hover:bg-[#3A3A3C]/50'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Folder
                        className={`h-[15px] w-[15px] shrink-0 ${
                          isSelected
                            ? 'text-[#E9B949]'
                            : 'text-[#E9B949]/85 dark:text-[#E9B949]/80'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="truncate whitespace-nowrap">{category}</span>
                    </span>
                    <span className="text-[12px] font-mono-tabular text-[#86868B] dark:text-[#98989D]">
                      {count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Bottom Settings & Appearance Footer */}
      <div className="border-t border-[#E5E5EA] dark:border-[#3A3A3C] px-2.5 py-2 shrink-0 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          aria-label="Open settings"
          className="flex-1 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] transition-colors cursor-pointer"
        >
          <Settings className="h-[15px] w-[15px] text-[#86868B] dark:text-[#98989D] shrink-0" strokeWidth={1.75} />
          <span className="truncate">Settings</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#86868B] dark:text-[#98989D] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:block w-[236px] shrink-0 h-full">
        {navContent}
      </aside>

      {/* Tablet & Mobile slide-over sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Folders sidebar"
        >
          <div
            className="fixed inset-0 bg-black/35"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[264px] max-w-[82vw] h-full shadow-xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
