import bcrypt from 'bcryptjs';
import { Router, type Response } from 'express';
import { BCRYPT_SALT_ROUNDS, signAuthToken } from '../config/auth.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { Note } from '../models/Note.ts';
import { toSafeUser, User } from '../models/User.ts';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', async (req, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()) || email.trim().length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = signAuthToken(created._id.toString(), created.email);
    res.status(201).json({
      token,
      user: toSafeUser(created),
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

router.post('/login', async (req, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail) || password.length === 0) {
      res.status(400).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(user._id.toString(), user.email);
    res.status(200).json({
      token,
      user: toSafeUser(user),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.currentUser || !req.userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const [totalNotes, pinnedNotes] = await Promise.all([
      Note.countDocuments({ userId: req.userId }),
      Note.countDocuments({ userId: req.userId, isPinned: true }),
    ]);

    res.status(200).json({
      user: toSafeUser(req.currentUser),
      stats: {
        totalNotes,
        pinnedNotes,
      },
    });
  } catch (err) {
    console.error('Profile fetch error:', err);
    res.status(500).json({ error: 'Unable to load profile.' });
  }
});

export default router;
