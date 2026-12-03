import { ApiError } from './errors.js';

export const STATUSES = ['pending', 'in-progress', 'completed'];
export const SORTS = ['newest', 'oldest', 'title'];

function invalid(message) {
  throw new ApiError(400, 'VALIDATION_ERROR', message);
}

function checkObject(body, allowedFields) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) invalid('Send a JSON object.');
  const unexpected = Object.keys(body).find(field => !allowedFields.includes(field));
  if (unexpected) invalid('The request includes an unsupported field.');
}

function text(value, label, min, max) {
  if (typeof value !== 'string') invalid(`${label} must be text.`);
  const clean = value.trim();
  if (clean.length < min || clean.length > max) {
    invalid(`${label} must contain ${min}–${max} characters.`);
  }
  return clean;
}

function status(value) {
  if (!STATUSES.includes(value)) invalid('Choose Pending, In progress, or Completed.');
  return value;
}

function dueDate(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    invalid('Use YYYY-MM-DD for the due date.');
  }
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    invalid('Enter a valid due date.');
  }
  return value;
}

export function validateCredentials(body, register = false) {
  checkObject(body, register ? ['email', 'password', 'name'] : ['email', 'password']);
  const email = text(body.email, 'Email', 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('Enter a valid email address.');
  const password = body.password;
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    invalid('Password must contain 10–128 characters.');
  }
  return register ? { email, password, name: text(body.name, 'Name', 1, 80) } : { email, password };
}

export function validateTask(body, creating = false) {
  checkObject(body, ['title', 'description', 'status', 'dueDate']);
  const changes = {};
  if (creating || 'title' in body) changes.title = text(body.title, 'Title', 1, 120);
  if ('description' in body) changes.description = text(body.description, 'Description', 0, 2000);
  if ('status' in body) changes.status = status(body.status);
  if ('dueDate' in body) changes.dueDate = dueDate(body.dueDate);
  if (Object.keys(changes).length === 0) invalid('Provide at least one task field to update.');
  return changes;
}

function pagingNumber(value, fallback, max, name) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value) || Number(value) < 1 || Number(value) > max) {
    invalid(`${name} must be an integer from 1 to ${max}.`);
  }
  return Number(value);
}

export function validateListQuery(query) {
  checkObject(query, ['page', 'limit', 'status', 'sort']);
  const sort = query.sort ?? 'newest';
  if (!SORTS.includes(sort)) invalid('Choose newest, oldest, or title for sorting.');
  return {
    page: pagingNumber(query.page, 1, 10_000, 'Page'),
    limit: pagingNumber(query.limit, 6, 50, 'Limit'),
    status: query.status === undefined ? undefined : status(query.status),
    sort,
  };
}

export function validateId(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{24}$/i.test(value)) invalid('Invalid task ID.');
  return value;
}
