import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';
import { ApiError } from './errors.js';

const deriveKey = promisify(scrypt);
const cookieName = 'task_desk_session';
const claims = { issuer: 'codec-task-desk', audience: 'codec-task-desk-web' };
const sessionSeconds = 60 * 60 * 8;
const missingPasswordHash = `${'00'.repeat(16)}:${'00'.repeat(64)}`;
const unauthorized = () => new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password, hash = missingPasswordHash) {
  const [salt, storedKey] = hash.split(':');
  if (!salt || !storedKey) return false;
  const expected = Buffer.from(storedKey, 'hex');
  const key = await deriveKey(password, salt, 64);
  return expected.length === key.length && timingSafeEqual(key, expected);
}

export function createSession({ jwtSecret, secureCookie }) {
  const cookie = { httpOnly: true, secure: secureCookie, sameSite: 'strict', path: '/api' };
  return {
    open(res, userId) {
      const token = jwt.sign({}, jwtSecret, {
        ...claims,
        algorithm: 'HS256',
        subject: String(userId),
        expiresIn: sessionSeconds,
      });
      res.cookie(cookieName, token, { ...cookie, maxAge: sessionSeconds * 1000 });
    },
    clear(res) {
      res.clearCookie(cookieName, cookie);
    },
    require(req, _res, next) {
      const token = req.headers.cookie?.split(';').map(value => value.trim())
        .find(value => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
      if (!token) throw unauthorized();
      let userId;
      try {
        ({ sub: userId } = jwt.verify(token, jwtSecret, { ...claims, algorithms: ['HS256'] }));
      } catch {
        throw unauthorized();
      }
      if (typeof userId !== 'string' || !/^[0-9a-f]{24}$/i.test(userId)) throw unauthorized();
      req.userId = userId;
      next();
    },
  };
}
