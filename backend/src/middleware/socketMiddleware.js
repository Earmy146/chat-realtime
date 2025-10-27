import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Middleware để authenticate socket connection
export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    // Attach user to socket
    socket.user = user;
    
    next();
  } catch (error) {
    return next(new Error('Authentication error: Invalid token'));
  }
};

// Middleware để log socket events (optional, for debugging)
export const socketLogger = (socket, next) => {
  console.log(`🔌 Socket ${socket.id} attempting to connect`);
  
  socket.onAny((eventName, ...args) => {
    console.log(`📡 Event "${eventName}" from socket ${socket.id}`);
  });

  next();
};