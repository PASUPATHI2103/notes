import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  Eye,
  FileText,
  Pin,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { countWords, formatExactTimestamp } from '../lib/format.ts';
import { NOTE_CATEGORIES, type Note, type NoteCategory } from '../types.ts';

interface NoteEditorProps {
  note: Note | null;
  isCreating: boolean;
  saving: boolean;
  onSave: (payload: {
    id?: string;
    title: string;
    content: string;
    category: NoteCategory;
    tags: string[];
    isPinned: boolean;
  }) => Promise<void>;
  onDelete: (note: Note) => Promise<void>;
  onTogglePin: (note: Note) => Promise<void>;
  onCancelCreate: () => void;
  onStartCreate: () => void;
  onBackMobile?: () => void;
  onSelectTagFilter?: (tag: string) => void;
}

export function NoteEditor({
  note,
  isCreating,
  saving,
  onSave,
  onDelete,
  onTogglePin,
  onCancelCreate,
  onStartCreate,
  onBackMobile,
  onSelectTagFilter,
}: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('General');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValidationError(null);
    setConfirmingDelete(false);
    setTagInput('');

    if (isCreating) {
      setTitle('');
      setContent('');
      setCategory('General');
      setTags([]);
      setIsPinned(false);
      setIsPreviewMode(false);
      setTimeout(() => titleInputRef.current?.focus(), 20);
      return;
    }

    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setCategory(note.category);
      setTags(note.tags);
      setIsPinned(note.isPinned);
      setIsPreviewMode(false);
    }
  }, [note?.id, isCreating]);

  // Keep pin status in sync if toggled from list while note is open
  useEffect(() => {
    if (note && !isCreating) {
      setIsPinned(note.isPinned);
    }
  }, [note?.isPinned, isCreating]);

  const hasUnsavedChanges = isCreating
    ? title.trim().length > 0 || content.trim().length > 0 || tags.length > 0
    : Boolean(
        note &&
          (title !== note.title ||
            content !== note.content ||
            category !== note.category ||
            isPinned !== note.isPinned ||
            JSON.stringify(tags) !== JSON.stringify(note.tags)),
      );

  const commitSave = async () => {
    setValidationError(null);
    if (!title.trim()) {
      setValidationError('Please add a title before saving.');
      titleInputRef.current?.focus();
      return;
    }

    await onSave({
      id: isCreating ? undefined : note?.id,
      title: title.trim(),
      content,
      category,
      tags,
      isPinned,
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        if (isCreating || note) {
          e.preventDefault();
          void commitSave();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const addTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^#/, '').slice(0, 32);
    if (!cleaned) {
      return;
    }
    if (tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTagInput('');
      return;
    }
    if (tags.length >= 15) {
      setTagInput('');
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && tagInput === '' && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  if (!isCreating && !note) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center px-8 py-16 bg-white dark:bg-slate-950">
        <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400 mb-4">
          <FileText className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Select a note to read or edit
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Choose any note from your list, or start a blank page to capture a new idea.
        </p>
        <button
          type="button"
          onClick={onStartCreate}
          className="mt-6 min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Note</span>
        </button>
      </div>
    );
  }

  const wordCount = countWords(content);
  const charCount = content.length;

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-950">
      {/* Editor toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to notes list"
              className="md:hidden inline-flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Notes</span>
            </button>
          )}

          <label htmlFor="note-category" className="sr-only">
            Category
          </label>
          <select
            id="note-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as NoteCategory)}
            className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {NOTE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {!isCreating && (
            <button
              type="button"
              onClick={() => setIsPreviewMode((prev) => !prev)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {isPreviewMode ? (
                <>
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Read View</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {hasUnsavedChanges && (
            <span className="text-xs text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
              Unsaved changes
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              if (!isCreating && note) {
                void onTogglePin(note);
              } else {
                setIsPinned((prev) => !prev);
              }
            }}
            aria-pressed={isPinned}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              isPinned
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            <Pin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isPinned ? 'Pinned' : 'Pin'}</span>
          </button>

          {!isCreating && note && !confirmingDelete && (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:hover:text-red-400 dark:hover:border-red-900 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}

          {!isCreating && note && confirmingDelete && (
            <div className="flex items-center gap-1.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-2 py-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmingDelete(false);
                  void onDelete(note);
                }}
                className="min-h-[30px] px-2.5 py-1 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded-md whitespace-nowrap shrink-0"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="min-h-[30px] px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          )}

          {isCreating && (
            <button
              type="button"
              onClick={onCancelCreate}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Cancel
            </button>
          )}

          <button
            type="button"
            disabled={saving || (!isCreating && !hasUnsavedChanges)}
            onClick={() => void commitSave()}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {saving ? (
              <span>Saving…</span>
            ) : !isCreating && !hasUnsavedChanges ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isCreating ? 'Create Note' : 'Save Changes'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main writing / reading surface */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-7">
        <div className="max-w-3xl mx-auto">
          {validationError && (
            <div
              role="alert"
              className="mb-4 px-4 py-2.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300"
            >
              {validationError}
            </div>
          )}

          {isPreviewMode && !isCreating ? (
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                {title || 'Untitled Note'}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>{category}</span>
                {note && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Updated {formatExactTimestamp(note.updatedAt)}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{wordCount} words</span>
              </div>

              {tags.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-600 dark:text-blue-400">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTagFilter?.(tag)}
                      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 whitespace-pre-wrap text-[15px] leading-7 text-slate-800 dark:text-slate-200 max-w-[70ch]">
                {content.trim() ? content : 'This note has no body text yet.'}
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="note-title-input" className="sr-only">
                Note title
              </label>
              <input
                ref={titleInputRef}
                id="note-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                placeholder="Note title…"
                className="w-full font-display text-2xl sm:text-3xl font-bold tracking-tight bg-transparent text-slate-900 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none"
              />

              {/* Inline metadata & tags editor */}
              <div className="mt-4 pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                {note && !isCreating && (
                  <>
                    <span className="font-mono tabular-nums">
                      Created {formatExactTimestamp(note.createdAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Updated {formatExactTimestamp(note.updatedAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}

                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                        aria-label={`Remove tag ${tag}`}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={() => {
                      if (tagInput.trim()) {
                        addTag(tagInput);
                      }
                    }}
                    placeholder={tags.length === 0 ? 'Add tags (press Enter)…' : 'Add tag…'}
                    aria-label="Add tag"
                    className="min-w-[130px] flex-1 bg-transparent text-xs text-slate-700 dark:text-slate-300 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <label htmlFor="note-content-input" className="sr-only">
                Note content
              </label>
              <textarea
                id="note-content-input"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your thoughts, meeting notes, or reference checklists…"
                className="mt-6 w-full min-h-[420px] resize-none bg-transparent text-[15px] leading-7 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Subtle note stats footer */}
      <div className="px-5 sm:px-8 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span>{wordCount} words</span>
          <span aria-hidden="true">·</span>
          <span>{charCount} characters</span>
        </div>
        <span className="hidden sm:inline text-slate-400 dark:text-slate-500">
          Ctrl/Cmd + S to save
        </span>
      </div>
    </div>
  );
}
