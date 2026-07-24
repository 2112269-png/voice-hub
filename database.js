import sqlite3 from 'sqlite3';

// Connect to SQLite database file
const db = new sqlite3.Database('conversations.db', (err) => {
  if (err) console.error('Database connection error:', err.message);
  else console.log('Connected to SQLite database.');
});

// Create tables for persistent session history
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender TEXT CHECK(sender IN ('user', 'assistant')) NOT NULL,
      text TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

export const saveMessage = (sender, text) => {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare('INSERT INTO messages (sender, text) VALUES (?, ?)');
    stmt.run(sender, text, function (err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
    stmt.finalize();
  });
};

export const getHistory = (limit = 50) => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM (SELECT * FROM messages ORDER BY id DESC LIMIT ?) ORDER BY id ASC',
      [limit],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      }
    );
  });
};

export default db;
// Append this function to database.js
export const getGeminiHistory = (limit = 10) => {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM (SELECT * FROM messages ORDER BY id DESC LIMIT ?) ORDER BY id ASC',
      [limit],
      (err, rows) => {
        if (err) return reject(err);
        
        // Transform database rows into Gemini chat contents format
        const formattedHistory = rows.map((row) => ({
          role: row.sender === 'assistant' ? 'model' : 'user',
          parts: [{ text: row.text }]
        }));
        
        resolve(formattedHistory);
      }
    );
  });
};