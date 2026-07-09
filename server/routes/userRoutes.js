const express = require('express');
const router = express.Router();
const {
  updateProfile,
  getAddresses,
  addAddress,
  deleteAddress,
  getNotifications,
  markNotificationsRead,
  aiChatAssistant,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// Public route
router.post('/chat', aiChatAssistant);

// Protected routes
router.use(protect);

router.put('/profile', updateProfile);

router
  .route('/addresses')
  .get(getAddresses)
  .post(addAddress);

router.delete('/addresses/:addressId', deleteAddress);

router.get('/notifications', getNotifications);
router.put('/notifications/read', markNotificationsRead);

module.exports = router;
