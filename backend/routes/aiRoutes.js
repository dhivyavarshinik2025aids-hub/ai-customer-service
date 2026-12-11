const express = require('express');
const aiController = require('../controllers/aiController');
const { validateChatPayload } = require('../middleware/validators');

const router = express.Router();

router.post('/chat', validateChatPayload, aiController.chatWithRag);
router.post('/suggest-reply/:ticketId', aiController.suggestTicketReply);

module.exports = router;
