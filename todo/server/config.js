export function loadConfig(env = process.env) {
  const jwtSecret = env.JWT_SECRET;
  if (!jwtSecret || Buffer.byteLength(jwtSecret) < 32) {
    throw new Error('Set JWT_SECRET to at least 32 bytes of random data.');
  }
  const port = Number(env.PORT || 3002);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  return {
    port,
    jwtSecret,
    mongoUri: env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
    mongoDb: env.MONGODB_DB || 'codec_todo',
    trustProxy: env.TRUST_PROXY === 'true' ? 1 : false,
    secureCookie: env.COOKIE_SECURE === undefined
      ? env.NODE_ENV === 'production'
      : env.COOKIE_SECURE !== 'false',
  };
}
