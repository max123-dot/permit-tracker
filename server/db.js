const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const dbPromise = open({
  filename: path.join(__dirname, 'database.sqlite'),
  driver: sqlite3.Database
}).then(async (db) => {
  // Read schema
  const schemaPath = path.join(__dirname, 'database_sqlite.sql');
  if (fs.existsSync(schemaPath)) {
    const rawSql = fs.readFileSync(schemaPath, 'utf-8');
    // Ensure foreign keys are enforced in SQLite
    await db.exec('PRAGMA foreign_keys = ON;');
    
    // Check if companies table exists
    const checkTable = await db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='companies'");
    if (!checkTable) {
      console.log('Initializing SQLite Database schema...');
      // Initialize the tables
      for (let s of rawSql.split(';')) {
        s = s.trim();
        if (s) {
          await db.exec(s);
        }
      }
    }
  }
  return db;
});

module.exports = {
  query: async (text, params) => {
    const db = await dbPromise;
    
    // Convert PostgreSQL $1, $2,... to SQLite ?1, ?2,...
    let sq = text.replace(/\$(\d+)/g, '?$1');
    
    // Determine if it's a query that modifications or selects.
    // .all() works for SELECT and RETURNING
    // .run() works for INSERT/UPDATE/DELETE without RETURNING.
    try {
      const isReturningOrSelect = sq.trim().toLowerCase().startsWith('select') || /RETURNING/i.test(sq);
      
      if (isReturningOrSelect) {
        const rows = await db.all(sq, params || []);
        return { rows, rowCount: rows.length };
      } else {
        const result = await db.run(sq, params || []);
        return { rows: [], rowCount: result.changes };
      }
    } catch (err) {
      console.error('SQLite Error on query:', sq);
      throw err;
    }
  }
};
