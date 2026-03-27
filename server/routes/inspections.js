const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');

// Get inspections for the user's company
router.get('/', verifyToken, async (req, res) => {
  try {
    const { companyId } = req.user;
    const result = await db.query(
      `SELECT inspections.*, permits.name as permit_name, projects.name as project_name 
       FROM inspections 
       JOIN permits ON inspections.permit_id = permits.id
       JOIN projects ON permits.project_id = projects.id 
       WHERE projects.company_id = $1 
       ORDER BY inspections.date ASC`,
      [companyId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Create an inspection
router.post('/', verifyToken, async (req, res) => {
  const { permit_id, inspection_type, date, time, inspector, status } = req.body;
  const { companyId } = req.user;
  try {
    // Verify permit belongs to user's company
    const permitCheck = await db.query(
      'SELECT permits.id FROM permits JOIN projects ON permits.project_id = projects.id WHERE permits.id = $1 AND projects.company_id = $2',
      [permit_id, companyId]
    );
    if (permitCheck.rows.length === 0) return res.status(404).json({ error: 'Permit not found' });

    const newInspection = await db.query(
      `INSERT INTO inspections 
      (permit_id, inspection_type, date, time, inspector, status) 
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [permit_id, inspection_type, date, time, inspector, status || 'Scheduled']
    );
    res.json(newInspection.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Update an inspection
router.put('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { permit_id, inspection_type, date, time, inspector, status } = req.body;
  const { companyId } = req.user;
  try {
    // Check permission
    const check = await db.query(
      `SELECT inspections.id FROM inspections 
       JOIN permits ON inspections.permit_id = permits.id 
       JOIN projects ON permits.project_id = projects.id 
       WHERE inspections.id = $1 AND projects.company_id = $2`, 
      [id, companyId]
    );
    if (check.rows.length === 0) return res.status(404).json({ error: 'Inspection not found' });

    const updated = await db.query(
      `UPDATE inspections SET 
      permit_id = $1, inspection_type = $2, date = $3, time = $4, inspector = $5, status = $6
      WHERE id = $7 RETURNING *`,
      [permit_id, inspection_type, date, time, inspector, status, id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete an inspection
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { companyId } = req.user;
  try {
    const check = await db.query(
      `SELECT inspections.id FROM inspections 
       JOIN permits ON inspections.permit_id = permits.id 
       JOIN projects ON permits.project_id = projects.id 
       WHERE inspections.id = $1 AND projects.company_id = $2`,
      [id, companyId]
    );
    if (check.rows.length === 0) return res.status(404).json({ error: 'Inspection not found' });
    await db.query('DELETE FROM inspections WHERE id = $1', [id]);
    res.json({ message: 'Inspection deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
