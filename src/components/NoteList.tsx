import { FileText, Pin, Plus, Trash2 } from 'lucide-react';
import { buildExcerpt, countWords, formatRelativeTime } from '../lib/format.ts';
import type { Note } from '../types.ts';

interface NoteListProps {
  notes: Note[];
  loading: boolean;
  selectedNoteId: string | null;
  hasActiveSearchOrFilter: boolean;
  onSelectNote: (note: Note) => void;
  onTogglePin: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onCreateNote: () => void;
  onClearFilters: () => void;
}

export function NoteList({
  notes,
  loading,
  selectedNoteId,
  hasActiveSearchOrFilter,
  onSelectNote,
  onTogglePin,
  onDeleteNote,
  onCreateNote,
  onClearFilters,
}: NoteListProps) {
  if (loading) {
    return (
      <div className="divide-y divide-slate-200 dark:divide-slate-800" aria-busy="true" aria-label="Loading notes">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div key={idx} className="p-4 space-y-2.5 animate-pulse">
            <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800/60 rounded" />
            <div className="h-3 w-1/2 bg-slate-100 dark:bg-slate-800/60 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center px-6 py-16">
        <div className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400 mb-4">
          <FileText className="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {hasActiveSearchOrFilter ? 'No matching notes' : 'No notes yet'}
        </h3>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-xs">
          {hasActiveSearchOrFilter
            ? 'Try another search term or switch back to all notes.'
            : 'Create your first note to start building your personal knowledge base.'}
        </p>
        <div className="mt-5">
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
  const showGroupHeaders = pinnedNotes.length > 0 && regularNotes.length > 0;

  const renderItem = (note: Note) => {
    const isSelected = note.id === selectedNoteId;
    const words = countWords(note.content);

    return (
      <div
        key={note.id}
        className={`group relative border-b border-slate-200 dark:border-slate-800 transition-colors ${
          isSelected
            ? 'bg-blue-50/70 dark:bg-slate-800/80'
            : 'bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900/70'
        }`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectNote(note)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNote(note);
            }
          }}
          className="w-full text-left p-4 pr-20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
        >
          <div className="flex items-center gap-1.5">
            {note.isPinned && (
              <Pin
                className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500 shrink-0"
                aria-label="Pinned note"
              />
            )}
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {note.title}
            </h3>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
            {buildExcerpt(note.content, 110)}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{note.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRelativeTime(note.updatedAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{words}w</span>
          </div>

          {note.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-blue-600 dark:text-blue-400">
              {note.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="truncate max-w-[110px]">
                  #{tag}
                </span>
              ))}
              {note.tags.length > 3 && (
                <span className="text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                  +{note.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Quick hover/focus actions */}
        <div className="absolute right-2.5 top-3 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(note);
            }}
            aria-label={note.isPinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
            className={`w-8 h-8 inline-flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              note.isPinned
                ? 'text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteNote(note);
            }}
            aria-label={`Delete ${note.title}`}
            title="Delete note"
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div>
      {showGroupHeaders && (
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Pinned</span>
          <span className="font-mono tabular-nums">{pinnedNotes.length}</span>
        </div>
      )}
      {pinnedNotes.map(renderItem)}

      {showGroupHeaders && (
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>All Other Notes</span>
          <span className="font-mono tabular-nums">{regularNotes.length}</span>
        </div>
      )}
      {regularNotes.map(renderItem)}
    </div>
  );
}
