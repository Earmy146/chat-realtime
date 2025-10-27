import User from '../models/User.js';

export const handleSocketConnection = (io, socket, userSocketMap) => {
  console.log('🔌 User connected:', socket.id);

  // User connects and sends their userId
  socket.on('user_connected', async (userId) => {
    try {
      // Map userId to socketId
      userSocketMap.set(userId, socket.id);
      socket.userId = userId;
      
      console.log(`👤 User ${userId} mapped to socket ${socket.id}`);
      
      // Update user online status in database
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastSeen: new Date()
      });

      // Broadcast to all users that this user is online
      io.emit('user_online', userId);

      // Send back confirmation
      socket.emit('connected', { 
        message: 'Connected successfully',
        socketId: socket.id 
      });
    } catch (error) {
      console.error('Error in user_connected:', error);
    }
  });

  // User is typing
  socket.on('typing', ({ conversationId, username }) => {
    socket.to(conversationId).emit('user_typing', { 
      conversationId, 
      username 
    });
  });

  // User stopped typing
  socket.on('stop_typing', ({ conversationId }) => {
    socket.to(conversationId).emit('user_stop_typing', { 
      conversationId 
    });
  });

  // Join conversation room
  socket.on('join_conversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`👥 User ${socket.userId} joined conversation ${conversationId}`);
  });

  // Leave conversation room
  socket.on('leave_conversation', (conversationId) => {
    socket.leave(conversationId);
    console.log(`👋 User ${socket.userId} left conversation ${conversationId}`);
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    console.log('🔌 User disconnected:', socket.id);

    if (socket.userId) {
      try {
        // Update user offline status
        await User.findByIdAndUpdate(socket.userId, {
          isOnline: false,
          lastSeen: new Date()
        });

        // Remove from map
        userSocketMap.delete(socket.userId);

        // Broadcast to all users that this user is offline
        io.emit('user_offline', socket.userId);
      } catch (error) {
        console.error('Error in disconnect:', error);
      }
    }
  });

  // Handle errors
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
};