function integer(env, name, fallback, min, max) {
  const raw = env[name] || String(fallback);
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || value < min || value > max) {
    throw new Error(`${name} must be an integer from ${min} to ${max}.`);
  }
  return value;
}

function flag(env, name, fallback) {
  const value = env[name] || String(fallback);
  if (value !== 'true' && value !== 'false') {
    throw new Error(`${name} must be true or false.`);
  }
  return value === 'true';
}

export function requireMongoUri(env = process.env) {
  const uri = env.MONGODB_URI?.trim();
  if (!uri) throw new Error('MONGODB_URI is required.');
  return uri;
}

export function readConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const host = env.SMTP_HOST?.trim();

  if (production && !host) throw new Error('SMTP_HOST is required in production.');

  let smtp = null;
  if (host) {
    const port = integer(env, 'SMTP_PORT', 587, 1, 65535);
    const secure = flag(env, 'SMTP_SECURE', port === 465);
    const from = env.MAIL_FROM?.trim();
    const to = env.MAIL_TO?.trim();
    if (!from || !to) throw new Error('MAIL_FROM and MAIL_TO are required when SMTP is configured.');
    if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS)) {
      throw new Error('SMTP_USER and SMTP_PASS must be configured together.');
    }

    smtp = {
      host,
      port,
      secure,
      requireTLS: !secure && flag(env, 'SMTP_REQUIRE_TLS', production),
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      from,
      to,
    };
  }

  return {
    mongoUri: requireMongoUri(env),
    port: integer(env, 'PORT', 3000, 1, 65535),
    trustProxy: integer(env, 'TRUST_PROXY', 0, 0, 10) || false,
    smtp,
  };
}
