import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db, UserRow } from '../db';
import { JWT_EXPIRES_IN, JWT_SECRET } from '../config';

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SignupBody {
  email?: unknown;
  password?: unknown;
  name?: unknown;
  termsAccepted?: unknown;
}

interface LoginBody {
  email?: unknown;
  password?: unknown;
}

router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = (req.body ?? {}) as SignupBody;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const termsAccepted = body.termsAccepted === true;

    if (!termsAccepted) {
      res.status(400).json({ error: 'Terms and conditions must be accepted (termsAccepted: true).' });
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'A valid email address is required.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(email) as { id: string } | undefined;

    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const id = uuidv4();
    const name = rawName || email.split('@')[0];
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, terms_accepted, terms_accepted_at, created_at)
       VALUES (?, ?, ?, ?, 1, ?, ?)`
    ).run(id, email, name, passwordHash, now, now);

    const token = jwt.sign({ userId: id, email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    res.status(201).json({
      token,
      user: {
        id,
        email,
        name,
        termsAccepted: true,
      },
    });
  } catch (error) {
    console.error('[SYNC/API] Signup error:', error);
    res.status(500).json({ error: 'Internal server error during signup.' });
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const body = (req.body ?? {}) as LoginBody;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    res.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        termsAccepted: Boolean(user.terms_accepted),
      },
    });
  } catch (error) {
    console.error('[SYNC/API] Login error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

export default router;
