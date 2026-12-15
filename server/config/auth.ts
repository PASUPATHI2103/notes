import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const IN_MEMORY_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export const BCRYPT_SALT_ROUNDS = 12;
export const JWT_EXPIRES_IN = '7d';

export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length > 0 ? configured : IN_MEMORY_FALLBACK_SECRET;
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
}

export function signAuthToken(userId: string, email: string): string {
  return jwt.sign(
    { sub: userId, email },
    getJwtSecret(),
    { expiresIn: JWT_EXPIRES_IN, algorithm: 'HS256' },
  );
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string'
  ) {
    throw new Error('Invalid token payload');
  }
  return { sub: decoded.sub, email: decoded.email };
}
