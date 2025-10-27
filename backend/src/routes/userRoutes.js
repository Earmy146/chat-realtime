import express from 'express';
import { getUsers, getUserById, updateProfile, getFriends ,getSuggestedFriends} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getUsers);
router.get('/friends', getFriends);
router.get('/suggestions', getSuggestedFriends);  // Thêm dòng này
router.put('/profile', updateProfile);
router.get('/:id', getUserById);

export default router;