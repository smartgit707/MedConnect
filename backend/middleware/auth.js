import jwt from 'jsonwebtoken';
import { readCollection } from '../utils/db.js';

export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const users = readCollection('users');
    const user = users.find(u => u._id === decoded.id);
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }

    const { password, ...userWithoutPassword } = user;
    req.user = userWithoutPassword;
    next();
  } catch (error) {
    console.error('verifyToken Error:', error);
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({ success: false, message: 'User role is not authorized' });
  }
};
