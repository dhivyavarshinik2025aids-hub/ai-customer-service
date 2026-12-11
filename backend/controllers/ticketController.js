const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const { ApiError } = require('../middleware/errorHandler');

async function findTicketByIdentifier(identifier) {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byObjectId = await Ticket.findById(identifier);
    if (byObjectId) {
      return byObjectId;
    }
  }
  return Ticket.findOne({ ticketId: String(identifier).toUpperCase() });
}

async function getTicketStats(req, res) {
  const [total, open, inProgress, resolved, priorityGroups, categoryGroups, recentTickets] =
    await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: 'Open' }),
      Ticket.countDocuments({ status: 'In Progress' }),
      Ticket.countDocuments({ status: 'Resolved' }),
      Ticket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Ticket.find().sort({ updatedAt: -1 }).limit(5).lean(),
    ]);

  const byPriority = {};
  for (const item of priorityGroups) {
    byPriority[item._id || 'Medium'] = item.count;
  }

  const byCategory = {};
  for (const item of categoryGroups) {
    byCategory[item._id || 'General'] = item.count;
  }

  res.json({
    success: true,
    stats: {
      total,
      open,
      inProgress,
      resolved,
      byPriority,
      byCategory,
      recentTickets,
    },
  });
}

async function getTickets(req, res) {
  const { search, status, assignedAgent, priority } = req.query;
  const filter = {};

  if (status && status !== 'All') {
    filter.status = status;
  }
  if (assignedAgent && assignedAgent !== 'All') {
    filter.assignedAgent = assignedAgent;
  }
  if (priority && priority !== 'All') {
    filter.priority = priority;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [
      { ticketId: regex },
      { customerName: regex },
      { customerEmail: regex },
      { subject: regex },
      { description: regex },
      { 'conversations.message': regex },
    ];
  }

  const tickets = await Ticket.find(filter).sort({ updatedAt: -1 }).lean();

  res.json({
    success: true,
    count: tickets.length,
    tickets,
  });
}

async function getTicketById(req, res) {
  const ticket = await findTicketByIdentifier(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }
  res.json({
    success: true,
    ticket,
  });
}

async function createTicket(req, res) {
  const {
    customerName,
    customerEmail,
    subject,
    description,
    category = 'General',
    priority = 'Medium',
    assignedAgent = 'Unassigned',
  } = req.body;

  const ticket = await Ticket.create({
    customerName: String(customerName).trim(),
    customerEmail: String(customerEmail).trim(),
    subject: String(subject).trim(),
    description: String(description).trim(),
    category,
    priority,
    status: 'Open',
    assignedAgent: String(assignedAgent || 'Unassigned').trim(),
    conversations: [
      {
        sender: 'Customer',
        message: String(description).trim(),
      },
    ],
    history: [
      {
        action: 'Ticket Created',
        details: `Ticket opened by ${String(customerName).trim()}`,
        updatedBy: String(customerName).trim(),
      },
    ],
  });

  res.status(201).json({
    success: true,
    ticket,
  });
}

async function updateTicket(req, res) {
  const ticket = await findTicketByIdentifier(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const editableFields = [
    'customerName',
    'customerEmail',
    'subject',
    'description',
    'category',
    'priority',
    'assignedAgent',
    'status',
  ];

  const changedFields = [];
  for (const field of editableFields) {
    if (req.body[field] !== undefined && req.body[field] !== ticket[field]) {
      ticket[field] = req.body[field];
      changedFields.push(field);
    }
  }

  if (changedFields.length > 0) {
    ticket.history.push({
      action: 'Ticket Updated',
      details: `Updated fields: ${changedFields.join(', ')}`,
      updatedBy: req.body.updatedBy || 'Support Agent',
    });
  }

  await ticket.save();

  res.json({
    success: true,
    ticket,
  });
}

async function assignTicket(req, res) {
  const ticket = await findTicketByIdentifier(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const previousAgent = ticket.assignedAgent;
  const nextAgent = String(req.body.assignedAgent).trim();

  ticket.assignedAgent = nextAgent;
  ticket.history.push({
    action: 'Agent Assigned',
    details: `Assigned from "${previousAgent}" to "${nextAgent}"`,
    updatedBy: req.body.updatedBy || 'Supervisor',
  });

  await ticket.save();

  res.json({
    success: true,
    ticket,
  });
}

async function updateTicketStatus(req, res) {
  const ticket = await findTicketByIdentifier(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const previousStatus = ticket.status;
  const nextStatus = req.body.status;

  ticket.status = nextStatus;
  ticket.history.push({
    action: 'Status Updated',
    details: `Status changed from "${previousStatus}" to "${nextStatus}"`,
    updatedBy: req.body.updatedBy || 'Support Agent',
  });

  await ticket.save();

  res.json({
    success: true,
    ticket,
  });
}

async function addTicketMessage(req, res) {
  const ticket = await findTicketByIdentifier(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  const sender = req.body.sender || 'Agent';
  const message = String(req.body.message).trim();

  ticket.conversations.push({
    sender,
    message,
  });

  ticket.history.push({
    action: 'Reply Added',
    details: `${sender} added a message to the conversation`,
    updatedBy: req.body.updatedBy || sender,
  });

  if (sender === 'Agent' && ticket.status === 'Open') {
    ticket.status = 'In Progress';
    ticket.history.push({
      action: 'Status Updated',
      details: 'Status automatically moved to "In Progress" after agent reply',
      updatedBy: 'System',
    });
  }

  await ticket.save();

  res.status(201).json({
    success: true,
    ticket,
  });
}

async function deleteTicket(req, res) {
  const ticket = await findTicketByIdentifier(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found');
  }

  await ticket.deleteOne();

  res.json({
    success: true,
    message: 'Ticket deleted successfully',
  });
}

module.exports = {
  getTicketStats,
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  assignTicket,
  updateTicketStatus,
  addTicketMessage,
  deleteTicket,
};
