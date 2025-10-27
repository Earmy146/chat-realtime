import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// @desc    Get messages for a conversation
// @route   GET /api/messages/:conversationId
// @access  Private
export const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;

  // Check if conversation exists and user is participant
  const conversation = await Conversation.findById(conversationId);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found'
    });
  }

  if (!conversation.hasParticipant(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this conversation'
    });
  }

  // Get messages
  const messages = await Message.find({
    conversation: conversationId,
    isDeleted: false
  })
    .populate('sender', 'username avatar')
    .sort('-createdAt')
    .skip(skip)
    .limit(limit);

  const total = await Message.countDocuments({
    conversation: conversationId,
    isDeleted: false
  });

  res.status(200).json({
    success: true,
    count: messages.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: { messages: messages.reverse() } // Reverse to show oldest first
  });
});

// @desc    Send message
// @route   POST /api/messages/:conversationId
// @access  Private
export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;
  const { content, messageType, fileUrl } = req.body;

  if (!content || content.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Message content is required'
    });
  }

  // Check conversation
  const conversation = await Conversation.findById(conversationId);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found'
    });
  }

  if (!conversation.hasParticipant(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to send message to this conversation'
    });
  }

  // Create message
  let message = await Message.create({
    conversation: conversationId,
    sender: req.user._id,
    content: content.trim(),
    messageType: messageType || 'text',
    fileUrl: fileUrl || ''
  });

  // Update conversation's last message
  conversation.lastMessage = message._id;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  // Populate message
  message = await message.populate('sender', 'username avatar');

  // Emit socket event to all participants
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');

  conversation.participants.forEach(participantId => {
    const participantIdStr = participantId.toString();
    if (participantIdStr !== req.user._id.toString()) {
      const socketId = userSocketMap.get(participantIdStr);
      if (socketId) {
        io.to(socketId).emit('new_message', {
          message,
          conversationId
        });
      }
    }
  });

  res.status(201).json({
    success: true,
    message: 'Message sent',
    data: { message }
  });
});

// @desc    Mark message as read
// @route   PUT /api/messages/:messageId/read
// @access  Private
export const markAsRead = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.messageId);

  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  // Check if user is in conversation
  const conversation = await Conversation.findById(message.conversation);
  
  if (!conversation.hasParticipant(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized'
    });
  }

  // Mark as read
  await message.markAsRead(req.user._id);

  // Emit socket event to sender
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');
  const senderSocketId = userSocketMap.get(message.sender.toString());

  if (senderSocketId) {
    io.to(senderSocketId).emit('message_read', {
      messageId: message._id,
      readBy: req.user._id
    });
  }

  res.status(200).json({
    success: true,
    message: 'Message marked as read'
  });
});

// @desc    Delete message
// @route   DELETE /api/messages/:messageId
// @access  Private
export const deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.messageId);

  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  // Only sender can delete their message
  if (message.sender.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this message'
    });
  }

  // Soft delete
  message.isDeleted = true;
  await message.save();

  // Emit socket event
  const conversation = await Conversation.findById(message.conversation);
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');

  conversation.participants.forEach(participantId => {
    const participantIdStr = participantId.toString();
    if (participantIdStr !== req.user._id.toString()) {
      const socketId = userSocketMap.get(participantIdStr);
      if (socketId) {
        io.to(socketId).emit('message_deleted', {
          messageId: message._id,
          conversationId: message.conversation
        });
      }
    }
  });

  res.status(200).json({
    success: true,
    message: 'Message deleted successfully'
  });
});