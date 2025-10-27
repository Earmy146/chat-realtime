import express from 'express';
import {
  getConversations,
  getConversationById,
  createDirectConversation,
  createGroupConversation,
  updateGroupConversation,
  addParticipant,
  removeParticipant,
  leaveGroup
} from '../controllers/conversationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getConversations);
router.post('/direct/:userId', createDirectConversation);
router.post('/group', createGroupConversation);
router.get('/:id', getConversationById);
router.put('/group/:id', updateGroupConversation);
router.put('/group/:id/add', addParticipant);
router.put('/group/:id/remove', removeParticipant);
router.put('/group/:id/leave', leaveGroup);

export default router;