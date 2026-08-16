import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure local data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbFilePath = path.join(dataDir, 'pos_db.json');
const freshDbState = {
  products: [],
  bills: [],
  suppliers: [],
  expenses: [],
  customers: [],
  categories: [
    'Mobile Covers',
    'Tempered Glass',
    'Chargers & Cables',
    'Headphones & TWS',
    'Smartwatches',
    'Power Banks',
    'Laptop Accessories',
    'Service & Repairs'
  ],
  creditLogs: [],
  activities: [],
  nextInvNum: 1,
};

function readLocalDb() {
  try {
    if (fs.existsSync(dbFilePath)) {
      const content = fs.readFileSync(dbFilePath, 'utf8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('Error reading local db:', err);
  }
  return {};
}

function writeLocalDb(data) {
  try {
    fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing local db:', err);
  }
}

async function startServer() {
  const existingDb = readLocalDb();
  const initialDb = {
    ...freshDbState,
    ...existingDb,
    products: Array.isArray(existingDb.products) ? existingDb.products : freshDbState.products,
    bills: Array.isArray(existingDb.bills) ? existingDb.bills : freshDbState.bills,
    suppliers: Array.isArray(existingDb.suppliers) ? existingDb.suppliers : freshDbState.suppliers,
    expenses: Array.isArray(existingDb.expenses) ? existingDb.expenses : freshDbState.expenses,
    customers: Array.isArray(existingDb.customers) ? existingDb.customers : freshDbState.customers,
    categories: Array.isArray(existingDb.categories) ? existingDb.categories : freshDbState.categories,
    creditLogs: Array.isArray(existingDb.creditLogs) ? existingDb.creditLogs : freshDbState.creditLogs,
    activities: Array.isArray(existingDb.activities) ? existingDb.activities : freshDbState.activities,
    nextInvNum: Number(existingDb.nextInvNum) || 1,
  };

  writeLocalDb(initialDb);

  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb', strict: false }));

  // Fallback local file storage endpoints
  app.get('/api/db/:collection', async (req, res) => {
    const colName = req.params.collection;
    try {
      const db = readLocalDb();
      return res.json({ success: true, data: db[colName] ?? null });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/db/:collection', async (req, res) => {
    const colName = req.params.collection;
    const body = req.body;
    try {
      const db = readLocalDb();
      db[colName] = body;
      writeLocalDb(db);
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.delete('/api/db/:collection/:id', async (req, res) => {
    const colName = req.params.collection;
    const id = req.params.id;
    try {
      const db = readLocalDb();
      if (Array.isArray(db[colName])) {
        const numericId = !isNaN(Number(id)) ? Number(id) : id;
        db[colName] = db[colName].filter(item => item.id !== numericId && item.id !== id && item.name !== id);
        writeLocalDb(db);
      }
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Serve static assets from public folder
  app.use(express.static(path.join(__dirname, 'public')));

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
