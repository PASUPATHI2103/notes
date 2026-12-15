import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Columns2, Menu, Plus, Search, X } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen.tsx';
import { NoteEditor } from './components/NoteEditor.tsx';
import { NoteGrid } from './components/NoteGrid.tsx';
import { NoteList } from './components/NoteList.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { ApiError, notesApi } from './lib/api.ts';
import type {
  FilterScope,
  Note,
  NoteCategory,
  NoteCounts,
  SortOption,
  User,
  ViewMode,
} from './types.ts';

const EMPTY_COUNTS: NoteCounts = {
  total: 0,
  pinned: 0,
  categories: {
    General: 0,
    Work: 0,
    Personal: 0,
    Ideas: 0,
    Archive: 0,
  },
};

export default function App() {
  // Keep JWT exclusively in React memory (never persisted in browser storage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [notes, setNotes] = useState<Note[]>([]);
  const [counts, setCounts] = useState<NoteCounts>(EMPTY_COUNTS);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  const [activeFilter, setActiveFilter] = useState<FilterScope>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOption>('updated');
  const [viewMode, setViewMode] = useState<ViewMode>('split');

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);

  const [pendingDeleteNote, setPendingDeleteNote] = useState<Note | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // '/' keyboard shortcut focuses search bar when not typing in an input/textarea
  useEffect(() => {
    if (!token) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (!isTyping && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [token]);

  const handleLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    setNotes([]);
    setCounts(EMPTY_COUNTS);
    setSelectedNoteId(null);
    setIsCreating(false);
    setSearchInput('');
    setDebouncedQuery('');
    setActiveFilter('all');
    setBannerError(null);
    setPendingDeleteNote(null);
  }, []);

  const fetchNotes = useCallback(async () => {
    if (!token) {
      return;
    }
    setLoadingNotes(true);
    setBannerError(null);
    try {
      const params: {
        q?: string;
        pinned?: boolean;
        category?: NoteCategory;
        sort?: SortOption;
      } = {
        sort: sortOrder,
      };
      if (debouncedQuery.trim()) {
        params.q = debouncedQuery.trim();
      }
      if (activeFilter === 'pinned') {
        params.pinned = true;
      } else if (activeFilter !== 'all') {
        params.category = activeFilter;
      }

      const data = await notesApi.list(token, params);
      setNotes(data.notes);
      setCounts(data.counts);

      setSelectedNoteId((currentId) => {
        if (isCreating) {
          return null;
        }
        if (currentId && data.notes.some((n) => n.id === currentId)) {
          return currentId;
        }
        return data.notes[0]?.id ?? null;
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
        return;
      }
      setBannerError(err instanceof Error ? err.message : 'Unable to load your notes.');
    } finally {
      setLoadingNotes(false);
    }
  }, [token, activeFilter, debouncedQuery, sortOrder, isCreating, handleLogout]);

  useEffect(() => {
    if (token) {
      void fetchNotes();
    }
  }, [token, fetchNotes]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId],
  );

  const handleAuthenticated = (nextToken: string, nextUser: User) => {
    setToken(nextToken);
    setUser(nextUser);
  };

  const handleStartCreate = () => {
    setIsCreating(true);
    setSelectedNoteId(null);
    setViewMode('split');
    setMobileEditorOpen(true);
  };

  const handleSelectNote = (note: Note) => {
    setIsCreating(false);
    setSelectedNoteId(note.id);
    setViewMode('split');
    setMobileEditorOpen(true);
  };

  const handleSaveNote = async (payload: {
    id?: string;
    title: string;
    content: string;
    category: NoteCategory;
    tags: string[];
    isPinned: boolean;
  }) => {
    if (!token) {
      return;
    }
    setSavingNote(true);
    setBannerError(null);
    try {
      if (payload.id) {
        const res = await notesApi.update(token, payload.id, {
          title: payload.title,
          content: payload.content,
          category: payload.category,
          tags: payload.tags,
          isPinned: payload.isPinned,
        });
        setIsCreating(false);
        setSelectedNoteId(res.note.id);
        showToast('Note updated');
      } else {
        const defaultCategory =
          activeFilter !== 'all' && activeFilter !== 'pinned' && payload.category === 'General'
            ? activeFilter
            : payload.category;

        const res = await notesApi.create(token, {
          title: payload.title,
          content: payload.content,
          category: defaultCategory,
          tags: payload.tags,
          isPinned: activeFilter === 'pinned' ? true : payload.isPinned,
        });
        setIsCreating(false);
        setSelectedNoteId(res.note.id);
        showToast('Note created');
      }
      await fetchNotes();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
        return;
      }
      setBannerError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleTogglePin = async (note: Note) => {
    if (!token) {
      return;
    }
    setBannerError(null);
    try {
      const res = await notesApi.togglePin(token, note.id);
      showToast(res.note.isPinned ? 'Pinned to top' : 'Unpinned');
      await fetchNotes();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
        return;
      }
      setBannerError(err instanceof Error ? err.message : 'Unable to update pin state.');
    }
  };

  const handleDeleteNote = async (note: Note) => {
    if (!token) {
      return;
    }
    setBannerError(null);
    try {
      await notesApi.remove(token, note.id);
      setPendingDeleteNote(null);
      if (selectedNoteId === note.id) {
        setSelectedNoteId(null);
        setMobileEditorOpen(false);
      }
      showToast('Note deleted');
      await fetchNotes();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
        return;
      }
      setBannerError(err instanceof Error ? err.message : 'Unable to delete note.');
    }
  };

  const handleClearFilters = () => {
    setActiveFilter('all');
    setSearchInput('');
    setDebouncedQuery('');
  };

  if (!token || !user) {
    return (
      <AuthScreen
        onAuthenticated={handleAuthenticated}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  const filterLabel =
    activeFilter === 'all'
      ? 'All Notes'
      : activeFilter === 'pinned'
        ? 'Pinned Notes'
        : activeFilter;

  const hasActiveSearchOrFilter =
    debouncedQuery.trim().length > 0 || activeFilter !== 'all';

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        user={user}
        counts={counts}
        activeFilter={activeFilter}
        onSelectFilter={(filter) => {
          setActiveFilter(filter);
          setIsCreating(false);
          setMobileEditorOpen(false);
        }}
        onNewNote={handleStartCreate}
        onLogout={handleLogout}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
      />

      {/* Main workspace column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Workspace Bar */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 whitespace-nowrap">
                Workspace
              </span>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {filterLabel}
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                ({notes.length})
              </span>
            </div>
          </div>

          {/* Search input */}
          <div className="flex-1 max-w-md relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search notes or #tags…"
              aria-label="Search notes"
              className="w-full min-h-[40px] pl-9 pr-9 py-1.5 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Right workspace controls */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="sort-select" className="sr-only">
              Sort notes
            </label>
            <select
              id="sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOption)}
              className="hidden md:block min-h-[40px] px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="updated">Last Updated</option>
              <option value="created">Newest Created</option>
              <option value="title">Title A–Z</option>
            </select>

            <div
              role="group"
              aria-label="Workspace layout"
              className="hidden md:flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setViewMode('split')}
                aria-label="Split editor view"
                aria-pressed={viewMode === 'split'}
                className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  viewMode === 'split'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Columns2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid overview"
                aria-pressed={viewMode === 'grid'}
                className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleStartCreate}
              className="lg:hidden min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 dark:bg-blue-600 text-white text-xs font-medium rounded-lg whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>
        </header>

        {/* Inline error banner */}
        {bannerError && (
          <div
            role="alert"
            className="px-6 py-2.5 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900 flex items-center justify-between gap-4 text-sm text-red-700 dark:text-red-300 shrink-0"
          >
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error"
              className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Inline delete confirmation dialog (when triggered from list/grid) */}
        {pendingDeleteNote && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
          >
            <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-lg">
              <h2
                id="delete-dialog-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Delete note?
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                &ldquo;{pendingDeleteNote.title}&rdquo; will be permanently removed from your account.
              </p>
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteNote(null)}
                  className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteNote(pendingDeleteNote)}
                  className="min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap shrink-0"
                >
                  Delete Note
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Workspace content area */}
        <main className="flex-1 min-h-0 overflow-hidden">
          {viewMode === 'grid' ? (
            <div className="h-full overflow-y-auto bg-slate-50 dark:bg-slate-950">
              <NoteGrid
                notes={notes}
                loading={loadingNotes}
                hasActiveSearchOrFilter={hasActiveSearchOrFilter}
                onSelectNote={handleSelectNote}
                onTogglePin={(n) => void handleTogglePin(n)}
                onDeleteNote={(n) => setPendingDeleteNote(n)}
                onCreateNote={handleStartCreate}
                onClearFilters={handleClearFilters}
              />
            </div>
          ) : (
            <div className="h-full flex">
              {/* Notes list pane */}
              <section
                aria-label="Notes list"
                className={`w-full md:w-[340px] xl:w-[380px] shrink-0 h-full overflow-y-auto border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 ${
                  mobileEditorOpen ? 'hidden md:block' : 'block'
                }`}
              >
                <NoteList
                  notes={notes}
                  loading={loadingNotes}
                  selectedNoteId={selectedNoteId}
                  hasActiveSearchOrFilter={hasActiveSearchOrFilter}
                  onSelectNote={handleSelectNote}
                  onTogglePin={(n) => void handleTogglePin(n)}
                  onDeleteNote={(n) => setPendingDeleteNote(n)}
                  onCreateNote={handleStartCreate}
                  onClearFilters={handleClearFilters}
                />
              </section>

              {/* Editor / reader pane */}
              <section
                aria-label="Note editor"
                className={`flex-1 min-w-0 h-full overflow-hidden ${
                  mobileEditorOpen ? 'block' : 'hidden md:block'
                }`}
              >
                <NoteEditor
                  note={selectedNote}
                  isCreating={isCreating}
                  saving={savingNote}
                  onSave={handleSaveNote}
                  onDelete={handleDeleteNote}
                  onTogglePin={handleTogglePin}
                  onCancelCreate={() => {
                    setIsCreating(false);
                    setMobileEditorOpen(false);
                    if (notes[0]) {
                      setSelectedNoteId(notes[0].id);
                    }
                  }}
                  onStartCreate={handleStartCreate}
                  onBackMobile={() => setMobileEditorOpen(false)}
                  onSelectTagFilter={(tag) => setSearchInput(tag)}
                />
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Subtle feedback toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-md"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
