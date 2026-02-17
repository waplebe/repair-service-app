const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  user: process.env.DB_USER || 'repair_user',
  password: process.env.DB_PASSWORD || 'repair_password',
  database: process.env.DB_NAME || 'repair_service',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Middleware for authentication
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const [users] = await pool.execute('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = users[0];
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Registration endpoint
app.post('/api/register', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ error: 'Email, password and role are required' });
    }

    if (!['client', 'master'].includes(role)) {
      return res.status(400).json({ error: 'Role must be client or master' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const [result] = await pool.execute(
      'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
      [email, hashedPassword, role]
    );

    const token = jwt.sign({ userId: result.insertId, role }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: result.insertId, email, role }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create application (Client)
app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'client') {
      return res.status(403).json({ error: 'Only clients can create applications' });
    }

    const { clientName, phone, address, problemText } = req.body;

    if (!clientName || !phone || !address || !problemText) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const [result] = await pool.execute(
      `INSERT INTO applications (clientName, phone, address, problemText, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, 'new', NOW(), NOW())`,
      [clientName, phone, address, problemText]
    );

    res.status(201).json({
      message: 'Application created successfully',
      application: {
        id: result.insertId,
        clientName,
        phone,
        address,
        problemText,
        status: 'new'
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get applications list (Dispatcher)
app.get('/api/applications', authenticateToken, async (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT * FROM applications';
    const params = [];

    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY createdAt DESC';

    const [applications] = await pool.execute(query, params);
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Assign master to application (Dispatcher)
app.put('/api/applications/:id/assign', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'master') {
      return res.status(403).json({ error: 'Only dispatchers/masters can assign' });
    }

    const { id } = req.params;
    const { masterId } = req.body;

    // Use transaction with row lock to prevent concurrent updates
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Lock the row for update
      const [applications] = await connection.execute(
        'SELECT * FROM applications WHERE id = ? FOR UPDATE',
        [id]
      );

      if (applications.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: 'Application not found' });
      }

      const application = applications[0];

      if (application.status !== 'new') {
        await connection.rollback();
        return res.status(400).json({ error: 'Application is already assigned or in progress' });
      }

      await connection.execute(
        'UPDATE applications SET assignedTo = ?, status = ?, updatedAt = NOW() WHERE id = ?',
        [masterId, 'assigned', id]
      );

      await connection.commit();

      res.json({
        message: 'Application assigned successfully',
        application: { ...application, assignedTo: masterId, status: 'assigned' }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel application (Dispatcher)
app.put('/api/applications/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'UPDATE applications SET status = ?, updatedAt = NOW() WHERE id = ?',
      ['canceled', id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Application not found' });
    }

    res.json({ message: 'Application canceled successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get master's applications
app.get('/api/master/applications', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'master') {
      return res.status(403).json({ error: 'Only masters can access this endpoint' });
    }

    const [applications] = await pool.execute(
      'SELECT * FROM applications WHERE assignedTo = ? ORDER BY createdAt DESC',
      [req.user.id]
    );

    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Take application to work (Master) - with lock
app.put('/api/applications/:id/take', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'master') {
      return res.status(403).json({ error: 'Only masters can take applications to work' });
    }

    const { id } = req.params;

    // Use transaction with row lock
    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      // Lock the row for update
      const [applications] = await connection.execute(
        'SELECT * FROM applications WHERE id = ? AND assignedTo = ? FOR UPDATE',
        [id, req.user.id]
      );

      if (applications.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: 'Application not found or not assigned to you' });
      }

      const application = applications[0];

      if (application.status !== 'assigned') {
        await connection.rollback();
        return res.status(400).json({ 
          error: `Application status is "${application.status}". Cannot take to work.`,
          currentStatus: application.status
        });
      }

      await connection.execute(
        'UPDATE applications SET status = ?, updatedAt = NOW() WHERE id = ?',
        ['in_progress', id]
      );

      await connection.commit();

      res.json({
        message: 'Application taken to work successfully',
        application: { ...application, status: 'in_progress' }
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Complete application (Master)
app.put('/api/applications/:id/complete', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'master') {
      return res.status(403).json({ error: 'Only masters can complete applications' });
    }

    const { id } = req.params;

    const [result] = await pool.execute(
      'UPDATE applications SET status = ?, updatedAt = NOW() WHERE id = ? AND assignedTo = ? AND status = ?',
      ['done', id, req.user.id, 'in_progress']
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        error: 'Application not found, not assigned to you, or not in progress' 
      });
    }

    res.json({ message: 'Application completed successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all masters (for dispatcher)
app.get('/api/masters', authenticateToken, async (req, res) => {
  try {
    const [masters] = await pool.execute(
      'SELECT id, email FROM users WHERE role = ?',
      ['master']
    );

    res.json(masters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
