import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { verifyAuthToken } from '../config/auth.ts';
import { User, type UserDocument } from '../models/User.ts';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  currentUser?: UserDocument;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const payload = verifyAuthToken(token);
    if (!mongoose.Types.ObjectId.isValid(payload.sub)) {
      res.status(401).json({ error: 'Invalid authentication session.' });
      return;
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }

    req.userId = user._id.toString();
    req.currentUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}
