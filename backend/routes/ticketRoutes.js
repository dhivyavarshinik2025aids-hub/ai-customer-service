const express = require('express');
const ticketController = require('../controllers/ticketController');
const {
  validateCreateTicket,
  validateStatusUpdate,
  validateAssignTicket,
  validateTicketMessage,
} = require('../middleware/validators');

const router = express.Router();

router.get('/stats', ticketController.getTicketStats);
router.get('/', ticketController.getTickets);
router.post('/', validateCreateTicket, ticketController.createTicket);
router.get('/:id', ticketController.getTicketById);
router.put('/:id', ticketController.updateTicket);
router.patch('/:id/assign', validateAssignTicket, ticketController.assignTicket);
router.patch('/:id/status', validateStatusUpdate, ticketController.updateTicketStatus);
router.post('/:id/messages', validateTicketMessage, ticketController.addTicketMessage);
router.delete('/:id', ticketController.deleteTicket);

module.exports = router;
