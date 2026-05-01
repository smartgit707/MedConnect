import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { readCollection, writeCollection, generateId } from '../utils/db.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// @route   POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
    }

    const users = readCollection('users');
    
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ success: false, message: 'Email already taken' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = {
      _id: generateId(),
      name,
      email,
      password: hashedPassword,
      role: role || 'student',
      hostelBlock: req.body.hostelBlock || '',
      rewardPoints: 0,
      streak: 0,
      missedCount: 0,
      totalBooked: 0,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeCollection('users', users);

    const token = generateToken(newUser._id);
    
    const { password: _, ...userObj } = newUser;

    res.status(201).json({ success: true, token, user: userObj });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const users = readCollection('users');
    const user = users.find(u => u.email === email);
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    const { password: _, ...userObj } = user;

    res.status(200).json({ success: true, token, user: userObj });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/auth/me
router.get('/me', verifyToken, (req, res, next) => {
  try {
    res.status(200).json({ success: true, user: req.user });
  } catch (error) {
    next(error);
  }
});

export default router;
