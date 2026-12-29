import assert from 'node:assert/strict';

const base = process.env.TEST_URL || 'http://localhost:3000';
const health = await fetch(`${base}/api/genres`);
assert.equal(health.status, 200, 'GET /api/genres should return HTTP 200');
const genres = await health.json();
assert.ok(Array.isArray(genres), 'Genres response should be an array');
const booksResponse = await fetch(`${base}/api/books`);
assert.equal(booksResponse.status, 200, 'GET /api/books should return HTTP 200');
const books = await booksResponse.json();
assert.ok(Array.isArray(books), 'Books response should be an array');
const notesResponse = await fetch(`${base}/api/marginalia`);
assert.equal(notesResponse.status, 200, 'GET /api/marginalia should return HTTP 200');
const notes = await notesResponse.json();
assert.ok(Array.isArray(notes.data), 'Marginalia data should be an array');
assert.ok(notes.pagination && notes.stats, 'List response should include pagination and stats');
console.log(`API smoke test passed: ${genres.length} genres, ${books.length} books, ${notes.stats.total} annotations.`);
