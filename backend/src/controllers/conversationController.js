import Conversation from '../models/Conversation.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// @desc    Get all conversations for current user
// @route   GET /api/conversations
// @access  Private
export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.user._id
  })
    .populate('participants', 'username avatar isOnline lastSeen')
    .populate('lastMessage')
    .populate('groupAdmin', 'username avatar')
    .sort('-lastMessageAt');

  res.status(200).json({
    success: true,
    count: conversations.length,
    data: { conversations }
  });
});

// @desc    Get conversation by ID
// @route   GET /api/conversations/:id
// @access  Private
export const getConversationById = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('participants', 'username avatar isOnline lastSeen')
    .populate('lastMessage')
    .populate('groupAdmin', 'username avatar');

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found'
    });
  }

  // Check if user is participant
  if (!conversation.hasParticipant(req.user._id)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to access this conversation'
    });
  }

  res.status(200).json({
    success: true,
    data: { conversation }
  });
});

// @desc    Create or get one-on-one conversation
// @route   POST /api/conversations/direct/:userId
// @access  Private
export const createDirectConversation = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  // Check if user exists
  const otherUser = await User.findById(userId);
  if (!otherUser) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Check if conversation already exists
  let conversation = await Conversation.findOne({
    isGroupChat: false,
    participants: { $all: [req.user._id, userId], $size: 2 }
  })
    .populate('participants', 'username avatar isOnline lastSeen')
    .populate('lastMessage');

  if (conversation) {
    return res.status(200).json({
      success: true,
      message: 'Conversation already exists',
      data: { conversation }
    });
  }

  // Create new conversation
  conversation = await Conversation.create({
    participants: [req.user._id, userId],
    isGroupChat: false
  });

  conversation = await conversation.populate('participants', 'username avatar isOnline lastSeen');

  res.status(201).json({
    success: true,
    message: 'Conversation created',
    data: { conversation }
  });
});

// @desc    Create group conversation
// @route   POST /api/conversations/group
// @access  Private
export const createGroupConversation = asyncHandler(async (req, res) => {
  const { groupName, participants, groupAvatar } = req.body;

  if (!groupName || !participants || participants.length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Group name and at least 2 participants are required'
    });
  }

  // Add creator to participants
  const allParticipants = [...new Set([req.user._id.toString(), ...participants])];

  // Create group conversation
  let conversation = await Conversation.create({
    participants: allParticipants,
    isGroupChat: true,
    groupName,
    groupAvatar: groupAvatar || '',
    groupAdmin: req.user._id
  });

  conversation = await conversation
    .populate('participants', 'username avatar isOnline lastSeen')
    .populate('groupAdmin', 'username avatar');

  // Emit socket event to all participants
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');

  allParticipants.forEach(participantId => {
    if (participantId !== req.user._id.toString()) {
      const socketId = userSocketMap.get(participantId);
      if (socketId) {
        io.to(socketId).emit('new_group_created', { conversation });
      }
    }
  });

  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: { conversation }
  });
});

// @desc    Update group conversation
// @route   PUT /api/conversations/group/:id
// @access  Private (Admin only)
export const updateGroupConversation = asyncHandler(async (req, res) => {
  const { groupName, groupAvatar } = req.body;

  const conversation = await Conversation.findById(req.params.id);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: 'Conversation not found'
    });
  }

  if (!conversation.isGroupChat) {
    return res.status(400).json({
      success: false,
      message: 'This is not a group conversation'
    });
  }

  // Check if user is admin
  if (conversation.groupAdmin.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Only group admin can update group details'
    });
  }

  if (groupName) conversation.groupName = groupName;
  if (groupAvatar) conversation.groupAvatar = groupAvatar;

  await conversation.save();
  await conversation.populate('participants', 'username avatar isOnline lastSeen');

  res.status(200).json({
    success: true,
    message: 'Group updated successfully',
    data: { conversation }
  });
});

// @desc    Add participant to group
// @route   PUT /api/conversations/group/:id/add
// @access  Private (Admin only)
export const addParticipant = asyncHandler(async (req, res) => {
  const { userId } = req.body;

  const conversation = await Conversation.findById(req.params.id);

  if (!conversation || !conversation.isGroupChat) {
    return res.status(404).json({
      success: false,
      message: 'Group conversation not found'
    });
  }

  // Check if user is admin
  if (conversation.groupAdmin.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Only group admin can add participants'
    });
  }

  // Check if user already in group
  if (conversation.participants.includes(userId)) {
    return res.status(400).json({
      success: false,
      message: 'User is already in the group'
    });
  }

  conversation.participants.push(userId);
  await conversation.save();
  await conversation.populate('participants', 'username avatar isOnline lastSeen');

  // Emit socket event
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');
  const socketId = userSocketMap.get(userId);

  if (socketId) {
    io.to(socketId).emit('added_to_group', { conversation });
  }

  res.status(200).json({
    success: true,
    message: 'Participant added successfully',
    data: { conversation }
  });
});

// @desc    Remove participant from group
// @route   PUT /api/conversations/group/:id/remove
// @access  Private (Admin only)
export const removeParticipant = asyncHandler(async (req, res) => {
  const { userId } = req.body;

  const conversation = await Conversation.findById(req.params.id);

  if (!conversation || !conversation.isGroupChat) {
    return res.status(404).json({
      success: false,
      message: 'Group conversation not found'
    });
  }

  // Check if user is admin
  if (conversation.groupAdmin.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Only group admin can remove participants'
    });
  }

  // Cannot remove admin
  if (userId === conversation.groupAdmin.toString()) {
    return res.status(400).json({
      success: false,
      message: 'Cannot remove group admin'
    });
  }

  conversation.participants = conversation.participants.filter(
    p => p.toString() !== userId
  );

  await conversation.save();

  res.status(200).json({
    success: true,
    message: 'Participant removed successfully',
    data: { conversation }
  });
});

// @desc    Leave group conversation
// @route   PUT /api/conversations/group/:id/leave
// @access  Private
export const leaveGroup = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);

  if (!conversation || !conversation.isGroupChat) {
    return res.status(404).json({
      success: false,
      message: 'Group conversation not found'
    });
  }

  // Admin cannot leave (must transfer admin first)
  if (conversation.groupAdmin.toString() === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'Group admin must transfer admin rights before leaving'
    });
  }

  conversation.participants = conversation.participants.filter(
    p => p.toString() !== req.user._id.toString()
  );

  await conversation.save();

  res.status(200).json({
    success: true,
    message: 'Left group successfully'
  });
});