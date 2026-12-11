jest.mock('../../models/Faq');
jest.mock('../../services/groqService');

const Faq = require('../../models/Faq');
const groqService = require('../../services/groqService');
const ragService = require('../../services/ragService');

describe('ragService unit tests', () => {
  describe('cosineSimilarity', () => {
    test('returns 1 for identical non-zero vectors', () => {
      expect(ragService.cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1, 5);
    });

    test('returns 0 for orthogonal vectors', () => {
      expect(ragService.cosineSimilarity([1, 0], [0, 1])).toBe(0);
    });

    test('returns 0 for mismatched lengths, empty arrays, or zero vectors', () => {
      expect(ragService.cosineSimilarity([1, 2], [1])).toBe(0);
      expect(ragService.cosineSimilarity([], [])).toBe(0);
      expect(ragService.cosineSimilarity([0, 0], [1, 2])).toBe(0);
      expect(ragService.cosineSimilarity(null, [1, 2])).toBe(0);
    });
  });

  describe('retrieveRelevantFaqs', () => {
    test('sorts FAQs by cosine similarity and filters below minScore', async () => {
      groqService.generateEmbedding.mockResolvedValue({
        embedding: [1, 0, 0],
        model: 'Xenova/all-MiniLM-L6-v2',
      });

      const mockFaqs = [
        { _id: '1', question: 'Low match', answer: 'A1', category: 'General', embedding: [0.1, 0.99, 0] },
        { _id: '2', question: 'Best match', answer: 'A2', category: 'Account', embedding: [0.98, 0.2, 0] },
        { _id: '3', question: 'Medium match', answer: 'A3', category: 'Billing', embedding: [0.7, 0.7, 0] },
      ];

      Faq.find.mockReturnValue({
        lean: jest.fn().mockResolvedValue(mockFaqs),
      });

      const results = await ragService.retrieveRelevantFaqs('reset password', {
        topK: 2,
        minScore: 0.45,
      });

      expect(results).toHaveLength(2);
      expect(results[0]._id).toBe('2');
      expect(results[1]._id).toBe('3');
      expect(results[0].score).toBeGreaterThan(results[1].score);
    });
  });

  describe('answerCustomerQuestion', () => {
    test('returns grounded answer and references when FAQs match', async () => {
      groqService.generateEmbedding.mockResolvedValue({
        embedding: [1, 0],
        model: 'Xenova/all-MiniLM-L6-v2',
      });
      Faq.find.mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: 'faq1',
            question: 'How do I reset my password?',
            answer: 'Click Forgot Password on the login page.',
            category: 'Account',
            embedding: [1, 0],
          },
        ]),
      });
      groqService.generateGroundedAnswer.mockResolvedValue(
        'You can reset your password by clicking Forgot Password on the login page.'
      );

      const result = await ragService.answerCustomerQuestion('How to reset password?');

      expect(result.grounded).toBe(true);
      expect(result.offerTicketCreation).toBe(false);
      expect(result.references).toHaveLength(1);
      expect(result.answer).toContain('Forgot Password');
      expect(groqService.generateGroundedAnswer).toHaveBeenCalledTimes(1);
    });

    test('offers ticket creation and avoids hallucination when no FAQ matches', async () => {
      groqService.generateEmbedding.mockResolvedValue({
        embedding: [1, 0],
        model: 'Xenova/all-MiniLM-L6-v2',
      });
      Faq.find.mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: 'faq1',
            question: 'Unrelated FAQ',
            answer: 'Shipping info',
            category: 'Shipping',
            embedding: [0, 1],
          },
        ]),
      });

      const result = await ragService.answerCustomerQuestion('Do you support Mars delivery?');

      expect(result.grounded).toBe(false);
      expect(result.offerTicketCreation).toBe(true);
      expect(result.references).toEqual([]);
      expect(groqService.generateGroundedAnswer).not.toHaveBeenCalled();
    });
  });

  describe('suggestReplyForTicket', () => {
    test('retrieves matching FAQs and returns suggested reply', async () => {
      groqService.generateEmbedding.mockResolvedValue({
        embedding: [1, 0],
        model: 'Xenova/all-MiniLM-L6-v2',
      });
      Faq.find.mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          {
            _id: 'faq2',
            question: 'Refund policy',
            answer: 'Refunds are eligible within 14 days.',
            category: 'Billing',
            embedding: [0.9, 0.1],
          },
        ]),
      });
      groqService.generateTicketReplySuggestion.mockResolvedValue(
        'Hi Maya, you are eligible for a refund within 14 days.'
      );

      const result = await ragService.suggestReplyForTicket({
        ticketId: 'TKT-1002',
        customerName: 'Maya',
        subject: 'Refund request',
        description: 'Need a refund for duplicate charge',
      });

      expect(result.grounded).toBe(true);
      expect(result.suggestedReply).toContain('Maya');
      expect(result.references).toHaveLength(1);
    });
  });
});
