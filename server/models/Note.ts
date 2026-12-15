import mongoose, { Schema, type Document, type Model } from 'mongoose';

export const NOTE_CATEGORIES = ['General', 'Work', 'Personal', 'Ideas', 'Archive'] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export interface NoteDocument extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  category: NoteCategory;
  tags: string[];
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<NoteDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    content: {
      type: String,
      default: '',
      maxlength: 100000,
    },
    category: {
      type: String,
      enum: NOTE_CATEGORIES,
      default: 'General',
    },
    tags: {
      type: [String],
      default: [],
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

noteSchema.index({ userId: 1, isPinned: -1, updatedAt: -1 });
noteSchema.index({ userId: 1, category: 1, updatedAt: -1 });

export const Note: Model<NoteDocument> =
  (mongoose.models.Note as Model<NoteDocument> | undefined) ||
  mongoose.model<NoteDocument>('Note', noteSchema);

export interface NoteDTO {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toNoteDTO(note: NoteDocument): NoteDTO {
  return {
    id: note._id.toString(),
    title: note.title,
    content: note.content,
    category: note.category,
    tags: note.tags,
    isPinned: note.isPinned,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}
