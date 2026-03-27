const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const verifyToken = require('../middleware/auth');

router.post('/register', async (req, res) => {
  const { name, email, password, company_name } = req.body;
  try {
    // Check if user exists
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create Company
    const companyResult = await db.query(
      'INSERT INTO companies (name) VALUES ($1) RETURNING *',
      [company_name]
    );
    const company = companyResult.rows[0];

    // Create User
    const newUserResult = await db.query(
      'INSERT INTO users (name, email, password, company_id) VALUES ($1, $2, $3, $4) RETURNING id, name, email, company_id',
      [name, email, hashedPassword, company.id]
    );
    const user = newUserResult.rows[0];

    // Create token
    const token = jwt.sign({ id: user.id, companyId: user.company_id }, process.env.JWT_SECRET, {
      expiresIn: '24h',
    });

    res.json({ token, user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid Credentials' });
    }
    const user = userResult.rows[0];

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid Credentials' });
    }

    const token = jwt.sign({ id: user.id, companyId: user.company_id }, process.env.JWT_SECRET, {
      expiresIn: '24h',
    });

    res.json({ token, user: { id: user.id, name: user.name, email: user.email, company_id: user.company_id } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

router.get('/profile', verifyToken, async (req, res) => {
  try {
    const userResult = await db.query('SELECT id, name, email, company_id FROM users WHERE id = $1', [req.user.id]);
    res.json(userResult.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
