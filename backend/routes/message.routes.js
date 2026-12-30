const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const ctrl = require('../controllers/message.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

router.use(protect);
router.get('/conversations', ctrl.listConversations);
router.post('/conversations', ctrl.createOrGetConversation);
router.get('/:conversationId', ctrl.getMessages);
router.patch('/:conversationId/read', ctrl.markConversationRead);
router.post(
  '/',
  [
    body('conversation_id').isInt({ min: 1 }).withMessage('conversation_id is required'),
    body('body').trim().isLength({ min: 1, max: 2000 }).withMessage('Message cannot be empty'),
  ],
  validate,
  ctrl.sendMessage
);

module.exports = router;
