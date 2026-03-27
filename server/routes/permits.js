const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');

// Get all permits for the user's company
router.get('/', verifyToken, async (req, res) => {
  try {
    const { companyId } = req.user;
    const permitsResult = await db.query(
      `SELECT permits.*, projects.name as project_name 
       FROM permits 
       JOIN projects ON permits.project_id = projects.id 
       WHERE projects.company_id = $1 
       ORDER BY permits.expiration_date ASC`,
      [companyId]
    );
    res.json(permitsResult.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Create a permit
router.post('/', verifyToken, async (req, res) => {
  const { project_id, name, permit_type, permit_number, status, submission_date, approval_date, expiration_date, inspector, notes } = req.body;
  const { companyId } = req.user;
  try {
    // Verify project belongs to user's company
    const projectCheck = await db.query('SELECT * FROM projects WHERE id = $1 AND company_id = $2', [project_id, companyId]);
    if (projectCheck.rows.length === 0) return res.status(404).json({ error: 'Project not found' });

    const newPermit = await db.query(
      `INSERT INTO permits 
      (project_id, name, permit_type, permit_number, status, submission_date, approval_date, expiration_date, inspector, notes) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [project_id, name, permit_type, permit_number, status || 'Draft', submission_date, approval_date, expiration_date, inspector, notes]
    );
    res.json(newPermit.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Update a permit
router.put('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { project_id, name, permit_type, permit_number, status, submission_date, approval_date, expiration_date, inspector, notes } = req.body;
  const { companyId } = req.user;
  try {
    const permitCheck = await db.query(
      'SELECT permits.id FROM permits JOIN projects ON permits.project_id = projects.id WHERE permits.id = $1 AND projects.company_id = $2', 
      [id, companyId]
    );
    if (permitCheck.rows.length === 0) return res.status(404).json({ error: 'Permit not found' });

    const updated = await db.query(
      `UPDATE permits SET 
      project_id = $1, name = $2, permit_type = $3, permit_number = $4, status = $5, submission_date = $6, approval_date = $7, expiration_date = $8, inspector = $9, notes = $10
      WHERE id = $11 RETURNING *`,
      [project_id, name, permit_type, permit_number, status, submission_date, approval_date, expiration_date, inspector, notes, id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete a permit
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { companyId } = req.user;
  try {
    const permitCheck = await db.query(
      'SELECT permits.id FROM permits JOIN projects ON permits.project_id = projects.id WHERE permits.id = $1 AND projects.company_id = $2', 
      [id, companyId]
    );
    if (permitCheck.rows.length === 0) return res.status(404).json({ error: 'Permit not found' });

    await db.query('DELETE FROM permits WHERE id = $1', [id]);
    res.json({ message: 'Permit deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
