import { pool } from '../config/db.js';

const columns = `m.id, m.book_id AS "bookId", b.title AS "bookTitle", b.author,
  g.name AS genre, m.page, m.quote, m.note, m.tags,
  m.is_favorite AS "isFavorite", m.created_at AS "createdAt"`;
const joins = `FROM marginalia m JOIN books b ON b.id=m.book_id JOIN genres g ON g.id=b.genre_id`;
const sortMap = { page: 'm.page', bookTitle: 'b.title', author: 'b.author', createdAt: 'm.created_at' };

export async function list(query = {}) {
  const where = [], values = [];
  const add = (sql, value) => { values.push(value); where.push(sql.replace('?', `$${values.length}`)); };
  if (query.genre) add('g.name = ?', query.genre);
  if (query.search) { const n = values.length + 1; values.push(`%${query.search}%`); where.push(`(b.title ILIKE $${n} OR b.author ILIKE $${n} OR m.quote ILIKE $${n} OR m.note ILIKE $${n} OR array_to_string(m.tags, ' ') ILIKE $${n})`); }
  const clauses = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  const count = await pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE m.is_favorite)::int AS favorites ${joins}${clauses}`, values);
  const genres = await pool.query('SELECT name FROM genres ORDER BY name');
  const page = Math.max(1, Number(query.page) || 1), limit = Math.min(100, Math.max(1, Number(query.limit) || 6));
  const sort = sortMap[query.sort] || sortMap.createdAt, order = query.order === 'asc' ? 'ASC' : 'DESC';
  const data = await pool.query(`SELECT ${columns} ${joins}${clauses} ORDER BY ${sort} ${order}, m.id DESC LIMIT $${values.length+1} OFFSET $${values.length+2}`,
    [...values, limit, (page-1)*limit]);
  const totalItems = count.rows[0].total;
  return { data: data.rows, pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems/limit) }, stats: { total: totalItems, favorites: count.rows[0].favorites, genres: genres.rows.map(x=>x.name) } };
}
export async function detail(id) {
  const result = await pool.query(`SELECT ${columns} ${joins} WHERE m.id=$1`, [id]);
  if (!result.rowCount) throw Object.assign(new Error('Annotation not found'), { code: 'MISSING' });
  return result.rows[0];
}
export async function create(body) {
  const result = await pool.query(`INSERT INTO marginalia(book_id,page,quote,note,tags,is_favorite)
    VALUES($1,$2,$3,$4,$5,$6) RETURNING id`, [body.bookId, body.page, body.quote, body.note, body.tags || [], body.isFavorite ?? false]);
  return detail(result.rows[0].id);
}
export async function update(id, body, partial=false) {
  const allowed = { bookId:'book_id', page:'page', quote:'quote', note:'note', tags:'tags', isFavorite:'is_favorite' };
  const entries = Object.entries(body).filter(([key])=>allowed[key]);
  if (!entries.length) return detail(id);
  const sets = entries.map(([key],i)=>`${allowed[key]}=$${i+1}`);
  const values = entries.map(([key,value])=>value);
  values.push(id);
  const result = await pool.query(`UPDATE marginalia SET ${sets.join(', ')} WHERE id=$${values.length} RETURNING id`, values);
  if (!result.rowCount) throw Object.assign(new Error('Annotation not found'), { code:'MISSING' });
  return detail(id);
}
export async function remove(id) {
  const result = await pool.query('DELETE FROM marginalia WHERE id=$1', [id]);
  if (!result.rowCount) throw Object.assign(new Error('Annotation not found'), { code:'MISSING' });
}
