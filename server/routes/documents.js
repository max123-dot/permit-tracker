const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Use local disk storage (uploads/ folder at server root)
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, unique);
  },
});
const upload = multer({ storage });

// Serve uploaded files statically (registered in index.js)

// GET all documents for user's company
router.get('/', verifyToken, async (req, res) => {
  try {
    const { companyId } = req.user;
    const result = await db.query(
      `SELECT documents.*, permits.name as permit_name, projects.name as project_name
       FROM documents
       JOIN permits ON documents.permit_id = permits.id
       JOIN projects ON permits.project_id = projects.id
       WHERE projects.company_id = $1
       ORDER BY documents.uploaded_at DESC`,
      [companyId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Upload a document (local disk storage)
router.post('/upload', verifyToken, upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    const { permit_id } = req.body;
    const { companyId } = req.user;

    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    // Verify permit belongs to company
    const permitCheck = await db.query(
      'SELECT permits.id FROM permits JOIN projects ON permits.project_id = projects.id WHERE permits.id = $1 AND projects.company_id = $2',
      [permit_id, companyId]
    );
    if (permitCheck.rows.length === 0) return res.status(404).json({ error: 'Permit not found' });

    const fileUrl = `/uploads/${file.filename}`;

    // Save to DB
    const newDoc = await db.query(
      'INSERT INTO documents (permit_id, file_url, file_name) VALUES ($1, $2, $3) RETURNING *',
      [permit_id, fileUrl, file.originalname]
    );

    res.json(newDoc.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete a document
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { companyId } = req.user;
  try {
    // Verify ownership
    const docCheck = await db.query(
      `SELECT documents.*, documents.file_url FROM documents
       JOIN permits ON documents.permit_id = permits.id
       JOIN projects ON permits.project_id = projects.id
       WHERE documents.id = $1 AND projects.company_id = $2`,
      [id, companyId]
    );
    if (docCheck.rows.length === 0) return res.status(404).json({ error: 'Document not found' });

    const doc = docCheck.rows[0];
    // Delete file from disk
    const localPath = path.join(__dirname, '..', doc.file_url);
    if (fs.existsSync(localPath)) fs.unlinkSync(localPath);

    await db.query('DELETE FROM documents WHERE id = $1', [id]);
    res.json({ message: 'Document deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
