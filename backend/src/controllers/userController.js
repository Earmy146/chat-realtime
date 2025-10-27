import User from '../models/User.js';
import FriendRequest from '../models/FriendRequest.js';
import { asyncHandler } from '../middleware/errorHandler.js';

// @desc    Get all users (search)
// @route   GET /api/users?search=keyword
// @access  Private
export const getUsers = asyncHandler(async (req, res) => {
  const keyword = req.query.search
    ? {
        $or: [
          { username: { $regex: req.query.search, $options: 'i' } },
          { email: { $regex: req.query.search, $options: 'i' } }
        ]
      }
    : {};

  // Exclude current user from results
  const users = await User.find({ ...keyword, _id: { $ne: req.user._id } })
    .select('username email avatar bio isOnline lastSeen')
    .limit(20);

  res.status(200).json({
    success: true,
    count: users.length,
    data: { users }
  });
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('username email avatar bio isOnline lastSeen friends')
    .populate('friends', 'username avatar isOnline');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    data: { user }
  });
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const { username, bio, avatar } = req.body;

  const user = await User.findById(req.user._id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Check if username is taken by another user
  if (username && username !== user.username) {
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({
        success: false,
        message: 'Username is already taken'
      });
    }
    user.username = username;
  }

  if (bio !== undefined) user.bio = bio;
  if (avatar) user.avatar = avatar;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user }
  });
});

// @desc    Get user's friends
// @route   GET /api/users/friends
// @access  Private
export const getFriends = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('friends', 'username email avatar bio isOnline lastSeen');

  res.status(200).json({
    success: true,
    count: user.friends.length,
    data: { friends: user.friends }
  });
});
// @desc    Get suggested friends
// @route   GET /api/users/suggestions
// @access  Private
export const getSuggestedFriends = asyncHandler(async (req, res) => {
  const currentUser = await User.findById(req.user._id);
  const limit = parseInt(req.query.limit) || 10;

  // Get users who are not:
  // 1. Current user
  // 2. Already friends
  // 3. Have pending friend requests
  const friendRequests = await FriendRequest.find({
    $or: [
      { sender: req.user._id, status: 'pending' },
      { receiver: req.user._id, status: 'pending' }
    ]
  });

  const excludedUserIds = [
    req.user._id,
    ...currentUser.friends,
    ...friendRequests.map(fr => fr.sender.toString()),
    ...friendRequests.map(fr => fr.receiver.toString())
  ];

  const suggestions = await User.find({
    _id: { $nin: excludedUserIds }
  })
    .select('username email avatar bio isOnline')
    .limit(limit);

  res.status(200).json({
    success: true,
    count: suggestions.length,
    data: { suggestions }
  });
});