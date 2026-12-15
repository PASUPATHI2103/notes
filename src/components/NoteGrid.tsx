import { FileText, Pin, Plus, Trash2 } from 'lucide-react';
import { buildExcerpt, countWords, formatRelativeTime } from '../lib/format.ts';
import type { Note } from '../types.ts';

interface NoteGridProps {
  notes: Note[];
  loading: boolean;
  hasActiveSearchOrFilter: boolean;
  onSelectNote: (note: Note) => void;
  onTogglePin: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onCreateNote: () => void;
  onClearFilters: () => void;
}

export function NoteGrid({
  notes,
  loading,
  hasActiveSearchOrFilter,
  onSelectNote,
  onTogglePin,
  onDeleteNote,
  onCreateNote,
  onClearFilters,
}: NoteGridProps) {
  if (loading) {
    return (
      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" aria-busy="true">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className="h-44 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse space-y-3"
          >
            <div className="h-5 w-2/3 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3.5 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
            <div className="h-3.5 w-4/5 bg-slate-100 dark:bg-slate-800/60 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center px-6 py-24">
        <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-400 mb-4">
          <FileText className="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          {hasActiveSearchOrFilter ? 'No notes match your search' : 'Your workspace is empty'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          {hasActiveSearchOrFilter
            ? 'Adjust your search query or clear category filters to see all saved notes.'
            : 'Capture meeting summaries, research fragments, or personal checklists in one organized place.'}
        </p>
        <div className="mt-6">
          {hasActiveSearchOrFilter ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreateNote}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Create First Note</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const pinnedNotes = notes.filter((n) => n.isPinned);
  const regularNotes = notes.filter((n) => !n.isPinned);

  const renderCard = (note: Note) => {
    const words = countWords(note.content);
    return (
      <article
        key={note.id}
        className="group flex flex-col justify-between p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectNote(note)}
              className="text-left flex-1 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            >
              <div className="flex items-center gap-1.5">
                {note.isPinned && (
                  <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500 shrink-0" />
                )}
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {note.title}
                </h3>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onTogglePin(note)}
                aria-label={note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  note.isPinned
                    ? 'text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-950/50'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteNote(note)}
                aria-label={`Delete ${note.title}`}
                className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectNote(note)}
            className="mt-2.5 w-full text-left focus:outline-none"
          >
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-3">
              {buildExcerpt(note.content, 165)}
            </p>
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          {note.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-blue-600 dark:text-blue-400">
              {note.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="truncate max-w-[110px]">
                  #{tag}
                </span>
              ))}
              {note.tags.length > 3 && (
                <span className="text-slate-400 font-mono tabular-nums">
                  +{note.tags.length - 3}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{note.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRelativeTime(note.updatedAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{words}w</span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {pinnedNotes.length > 0 && (
        <section aria-label="Pinned notes">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
              Pinned
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {pinnedNotes.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {pinnedNotes.map(renderCard)}
          </div>
        </section>
      )}

      {regularNotes.length > 0 && (
        <section aria-label="All notes">
          {pinnedNotes.length > 0 && (
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-semibold text-slate-700 dark:text-slate-300">
                All Notes
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {regularNotes.length}
              </span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {regularNotes.map(renderCard)}
          </div>
        </section>
      )}
    </div>
  );
}
