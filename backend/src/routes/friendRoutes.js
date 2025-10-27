import express from 'express';
import {
  sendFriendRequest,
  getFriendRequests,
  getSentRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  removeFriend
} from '../controllers/friendController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/requests', getFriendRequests);
router.get('/requests/sent', getSentRequests);
router.post('/request/:userId', sendFriendRequest);
router.put('/accept/:requestId', acceptFriendRequest);
router.put('/reject/:requestId', rejectFriendRequest);
router.delete('/:userId', removeFriend);

export default router;