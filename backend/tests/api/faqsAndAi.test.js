const request = require('supertest');

jest.mock('../../models/Ticket');
jest.mock('../../models/Faq');
jest.mock('../../services/groqService');

const Ticket = require('../../models/Ticket');
const Faq = require('../../models/Faq');
const groqService = require('../../services/groqService');
const app = require('../../app');

describe('FAQs & AI RAG API endpoints', () => {
  test('GET /api/faqs returns FAQs without raw embedding arrays', async () => {
    Faq.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: 'f1',
            question: 'How to reset password?',
            answer: 'Click Forgot Password.',
            category: 'Account',
            embedding: [0.1, 0.2],
          },
        ]),
      }),
    });

    const res = await request(app).get('/api/faqs');
    expect(res.statusCode).toBe(200);
    expect(res.body.faqs[0].hasEmbedding).toBe(true);
    expect(res.body.faqs[0].embedding).toBeUndefined();
  });

  test('POST /api/faqs creates FAQ and generates embedding when Gemini is configured', async () => {
    groqService.isGroqConfigured.mockReturnValue(true);
    groqService.generateEmbedding.mockResolvedValue({
      embedding: [0.5, 0.5],
      model: 'Xenova/all-MiniLM-L6-v2',
    });
    Faq.create.mockResolvedValue({
      _id: 'f2',
      question: 'Refund policy?',
      answer: '14-day full refund.',
      category: 'Billing',
      embedding: [0.5, 0.5],
    });

    const res = await request(app).post('/api/faqs').send({
      question: 'Refund policy?',
      answer: '14-day full refund.',
      category: 'Billing',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.faq.hasEmbedding).toBe(true);
    expect(res.body.warning).toBeNull();
  });

  test('DELETE /api/faqs/:id returns 404 when missing and 200 when deleted', async () => {
    Faq.findByIdAndDelete.mockResolvedValueOnce(null);
    const missingRes = await request(app).delete('/api/faqs/nonexistent');
    expect(missingRes.statusCode).toBe(404);

    Faq.findByIdAndDelete.mockResolvedValueOnce({ _id: 'f1' });
    const okRes = await request(app).delete('/api/faqs/f1');
    expect(okRes.statusCode).toBe(200);
  });

  test('POST /api/ai/chat returns 400 for empty question and grounded RAG response for valid question', async () => {
    const badRes = await request(app).post('/api/ai/chat').send({ question: '  ' });
    expect(badRes.statusCode).toBe(400);

    groqService.generateEmbedding.mockResolvedValue({
      embedding: [1, 0],
      model: 'Xenova/all-MiniLM-L6-v2',
    });
    Faq.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          _id: 'f1',
          question: 'Password reset',
          answer: 'Use Forgot Password link.',
          category: 'Account',
          embedding: [0.95, 0.05],
        },
      ]),
    });
    groqService.generateGroundedAnswer.mockResolvedValue(
      'Please use the Forgot Password link on the login screen.'
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .send({ question: 'How do I reset my password?' });

    expect(res.statusCode).toBe(200);
    expect(res.body.grounded).toBe(true);
    expect(res.body.references).toHaveLength(1);
    expect(res.body.answer).toContain('Forgot Password');
  });

  test('POST /api/ai/suggest-reply/:ticketId returns 404 if ticket missing and 200 when found', async () => {
    Ticket.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue(null),
    });

    const missingRes = await request(app).post('/api/ai/suggest-reply/TKT-9999');
    expect(missingRes.statusCode).toBe(404);

    Ticket.findOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: 't1',
        ticketId: 'TKT-1001',
        customerName: 'Aarav',
        subject: 'Password reset',
        description: 'Did not receive reset link',
        conversations: [],
      }),
    });
    groqService.generateEmbedding.mockResolvedValue({
      embedding: [1, 0],
      model: 'Xenova/all-MiniLM-L6-v2',
    });
    Faq.find.mockReturnValue({
      lean: jest.fn().mockResolvedValue([
        {
          _id: 'f1',
          question: 'Password reset',
          answer: 'Check spam folder or retry Forgot Password.',
          category: 'Account',
          embedding: [0.9, 0.1],
        },
      ]),
    });
    groqService.generateTicketReplySuggestion.mockResolvedValue(
      'Hi Aarav, please check your spam folder and retry Forgot Password.'
    );

    const okRes = await request(app).post('/api/ai/suggest-reply/TKT-1001');
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.ticketId).toBe('TKT-1001');
    expect(okRes.body.suggestedReply).toContain('Aarav');
  });
});
