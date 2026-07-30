const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

const db = new sqlite3.Database('database.sqlite');

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER DEFAULT 0,
      category TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER,
      product_id INTEGER,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);
});

app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products ORDER BY name', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/products', (req, res) => {
  const { name, price, stock, category } = req.body;
  db.run(
    'INSERT INTO products (name, price, stock, category) VALUES (?, ?, ?, ?)',
    [name, price, stock || 0, category],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, price, stock: stock || 0, category });
    }
  );
});

app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const { name, price, stock, category } = req.body;
  db.run(
    'UPDATE products SET name = ?, price = ?, stock = ?, category = ? WHERE id = ?',
    [name, price, stock, category, id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: parseInt(id), name, price, stock, category });
    }
  );
});

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

app.get('/api/sales', (req, res) => {
  db.all(`
    SELECT s.*, COUNT(si.id) as items_count
    FROM sales s
    LEFT JOIN sale_items si ON s.id = si.sale_id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/sales', (req, res) => {
  const { items, paymentMethod } = req.body;
  const total = items.reduce((sum, item) => sum + item.subtotal, 0);
  
  db.serialize(() => {
    db.run('BEGIN TRANSACTION');
    
    db.run(
      'INSERT INTO sales (total, payment_method) VALUES (?, ?)',
      [total, paymentMethod],
      function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: err.message });
        }
        
        const saleId = this.lastID;
        const itemStmt = db.prepare('INSERT INTO sale_items (sale_id, product_id, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?)');
        const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
        
        items.forEach(item => {
          itemStmt.run(saleId, item.product_id, item.quantity, item.price, item.subtotal);
          updateStock.run(item.quantity, item.product_id);
        });
        
        db.run('COMMIT');
        res.json({ 
          success: true, 
          saleId,
          total,
          message: 'Venta registrada exitosamente'
        });
      }
    );
  });
});

app.get('/api/sales/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM sales WHERE id = ?', [id], (err, sale) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.all(`
      SELECT si.*, p.name as product_name
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = ?
    `, [id], (err, items) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ ...sale, items });
    });
  });
});

app.get('/api/dashboard', (req, res) => {
  db.get('SELECT COUNT(*) as count FROM products', (err, prodRow) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.get('SELECT COUNT(*) as count FROM sales', (err, saleRow) => {
      if (err) return res.status(500).json({ error: err.message });
      
      db.get('SELECT SUM(total) as revenue FROM sales', (err, revRow) => {
        if (err) return res.status(500).json({ error: err.message });
        
        db.get('SELECT COUNT(*) as count FROM products WHERE stock < 10', (err, lowRow) => {
          if (err) return res.status(500).json({ error: err.message });
          
          res.json({
            totalProducts: prodRow.count,
            totalSales: saleRow.count,
            totalRevenue: revRow.revenue || 0,
            lowStock: lowRow.count
          });
        });
      });
    });
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor POS corriendo en http://0.0.0.0:${PORT}`);
});
