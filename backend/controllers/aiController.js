const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const ragService = require('../services/ragService');
const { ApiError } = require('../middleware/errorHandler');

async function chatWithRag(req, res) {
  const question = String(req.body.question).trim();
  const result = await ragService.answerCustomerQuestion(question);

  res.json({
    success: true,
    ...result,
  });
}

async function suggestTicketReply(req, res) {
  const { ticketId } = req.params;
  let ticket = null;

  if (mongoose.Types.ObjectId.isValid(ticketId)) {
    ticket = await Ticket.findById(ticketId).lean();
  }
  if (!ticket) {
    ticket = await Ticket.findOne({ ticketId: String(ticketId).toUpperCase() }).lean();
  }

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const result = await ragService.suggestReplyForTicket(ticket);

  res.json({
    success: true,
    ticketId: ticket.ticketId,
    ...result,
  });
}

module.exports = {
  chatWithRag,
  suggestTicketReply,
};
