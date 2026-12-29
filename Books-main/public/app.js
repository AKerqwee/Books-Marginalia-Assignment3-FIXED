const $ = (selector) => document.querySelector(selector);
const api = '/api/marginalia';
let catalog = [];
const filters = $('#filters');
const editor = $('#editor');
const dialog = $('dialog');
let page = 1;
let editId;
let latest = 0;

// API requests
async function request(path = '', method = 'GET', data) {
  const res = await fetch(api + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(data),
  });
  if (res.status === 204) return;
  const result = await res.json();
  if (!res.ok) {
    const details = result.details?.map((d) => d.field + ': ' + d.message).join('; ');
    throw new Error(details || result.message);
  }
  return result;
}

// DOM helpers
function element(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function action(label, run) {
  const button = element('button', label);
  button.onclick = async () => {
    button.disabled = true;
    try {
      await run();
    } catch (err) {
      $('#status').textContent = err.message;
    } finally {
      button.disabled = false;
    }
  };
  return button;
}

// Annotation cards
function card(row) {
  const path = '/' + encodeURIComponent(row.id);
  const box = element('article');
  const top = element('div', row.genre + '  /  p. ' + row.page);
  const star = action(row.isFavorite ? '★' : '☆', async () => {
    await request(path, 'PATCH', { isFavorite: !row.isFavorite });
    await load('Favorites updated.');
  });
  star.title = 'Toggle favorite';
  top.append(star);
  const nav = element('nav');
  nav.append(
    action('Details', async () => openDialog('Details', await request(path))),
    action('Edit', async () => openDialog('Edit annotation', await request(path))),
    action('Delete', async () => {
      if (!confirm('Delete the annotation for ' + row.bookTitle + '?')) return;
      await request(path, 'DELETE');
      await load('Annotation deleted.');
    })
  );
  box.append(
    top,
    element('h3', row.bookTitle),
    element('p', row.author),
    element('blockquote', row.quote),
    nav
  );
  return box;
}

// Search and pagination
async function load(message = '') {
  const token = ++latest;
  $('#status').textContent = 'Loading…';
  const query = new URLSearchParams(new FormData(filters));
  for (const key of ['genre', 'search']) {
    if (!query.get(key).trim()) query.delete(key);
  }
  query.set('page', page);
  try {
    const { data, pagination, stats } = await request('?' + query);
    if (token !== latest) return;
    const pages = Math.max(1, pagination.totalPages);
    if (page > pages) {
      page = pages;
      return load(message);
    }
    $('#stats').textContent =
      stats.total +
      ' annotations   ·   ' +
      stats.favorites +
      ' favorites   ·   ' +
      stats.genres.length +
      ' genres';
    $('#cards').replaceChildren(...data.map(card));
    $('#current').textContent = 'Page ' + page + ' of ' + pages;
    $('#prev').disabled = page <= 1;
    $('#next').disabled = page >= pages;
    $('#status').textContent =
      message +
      ' ' +
      (data.length
        ? pagination.totalItems + ' results'
        : 'No matches. Try resetting filters.');
  } catch (err) {
    if (token === latest) $('#status').textContent = err.message;
  }
}

// View and edit annotations
function openDialog(title, row) {
  editId = row?.id;
  $('h2').textContent = title;
  $('#error').textContent = '';
  editor.reset();
  editor.hidden = title === 'Details';
  const detail = $('#detail');
  detail.replaceChildren();
  if (editor.hidden) {
    detail.append(
      element('h3', row.bookTitle),
      element('p', row.author + ' · ' + row.genre + ' · p. ' + row.page),
      element('blockquote', row.quote),
      element('strong', 'Margin note'),
      element('p', row.note),
      element('p', row.tags.join(' · ')),
      element('p', row.createdAt.slice(0, 10) + (row.isFavorite ? ' ★' : ''))
    );
  } else if (row) {
    for (const field of editor.elements) {
      if (field.type === 'checkbox') field.checked = row.isFavorite;
      else if (field.name === 'bookId') field.value = row.bookId;
      else if (field.name) field.value = row[field.name];
    }
  }
  dialog.showModal();
}

editor.onsubmit = async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(editor));
  body.bookId = Number(body.bookId);
  body.page = Number(body.page);
  body.tags = body.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  body.isFavorite = editor.elements.isFavorite.checked;
  const button = editor.querySelector('button');
  button.disabled = true;
  try {
    await request(
      editId ? '/' + encodeURIComponent(editId) : '',
      editId ? 'PUT' : 'POST',
      body
    );
    dialog.close();
    if (!editId) {
      filters.reset();
      page = 1;
    }
    await load('Annotation saved.');
  } catch (err) {
    $('#error').textContent = err.message;
  } finally {
    button.disabled = false;
  }
};

// Page controls
$('#close').onclick = () => dialog.close();
$('#add').onclick = () => openDialog('New annotation');
filters.onsubmit = (event) => { event.preventDefault(); page = 1; load(); };
filters.onreset = () => { page = 1; setTimeout(() => load(), 0); };
$('#prev').onclick = () => { page--; load(); };
$('#next').onclick = () => { page++; load(); };

async function init() {
  try {
    // Catalogue and genres load independently of annotations.
    const [booksResponse, genresResponse] = await Promise.all([
      fetch('/api/books'),
      fetch('/api/genres'),
    ]);
    if (!booksResponse.ok) throw new Error('Could not load books. Check the books table and author column.');
    if (!genresResponse.ok) throw new Error('Could not load genres. Check the genres table.');
    catalog = await booksResponse.json();
    const genres = await genresResponse.json();

    const genreSelect = filters.elements.genre;
    genreSelect.replaceChildren(new Option('All genres', ''));
    for (const genre of genres) genreSelect.add(new Option(genre.name, genre.name));

    const select = $('#bookSelect');
    select.replaceChildren(new Option('Select a book', ''));
    for (const book of catalog) {
      select.add(new Option(`${book.title} — ${book.author} (${book.genre})`, book.id));
    }

    $('#bookCatalog').replaceChildren(...catalog.map((book) => {
      const item = element('article');
      item.append(
        element('div', book.genre),
        element('h3', book.title),
        element('p', book.author || 'Unknown author'),
        element('p', book.year ? String(book.year) : '')
      );
      return item;
    }));
    if (!catalog.length) $('#status').textContent = 'No books found. Add books to the books table first.';
    await load();
  } catch (err) {
    $('#status').textContent = err.message;
  }
}
init();
