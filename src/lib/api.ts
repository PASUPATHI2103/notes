import type { Note, NoteCategory, NoteCounts, SortOption, User } from '../types.ts';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface NotesListResponse {
  notes: Note[];
  counts: NoteCounts;
}

export interface NoteMutationResponse {
  note: Note;
}

export const authApi = {
  signup(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me(token: string) {
    return request<{ user: User; stats: { totalNotes: number; pinnedNotes: number } }>(
      '/api/auth/me',
      { method: 'GET' },
      token,
    );
  },
};

export const notesApi = {
  list(
    token: string,
    params: {
      q?: string;
      pinned?: boolean;
      category?: NoteCategory;
      sort?: SortOption;
    } = {},
  ) {
    const searchParams = new URLSearchParams();
    if (params.q && params.q.trim().length > 0) {
      searchParams.set('q', params.q.trim());
    }
    if (params.pinned !== undefined) {
      searchParams.set('pinned', String(params.pinned));
    }
    if (params.category) {
      searchParams.set('category', params.category);
    }
    if (params.sort) {
      searchParams.set('sort', params.sort);
    }
    const qs = searchParams.toString();
    return request<NotesListResponse>(
      `/api/notes${qs ? `?${qs}` : ''}`,
      { method: 'GET' },
      token,
    );
  },

  getById(token: string, id: string) {
    return request<NoteMutationResponse>(`/api/notes/${encodeURIComponent(id)}`, { method: 'GET' }, token);
  },

  create(
    token: string,
    payload: {
      title: string;
      content: string;
      category: NoteCategory;
      tags: string[];
      isPinned: boolean;
    },
  ) {
    return request<NoteMutationResponse>(
      '/api/notes',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  update(
    token: string,
    id: string,
    payload: Partial<{
      title: string;
      content: string;
      category: NoteCategory;
      tags: string[];
      isPinned: boolean;
    }>,
  ) {
    return request<NoteMutationResponse>(
      `/api/notes/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  togglePin(token: string, id: string, isPinned?: boolean) {
    return request<NoteMutationResponse>(
      `/api/notes/${encodeURIComponent(id)}/pin`,
      {
        method: 'PATCH',
        body: JSON.stringify(isPinned === undefined ? {} : { isPinned }),
      },
      token,
    );
  },

  remove(token: string, id: string) {
    return request<{ deletedId: string }>(
      `/api/notes/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token,
    );
  },
};
