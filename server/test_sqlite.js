const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const fs = require('fs');
const path = require('path');

async function test() {
  const db = await open({
    filename: ':memory:', 
    driver: sqlite3.Database
  });

  let sql = fs.readFileSync(path.join(__dirname, 'database_sqlite.sql'), 'utf-8');
  try {
    // split by ';' and execute
    for (let s of sql.split(';')) {
      s = s.trim();
      if (s) {
        await db.exec(s);
      }
    }
    console.log("SCHEMA LOADED OK.");

    // TEST PostgreSQL query format wrappers
    let pq = "INSERT INTO companies (name) VALUES ($1) RETURNING *";
    let sq = pq.replace(/\$(\d+)/g, '?$1');
    let res = await db.all(sq, ['ACME Corp']);
    console.log("Returning:", res);
    
    let pq2 = "SELECT * FROM companies WHERE id = $1";
    let sq2 = pq2.replace(/\$(\d+)/g, '?$1');
    let res2 = await db.all(sq2, [1]);
    console.log("Select:", res2);

  } catch(e) {
    console.error("ERR:", e.message);
  }
}
test();
