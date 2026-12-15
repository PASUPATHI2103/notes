export const NOTE_CATEGORIES = ['General', 'Work', 'Personal', 'Ideas', 'Archive'] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NoteCounts {
  total: number;
  pinned: number;
  categories: Record<NoteCategory, number>;
}

export type FilterScope = 'all' | 'pinned' | NoteCategory;
export type SortOption = 'updated' | 'created' | 'title';
export type ViewMode = 'split' | 'grid';
