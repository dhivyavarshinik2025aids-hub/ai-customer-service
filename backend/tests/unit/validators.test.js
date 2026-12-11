const {
  validateCreateTicket,
  validateStatusUpdate,
  validateAssignTicket,
  validateFaqPayload,
  validateChatPayload,
} = require('../../middleware/validators');

describe('Request validator middleware', () => {
  const createMockNext = () => jest.fn();

  test('validateCreateTicket rejects invalid email and passes valid payload', () => {
    const nextBad = createMockNext();
    validateCreateTicket(
      {
        body: {
          customerName: 'Aarav',
          customerEmail: 'not-an-email',
          subject: 'Help',
          description: 'Need assistance',
        },
      },
      {},
      nextBad
    );
    expect(nextBad.mock.calls[0][0].statusCode).toBe(400);

    const nextGood = createMockNext();
    validateCreateTicket(
      {
        body: {
          customerName: 'Aarav',
          customerEmail: 'aarav@example.com',
          subject: 'Help',
          description: 'Need assistance',
        },
      },
      {},
      nextGood
    );
    expect(nextGood).toHaveBeenCalledWith();
  });

  test('validateStatusUpdate enforces Open, In Progress, Resolved', () => {
    const nextBad = createMockNext();
    validateStatusUpdate({ body: { status: 'Closed' } }, {}, nextBad);
    expect(nextBad.mock.calls[0][0].statusCode).toBe(400);

    const nextGood = createMockNext();
    validateStatusUpdate({ body: { status: 'In Progress' } }, {}, nextGood);
    expect(nextGood).toHaveBeenCalledWith();
  });

  test('validateAssignTicket requires assignedAgent', () => {
    const nextBad = createMockNext();
    validateAssignTicket({ body: { assignedAgent: '   ' } }, {}, nextBad);
    expect(nextBad.mock.calls[0][0].statusCode).toBe(400);

    const nextGood = createMockNext();
    validateAssignTicket({ body: { assignedAgent: 'Priya Nair' } }, {}, nextGood);
    expect(nextGood).toHaveBeenCalledWith();
  });

  test('validateFaqPayload and validateChatPayload reject blank values', () => {
    const nextFaq = createMockNext();
    validateFaqPayload({ body: { question: 'Q', answer: '' } }, {}, nextFaq);
    expect(nextFaq.mock.calls[0][0].statusCode).toBe(400);

    const nextChat = createMockNext();
    validateChatPayload({ body: { question: '' } }, {}, nextChat);
    expect(nextChat.mock.calls[0][0].statusCode).toBe(400);
  });
});
