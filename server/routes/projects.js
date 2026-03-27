const express = require('express');
const router = express.Router();
const db = require('../db');
const verifyToken = require('../middleware/auth');

// Get all projects for the user's company
router.get('/', verifyToken, async (req, res) => {
  try {
    const { companyId } = req.user;
    const projectsResult = await db.query(
      'SELECT * FROM projects WHERE company_id = $1 ORDER BY start_date DESC',
      [companyId]
    );
    res.json(projectsResult.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Create a project
router.post('/', verifyToken, async (req, res) => {
  const { name, client_name, address, city, state, start_date, completion_date, project_manager } = req.body;
  const { companyId } = req.user;
  try {
    const newProject = await db.query(
      `INSERT INTO projects 
      (company_id, name, client_name, address, city, state, start_date, completion_date, project_manager) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [companyId, name, client_name, address, city, state, start_date, completion_date, project_manager]
    );
    res.json(newProject.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Update a project
router.put('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { name, client_name, address, city, state, start_date, completion_date, project_manager } = req.body;
  const { companyId } = req.user;
  try {
    // Only allow updating if it belongs to the company
    const projectCheck = await db.query('SELECT * FROM projects WHERE id = $1 AND company_id = $2', [id, companyId]);
    if (projectCheck.rows.length === 0) return res.status(404).json({ error: 'Project not found' });

    const updated = await db.query(
      `UPDATE projects SET 
      name = $1, client_name = $2, address = $3, city = $4, state = $5, start_date = $6, completion_date = $7, project_manager = $8
      WHERE id = $9 RETURNING *`,
      [name, client_name, address, city, state, start_date, completion_date, project_manager, id]
    );
    res.json(updated.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete a project
router.delete('/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { companyId } = req.user;
  try {
    const projectCheck = await db.query('SELECT * FROM projects WHERE id = $1 AND company_id = $2', [id, companyId]);
    if (projectCheck.rows.length === 0) return res.status(404).json({ error: 'Project not found' });

    await db.query('DELETE FROM projects WHERE id = $1', [id]);
    res.json({ message: 'Project deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
