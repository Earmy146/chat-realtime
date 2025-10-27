import { Server } from 'socket.io';
import { handleSocketConnection } from '../socket/socketHandler.js';

// Map để lưu userId -> socketId
const userSocketMap = new Map();

export const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    handleSocketConnection(io, socket, userSocketMap);
  });

  return { io, userSocketMap };
};

export const getReceiverSocketId = (userId) => {
  return userSocketMap.get(userId);
};