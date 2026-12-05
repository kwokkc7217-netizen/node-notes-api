// node-notes-api — Express + Postgres practice project
// Covers Hutchison skills: JavaScript, REST API design, SQL
// Same /api/hello as the earlier Java version, in two languages (worth mentioning at interviews)

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
app.use(cors()); // Lets the browser version (Expo web) call the API cross-origin; React Native ignores CORS
app.use(express.json()); // Parse JSON bodies on POST requests

const PORT = process.env.PORT || 3000;

// Connect to the DB only when DATABASE_URL is set; without it, notes are disabled but hello still works
// On EC2, DATABASE_URL is passed to the container with -e (the connection string from Neon)
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }, // Neon requires SSL; the free DB does not verify the CA
    })
  : null;

if (pool) {
  // Make sure the table exists on startup (create only if missing, never wipes old data)
  pool
    .query(
      `CREATE TABLE IF NOT EXISTS notes (
         id SERIAL PRIMARY KEY,
         text VARCHAR(500) NOT NULL,
         created_at TIMESTAMPTZ DEFAULT NOW()
       )`
    )
    .then(() => console.log("[db] notes table ready"))
    .catch((e) => console.error("[db] init failed:", e.message));
} else {
  console.log("[db] no DATABASE_URL — /api/notes disabled, /api/hello still works");
}

// ---- Same hello as the Java version (for comparison) ----
app.get("/api/hello", (req, res) => {
  const name = req.query.name || "World";
  res.json({ message: `Hello, ${name}! [node]` });
});

// ---- notes CRUD (needs DB) ----
function needDb(res) {
  if (!pool) {
    res.status(503).json({ error: "database not configured (set DATABASE_URL)" });
    return true;
  }
  return false;
}

// Read all notes
app.get("/api/notes", async (req, res) => {
  if (needDb(res)) return;
  const { rows } = await pool.query("SELECT * FROM notes ORDER BY id DESC");
  res.json(rows);
});

// Read one note
app.get("/api/notes/:id", async (req, res) => {
  if (needDb(res)) return;
  const { rows } = await pool.query("SELECT * FROM notes WHERE id = $1", [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: "not found" });
  res.json(rows[0]);
});

// Add one note
app.post("/api/notes", async (req, res) => {
  if (needDb(res)) return;
  const text = (req.body.text || "").trim();
  if (!text) return res.status(400).json({ error: "text is required" });
  // $1 is a parameterized query, prevents SQL injection (worth mentioning at interviews)
  const { rows } = await pool.query(
    "INSERT INTO notes (text) VALUES ($1) RETURNING *",
    [text]
  );
  res.status(201).json(rows[0]);
});

// Delete one note
app.delete("/api/notes/:id", async (req, res) => {
  if (needDb(res)) return;
  const { rowCount } = await pool.query("DELETE FROM notes WHERE id = $1", [req.params.id]);
  if (rowCount === 0) return res.status(404).json({ error: "not found" });
  res.json({ deleted: Number(req.params.id) });
});

app.listen(PORT, () => console.log(`[node-notes-api] listening on :${PORT}`));
