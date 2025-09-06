const express = require('express');
const path = require('path');
const fs = require('fs');
const methodOverride = require('method-override');
const morgan = require('morgan');
const { v4: uuid } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Paths
const ROOT = __dirname;
const VIEWS = path.join(ROOT, 'views');
const PUBLIC = path.join(ROOT, 'public');
const DATA_FILE = path.join(ROOT, 'data', 'posts.json');

// Config
app.set('view engine', 'ejs');
app.set('views', VIEWS);

// Middlewares
app.use(express.static(PUBLIC));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(morgan('dev'));

// Utils: persistencia simple en JSON
function loadPosts() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function savePosts(posts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
}

// Estado en memoria (se sincroniza con archivo en cada cambio)
let posts = loadPosts();

// Ordenar por fecha más reciente
function sortByDateDesc(list) {
  return list.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
}

// Rutas
app.get('/', (req, res) => {
  const list = sortByDateDesc([...posts]);
  res.render('index', { posts: list });
});

app.get('/posts/new', (req, res) => {
  res.render('new');
});

app.post('/posts', (req, res) => {
  const { title, content } = req.body;
  const now = new Date().toISOString();
  const post = { id: uuid(), title: title?.trim() || 'Sin título', content: content?.trim() || '', createdAt: now, updatedAt: now };
  posts.push(post);
  savePosts(posts);
  res.redirect('/');
});

app.get('/posts/:id/edit', (req, res) => {
  const post = posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).send('Post no encontrado');
  res.render('edit', { post });
});

app.put('/posts/:id', (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;
  const idx = posts.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).send('Post no encontrado');
  posts[idx] = {
    ...posts[idx],
    title: title?.trim() || posts[idx].title,
    content: content?.trim() || posts[idx].content,
    updatedAt: new Date().toISOString()
  };
  savePosts(posts);
  res.redirect('/');
});

app.delete('/posts/:id', (req, res) => {
  const { id } = req.params;
  const before = posts.length;
  posts = posts.filter(p => p.id !== id);
  if (posts.length === before) return res.status(404).send('Post no encontrado');
  savePosts(posts);
  res.redirect('/');
});

app.listen(PORT, () => {
  console.log(`✅ Servidor escuchando en http://localhost:${PORT}`);
});