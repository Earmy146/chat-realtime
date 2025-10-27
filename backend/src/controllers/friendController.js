import FriendRequest from '../models/FriendRequest.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// @desc    Send friend request
// @route   POST /api/friends/request/:userId
// @access  Private
export const sendFriendRequest = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  // Check if trying to add self
  if (userId === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'You cannot send friend request to yourself'
    });
  }

  // Check if receiver exists
  const receiver = await User.findById(userId);
  if (!receiver) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Check if already friends
  const sender = await User.findById(req.user._id);
  if (sender.friends.includes(userId)) {
    return res.status(400).json({
      success: false,
      message: 'You are already friends'
    });
  }

  // Check if request already exists
  const existingRequest = await FriendRequest.findOne({
    $or: [
      { sender: req.user._id, receiver: userId, status: 'pending' },
      { sender: userId, receiver: req.user._id, status: 'pending' }
    ]
  });

  if (existingRequest) {
    return res.status(400).json({
      success: false,
      message: 'Friend request already exists'
    });
  }

  // Create friend request
  const friendRequest = await FriendRequest.create({
    sender: req.user._id,
    receiver: userId
  });

  await friendRequest.populate('sender', 'username avatar');
  await friendRequest.populate('receiver', 'username avatar');

  // Emit socket event to receiver (sẽ implement sau)
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');
  const receiverSocketId = userSocketMap.get(userId);

  if (receiverSocketId) {
    io.to(receiverSocketId).emit('friend_request_received', {
      friendRequest
    });
  }

  res.status(201).json({
    success: true,
    message: 'Friend request sent',
    data: { friendRequest }
  });
});

// @desc    Get pending friend requests
// @route   GET /api/friends/requests
// @access  Private
export const getFriendRequests = asyncHandler(async (req, res) => {
  const requests = await FriendRequest.find({
    receiver: req.user._id,
    status: 'pending'
  })
    .populate('sender', 'username email avatar bio')
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    count: requests.length,
    data: { requests }
  });
});

// @desc    Get sent friend requests
// @route   GET /api/friends/requests/sent
// @access  Private
export const getSentRequests = asyncHandler(async (req, res) => {
  const requests = await FriendRequest.find({
    sender: req.user._id,
    status: 'pending'
  })
    .populate('receiver', 'username email avatar bio')
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    count: requests.length,
    data: { requests }
  });
});

// @desc    Accept friend request
// @route   PUT /api/friends/accept/:requestId
// @access  Private
export const acceptFriendRequest = asyncHandler(async (req, res) => {
  const friendRequest = await FriendRequest.findById(req.params.requestId);

  if (!friendRequest) {
    return res.status(404).json({
      success: false,
      message: 'Friend request not found'
    });
  }

  // Check if user is the receiver
  if (friendRequest.receiver.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to accept this request'
    });
  }

  if (friendRequest.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'This request has already been processed'
    });
  }

  // Update friend request status
  friendRequest.status = 'accepted';
  await friendRequest.save();

  // Add to friends list for both users
  await User.findByIdAndUpdate(friendRequest.sender, {
    $addToSet: { friends: friendRequest.receiver }
  });

  await User.findByIdAndUpdate(friendRequest.receiver, {
    $addToSet: { friends: friendRequest.sender }
  });

  await friendRequest.populate('sender', 'username avatar');
  await friendRequest.populate('receiver', 'username avatar');

  // Emit socket event to sender
  const io = req.app.get('io');
  const userSocketMap = req.app.get('userSocketMap');
  const senderSocketId = userSocketMap.get(friendRequest.sender._id.toString());

  if (senderSocketId) {
    io.to(senderSocketId).emit('friend_request_accepted', {
      friendRequest,
      newFriend: friendRequest.receiver
    });
  }

  res.status(200).json({
    success: true,
    message: 'Friend request accepted',
    data: { friendRequest }
  });
});

// @desc    Reject friend request
// @route   PUT /api/friends/reject/:requestId
// @access  Private
export const rejectFriendRequest = asyncHandler(async (req, res) => {
  const friendRequest = await FriendRequest.findById(req.params.requestId);

  if (!friendRequest) {
    return res.status(404).json({
      success: false,
      message: 'Friend request not found'
    });
  }

  // Check if user is the receiver
  if (friendRequest.receiver.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to reject this request'
    });
  }

  friendRequest.status = 'rejected';
  await friendRequest.save();

  res.status(200).json({
    success: true,
    message: 'Friend request rejected'
  });
});

// @desc    Remove friend
// @route   DELETE /api/friends/:userId
// @access  Private
export const removeFriend = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  // Remove from both users' friends list
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { friends: userId }
  });

  await User.findByIdAndUpdate(userId, {
    $pull: { friends: req.user._id }
  });

  res.status(200).json({
    success: true,
    message: 'Friend removed successfully'
  });
});