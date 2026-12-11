const { ApiError } = require('./errorHandler');

const VALID_STATUSES = ['Open', 'In Progress', 'Resolved'];
const VALID_SENDERS = ['Customer', 'Agent', 'AI'];

function validateCreateTicket(req, res, next) {
  const { customerName, customerEmail, subject, description } = req.body || {};

  if (!customerName || !String(customerName).trim()) {
    return next(new ApiError(400, 'Customer name is required'));
  }
  if (!customerEmail || !String(customerEmail).trim()) {
    return next(new ApiError(400, 'Customer email is required'));
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(String(customerEmail).trim())) {
    return next(new ApiError(400, 'Please provide a valid customer email'));
  }
  if (!subject || !String(subject).trim()) {
    return next(new ApiError(400, 'Ticket subject is required'));
  }
  if (!description || !String(description).trim()) {
    return next(new ApiError(400, 'Ticket description is required'));
  }

  return next();
}

function validateStatusUpdate(req, res, next) {
  const { status } = req.body || {};
  if (!status || !VALID_STATUSES.includes(status)) {
    return next(
      new ApiError(400, `Status must be one of: ${VALID_STATUSES.join(', ')}`)
    );
  }
  return next();
}

function validateAssignTicket(req, res, next) {
  const { assignedAgent } = req.body || {};
  if (!assignedAgent || !String(assignedAgent).trim()) {
    return next(new ApiError(400, 'Assigned agent name is required'));
  }
  return next();
}

function validateTicketMessage(req, res, next) {
  const { sender, message } = req.body || {};
  if (sender && !VALID_SENDERS.includes(sender)) {
    return next(
      new ApiError(400, `Sender must be one of: ${VALID_SENDERS.join(', ')}`)
    );
  }
  if (!message || !String(message).trim()) {
    return next(new ApiError(400, 'Message content is required'));
  }
  return next();
}

function validateFaqPayload(req, res, next) {
  const { question, answer } = req.body || {};
  if (!question || !String(question).trim()) {
    return next(new ApiError(400, 'FAQ question is required'));
  }
  if (!answer || !String(answer).trim()) {
    return next(new ApiError(400, 'FAQ answer is required'));
  }
  return next();
}

function validateChatPayload(req, res, next) {
  const { question } = req.body || {};
  if (!question || !String(question).trim()) {
    return next(new ApiError(400, 'Question is required'));
  }
  return next();
}

module.exports = {
  VALID_STATUSES,
  VALID_SENDERS,
  validateCreateTicket,
  validateStatusUpdate,
  validateAssignTicket,
  validateTicketMessage,
  validateFaqPayload,
  validateChatPayload,
};
