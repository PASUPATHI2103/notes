import { Router, type Response } from 'express';
import mongoose from 'mongoose';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { Note, NOTE_CATEGORIES, toNoteDTO, type NoteCategory } from '../models/Note.ts';

const router = Router();

router.use(requireAuth);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeTags(rawTags: unknown): string[] | null {
  if (rawTags === undefined) {
    return [];
  }
  if (!Array.isArray(rawTags)) {
    return null;
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of rawTags) {
    if (typeof item !== 'string') {
      return null;
    }
    const trimmed = item.trim().replace(/^#/, '').slice(0, 32);
    if (trimmed.length > 0) {
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        cleaned.push(trimmed);
      }
    }
    if (cleaned.length >= 15) {
      break;
    }
  }
  return cleaned;
}

function isValidCategory(value: unknown): value is NoteCategory {
  return typeof value === 'string' && (NOTE_CATEGORIES as readonly string[]).includes(value);
}

router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const filter: Record<string, unknown> = { userId };

    if (typeof req.query.pinned === 'string') {
      if (req.query.pinned === 'true') {
        filter.isPinned = true;
      } else if (req.query.pinned === 'false') {
        filter.isPinned = false;
      }
    }

    if (typeof req.query.category === 'string' && req.query.category !== 'All') {
      if (!isValidCategory(req.query.category)) {
        res.status(400).json({ error: 'Invalid category filter.' });
        return;
      }
      filter.category = req.query.category;
    }

    if (typeof req.query.q === 'string' && req.query.q.trim().length > 0) {
      const queryText = req.query.q.trim().slice(0, 120);
      const regex = new RegExp(escapeRegex(queryText), 'i');
      filter.$or = [
        { title: regex },
        { content: regex },
        { tags: regex },
      ];
    }

    const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'updated';
    const sortSpec: Record<string, 1 | -1> =
      sortParam === 'created'
        ? { isPinned: -1, createdAt: -1 }
        : sortParam === 'title'
          ? { isPinned: -1, title: 1 }
          : { isPinned: -1, updatedAt: -1 };

    const [notes, totalCount, pinnedCount, categoryAgg] = await Promise.all([
      Note.find(filter).sort(sortSpec),
      Note.countDocuments({ userId }),
      Note.countDocuments({ userId, isPinned: true }),
      Note.aggregate<{ _id: NoteCategory; count: number }>([
        { $match: { userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const categoryCounts: Record<NoteCategory, number> = {
      General: 0,
      Work: 0,
      Personal: 0,
      Ideas: 0,
      Archive: 0,
    };
    for (const row of categoryAgg) {
      if (isValidCategory(row._id)) {
        categoryCounts[row._id] = row.count;
      }
    }

    res.status(200).json({
      notes: notes.map(toNoteDTO),
      counts: {
        total: totalCount,
        pinned: pinnedCount,
        categories: categoryCounts,
      },
    });
  } catch (err) {
    console.error('List notes error:', err);
    res.status(500).json({ error: 'Unable to load notes.' });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    const note = await Note.findOne({ _id: id, userId: req.userId });
    if (!note) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    res.status(200).json({ note: toNoteDTO(note) });
  } catch (err) {
    console.error('Get note error:', err);
    res.status(500).json({ error: 'Unable to load note.' });
  }
});

router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, content, category, tags, isPinned } = req.body ?? {};

    if (typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 200) {
      res.status(400).json({ error: 'Title is required and must be under 200 characters.' });
      return;
    }
    if (content !== undefined && (typeof content !== 'string' || content.length > 100000)) {
      res.status(400).json({ error: 'Note content must be a string under 100,000 characters.' });
      return;
    }

    const resolvedCategory: NoteCategory = category === undefined ? 'General' : category;
    if (!isValidCategory(resolvedCategory)) {
      res.status(400).json({ error: 'Invalid category.' });
      return;
    }

    const sanitizedTags = sanitizeTags(tags);
    if (sanitizedTags === null) {
      res.status(400).json({ error: 'Tags must be an array of text labels.' });
      return;
    }

    if (isPinned !== undefined && typeof isPinned !== 'boolean') {
      res.status(400).json({ error: 'Pin state must be a boolean.' });
      return;
    }

    const created = await Note.create({
      userId: req.userId,
      title: title.trim(),
      content: typeof content === 'string' ? content : '',
      category: resolvedCategory,
      tags: sanitizedTags,
      isPinned: Boolean(isPinned),
    });

    res.status(201).json({ note: toNoteDTO(created) });
  } catch (err) {
    console.error('Create note error:', err);
    res.status(500).json({ error: 'Unable to create note.' });
  }
});

async function handleUpdateNote(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    const { title, content, category, tags, isPinned } = req.body ?? {};
    const updates: Record<string, unknown> = {};

    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length === 0 || title.trim().length > 200) {
        res.status(400).json({ error: 'Title must be between 1 and 200 characters.' });
        return;
      }
      updates.title = title.trim();
    }

    if (content !== undefined) {
      if (typeof content !== 'string' || content.length > 100000) {
        res.status(400).json({ error: 'Note content must be a string under 100,000 characters.' });
        return;
      }
      updates.content = content;
    }

    if (category !== undefined) {
      if (!isValidCategory(category)) {
        res.status(400).json({ error: 'Invalid category.' });
        return;
      }
      updates.category = category;
    }

    if (tags !== undefined) {
      const sanitizedTags = sanitizeTags(tags);
      if (sanitizedTags === null) {
        res.status(400).json({ error: 'Tags must be an array of text labels.' });
        return;
      }
      updates.tags = sanitizedTags;
    }

    if (isPinned !== undefined) {
      if (typeof isPinned !== 'boolean') {
        res.status(400).json({ error: 'Pin state must be a boolean.' });
        return;
      }
      updates.isPinned = isPinned;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No valid update fields provided.' });
      return;
    }

    const updated = await Note.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { $set: updates },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    res.status(200).json({ note: toNoteDTO(updated) });
  } catch (err) {
    console.error('Update note error:', err);
    res.status(500).json({ error: 'Unable to update note.' });
  }
}

router.patch('/:id', handleUpdateNote);
router.put('/:id', handleUpdateNote);

router.patch('/:id/pin', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    const existing = await Note.findOne({ _id: id, userId: req.userId });
    if (!existing) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    const nextPinned =
      typeof req.body?.isPinned === 'boolean' ? req.body.isPinned : !existing.isPinned;

    existing.isPinned = nextPinned;
    await existing.save();

    res.status(200).json({ note: toNoteDTO(existing) });
  } catch (err) {
    console.error('Pin toggle error:', err);
    res.status(500).json({ error: 'Unable to update pin status.' });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    const deleted = await Note.findOneAndDelete({ _id: id, userId: req.userId });
    if (!deleted) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    res.status(200).json({ deletedId: id });
  } catch (err) {
    console.error('Delete note error:', err);
    res.status(500).json({ error: 'Unable to delete note.' });
  }
});

export default router;
