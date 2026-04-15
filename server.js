const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory user storage (replace with database in production)
const users = [];

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'hypnotic-secret-change-in-production';

// Storage configuration
const STORAGE_PROVIDER = process.env.STORAGE_PROVIDER || 'local'; // local, b2, r2
const B2_KEY_ID = process.env.B2_KEY_ID;
const B2_APPLICATION_KEY = process.env.B2_APPLICATION_KEY;
const B2_BUCKET_NAME = process.env.B2_BUCKET_NAME;
const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;

// Routes
app.get('/', (req, res) => {
  res.json({ 
    message: 'Hypnotic World API', 
    status: 'running',
    endpoints: {
      health: '/health',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      profile: 'GET /api/auth/profile (requires token)'
    }
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// Register endpoint
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, first_name, last_name } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    
    // Check if user exists
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const user = {
      id: users.length + 1,
      email,
      first_name: first_name || name?.split(' ')[0] || email.split('@')[0],
      last_name: last_name || name?.split(' ').slice(1).join(' ') || '',
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };
    
    users.push(user);
    
    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        created_at: user.createdAt
      },
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    
    // Find user
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Check password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        created_at: user.createdAt
      },
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Protected route - Get profile
app.get('/api/auth/profile', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        created_at: user.createdAt
      }
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Image Upload Routes
app.post('/api/images/upload-url', (req, res) => {
  try {
    const { filename, contentType } = req.body;
    
    if (!filename || !contentType) {
      return res.status(400).json({ error: 'Filename and contentType required' });
    }
    
    const key = `general/${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    
    if (STORAGE_PROVIDER === 'local') {
      // Local storage - return placeholder
      return res.json({
        uploadUrl: '/api/images/upload-direct',
        method: 'POST',
        publicUrl: `https://via.placeholder.com/400x300?text=${key}`,
        key: key
      });
    }
    
    // For B2/R2, would generate presigned URLs here
    res.json({
      uploadUrl: '/api/images/upload-direct',
      method: 'POST',
      publicUrl: `https://via.placeholder.com/400x300?text=${key}`,
      key: key,
      message: 'Configure B2_KEY_ID or R2_ACCESS_KEY_ID for real storage'
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate upload URL' });
  }
});

app.post('/api/images/upload-direct', (req, res) => {
  try {
    const { key, contentType } = req.body;
    
    // For local storage, just return success with placeholder
    const publicUrl = `https://via.placeholder.com/400x300?text=${key || 'uploaded'}`;
    
    res.json({
      success: true,
      publicUrl: publicUrl,
      key: key || `general/${Date.now()}`
    });
  } catch (error) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

app.post('/api/images/confirm', (req, res) => {
  try {
    const { key } = req.body;
    
    if (!key) {
      return res.status(400).json({ error: 'Key required' });
    }
    
    res.json({
      success: true,
      publicUrl: `https://via.placeholder.com/400x300?text=${key}`,
      message: 'Image upload confirmed'
    });
  } catch (error) {
    res.status(500).json({ error: 'Confirmation failed' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Hypnotic World server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API docs: http://localhost:${PORT}/`);
});

