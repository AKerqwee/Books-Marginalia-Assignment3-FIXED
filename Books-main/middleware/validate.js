import { failure } from './errors.js';

const required = ['bookTitle', 'author', 'genre', 'page', 'quote', 'note'];
const fields = [...required, 'tags', 'isFavorite'];
const text = (value) => typeof value === 'string' && value.trim().length > 0;

export function validateBody(req, res, next) {
  const body = req.body;
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !Object.keys(body).length
  ) {
    add('body', 'Send a non-empty JSON object');
  } else {
    if (req.method !== 'PATCH') {
      for (const key of required) {
        if (!Object.hasOwn(body, key)) add(key, 'Required');
      }
    }
    for (const [key, value] of Object.entries(body)) {
      if (!fields.includes(key)) add(key, 'Protected or unknown field');
      else if (key === 'page') {
        if (!Number.isSafeInteger(value) || value < 1)
          add(key, 'Use a positive integer');
      } else if (key === 'tags') {
        if (!Array.isArray(value) || !value.every(text))
          add(key, 'Use an array of non-empty strings');
      } else if (key === 'isFavorite') {
        if (typeof value !== 'boolean') add(key, 'Use true or false');
      } else if (!text(value)) add(key, 'Use non-empty text');
    }
  }
  if (errors.length) return next(failure(400, 'Check submitted fields', errors));
  next();
}

export function validateQuery(req, res, next) {
  const rules = {
    genre: text,
    search: text,
    sort: (v) => ['page', 'bookTitle', 'author', 'createdAt'].includes(v),
    order: (v) => ['asc', 'desc'].includes(v),
    page: (v) => /^[1-9]\d*$/.test(v) && Number.isSafeInteger(Number(v)),
    limit: (v) => /^[1-9]\d*$/.test(v) && Number(v) <= 100,
  };
  const errors = [];
  for (const [field, value] of Object.entries(req.query)) {
    if (
      !Object.hasOwn(rules, field) ||
      typeof value !== 'string' ||
      !rules[field](value)
    ) {
      errors.push({ field, message: 'Invalid query parameter' });
    }
  }
  if (errors.length) return next(failure(400, 'Check query parameters', errors));
  next();
}
