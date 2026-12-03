import { ApiError } from '../errors.js';
import { hashPassword, verifyPassword } from '../session.js';
import { validateCredentials } from '../validation.js';

const publicUser = ({ _id, name, email }) => ({ id: String(_id), name, email });

export function createAuthController(users, session) {
  return {
    async register(req, res) {
      const { email, name, password } = validateCredentials(req.body, true);
      const passwordHash = await hashPassword(password);
      let user;
      try {
        user = await users.insert({ email, name, passwordHash, createdAt: new Date() });
      } catch (error) {
        if (error.code === 11000) {
          throw new ApiError(409, 'EMAIL_IN_USE', 'An account already uses that email.');
        }
        throw error;
      }
      session.open(res, user._id);
      res.status(201).json({ user: publicUser(user) });
    },
    async login(req, res) {
      const { email, password } = validateCredentials(req.body);
      const user = await users.findByEmail(email);
      const matches = await verifyPassword(password, user?.passwordHash);
      if (!user || !matches) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
      session.open(res, user._id);
      res.json({ user: publicUser(user) });
    },
    async current(req, res) {
      const user = await users.findById(req.userId);
      if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
      res.json({ user: publicUser(user) });
    },
    logout(_req, res) {
      session.clear(res);
      res.status(204).end();
    },
  };
}
