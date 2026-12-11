const request = require('supertest');

jest.mock('../../models/Ticket');
jest.mock('../../models/Faq');
jest.mock('../../services/geminiService');

const Ticket = require('../../models/Ticket');
const app = require('../../app');

describe('Tickets & Health API endpoints', () => {
  test('GET /api/health returns service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });

  test('GET /api/tickets/stats returns aggregated counts', async () => {
    Ticket.countDocuments
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(3);
    Ticket.aggregate
      .mockResolvedValueOnce([{ _id: 'High', count: 4 }])
      .mockResolvedValueOnce([{ _id: 'Billing', count: 5 }]);
    Ticket.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([{ _id: '1', ticketId: 'TKT-1001' }]),
        }),
      }),
    });

    const res = await request(app).get('/api/tickets/stats');
    expect(res.statusCode).toBe(200);
    expect(res.body.stats).toMatchObject({
      total: 10,
      open: 4,
      inProgress: 3,
      resolved: 3,
    });
  });

  test('GET /api/tickets filters by status and search', async () => {
    Ticket.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { _id: '1', ticketId: 'TKT-1001', customerName: 'Aarav', status: 'Open' },
        ]),
      }),
    });

    const res = await request(app).get('/api/tickets?status=Open&search=Aarav');
    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.tickets[0].ticketId).toBe('TKT-1001');
  });

  test('POST /api/tickets validates input and creates a ticket', async () => {
    const badRes = await request(app).post('/api/tickets').send({
      customerName: 'Aarav',
    });
    expect(badRes.statusCode).toBe(400);

    Ticket.create.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      ticketId: 'TKT-ABC12',
      customerName: 'Aarav',
      customerEmail: 'aarav@example.com',
      subject: 'Login issue',
      description: 'Cannot sign in',
      status: 'Open',
    });

    const goodRes = await request(app).post('/api/tickets').send({
      customerName: 'Aarav',
      customerEmail: 'aarav@example.com',
      subject: 'Login issue',
      description: 'Cannot sign in',
    });

    expect(goodRes.statusCode).toBe(201);
    expect(goodRes.body.ticket.ticketId).toBe('TKT-ABC12');
  });

  test('PATCH /api/tickets/:id/status updates ticket status and records history', async () => {
    const mockTicketDoc = {
      _id: '507f1f77bcf86cd799439011',
      ticketId: 'TKT-1001',
      status: 'Open',
      history: [],
      save: jest.fn().mockResolvedValue(true),
    };
    Ticket.findById.mockResolvedValue(mockTicketDoc);

    const badRes = await request(app)
      .patch('/api/tickets/507f1f77bcf86cd799439011/status')
      .send({ status: 'Invalid' });
    expect(badRes.statusCode).toBe(400);

    const goodRes = await request(app)
      .patch('/api/tickets/507f1f77bcf86cd799439011/status')
      .send({ status: 'Resolved' });
    expect(goodRes.statusCode).toBe(200);
    expect(mockTicketDoc.status).toBe('Resolved');
    expect(mockTicketDoc.history).toHaveLength(1);
    expect(mockTicketDoc.save).toHaveBeenCalled();
  });

  test('PATCH /api/tickets/:id/assign assigns an agent', async () => {
    const mockTicketDoc = {
      _id: '507f1f77bcf86cd799439011',
      ticketId: 'TKT-1001',
      assignedAgent: 'Unassigned',
      history: [],
      save: jest.fn().mockResolvedValue(true),
    };
    Ticket.findById.mockResolvedValue(mockTicketDoc);

    const res = await request(app)
      .patch('/api/tickets/507f1f77bcf86cd799439011/assign')
      .send({ assignedAgent: 'Priya Nair' });

    expect(res.statusCode).toBe(200);
    expect(mockTicketDoc.assignedAgent).toBe('Priya Nair');
  });

  test('POST /api/tickets/:id/messages adds message and moves Open -> In Progress for Agent', async () => {
    const mockTicketDoc = {
      _id: '507f1f77bcf86cd799439011',
      ticketId: 'TKT-1001',
      status: 'Open',
      conversations: [],
      history: [],
      save: jest.fn().mockResolvedValue(true),
    };
    Ticket.findById.mockResolvedValue(mockTicketDoc);

    const res = await request(app)
      .post('/api/tickets/507f1f77bcf86cd799439011/messages')
      .send({ sender: 'Agent', message: 'We are looking into this now.' });

    expect(res.statusCode).toBe(201);
    expect(mockTicketDoc.conversations).toHaveLength(1);
    expect(mockTicketDoc.status).toBe('In Progress');
  });

  test('DELETE /api/tickets/:id deletes an existing ticket', async () => {
    const mockTicketDoc = {
      _id: '507f1f77bcf86cd799439011',
      deleteOne: jest.fn().mockResolvedValue(true),
    };
    Ticket.findById.mockResolvedValue(mockTicketDoc);

    const res = await request(app).delete('/api/tickets/507f1f77bcf86cd799439011');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
