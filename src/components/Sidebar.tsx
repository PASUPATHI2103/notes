import {
  Archive,
  BookOpen,
  Briefcase,
  FileText,
  Folder,
  Lightbulb,
  LogOut,
  Moon,
  Pin,
  Plus,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { getUserInitials } from '../lib/format.ts';
import { NOTE_CATEGORIES, type FilterScope, type NoteCategory, type NoteCounts, type User } from '../types.ts';

interface SidebarProps {
  user: User;
  counts: NoteCounts;
  activeFilter: FilterScope;
  onSelectFilter: (filter: FilterScope) => void;
  onNewNote: () => void;
  onLogout: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const CATEGORY_ICONS: Record<NoteCategory, typeof Folder> = {
  General: Folder,
  Work: Briefcase,
  Personal: UserIcon,
  Ideas: Lightbulb,
  Archive: Archive,
};

export function Sidebar({
  user,
  counts,
  activeFilter,
  onSelectFilter,
  onNewNote,
  onLogout,
  isDark,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleFilterClick = (filter: FilterScope) => {
    onSelectFilter(filter);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-[264px]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            NoteNest
          </span>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Action */}
      <div className="p-4 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewNote();
            onCloseMobile();
          }}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Note</span>
        </button>
      </div>

      {/* Navigation sections */}
      <nav aria-label="Notes library" className="flex-1 overflow-y-auto px-3 pb-4 space-y-6">
        <div>
          <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Library
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleFilterClick('all')}
              className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                activeFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
                <FileText className="w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>All Notes</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {counts.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleFilterClick('pinned')}
              className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                activeFilter === 'pinned'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium border border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
                <Pin className="w-4 h-4 text-amber-600 dark:text-amber-500" aria-hidden="true" />
                <span>Pinned</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {counts.pinned}
              </span>
            </button>
          </div>
        </div>

        <div>
          <p className="px-3 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Categories
          </p>
          <div className="space-y-1">
            {NOTE_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category];
              const isActive = activeFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleFilterClick(category)}
                  className={`w-full min-h-[40px] flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isActive
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
                    <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <span>{category}</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {counts.categories[category] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Account & Theme footer */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-display text-xs font-semibold flex items-center justify-center shrink-0"
          >
            {getUserInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {user.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-950/50 dark:hover:text-red-300 dark:hover:border-red-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-full">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
