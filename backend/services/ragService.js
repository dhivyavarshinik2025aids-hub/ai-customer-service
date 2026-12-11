const Faq = require('../models/Faq');
const groqService = require('./groqService');

const DEFAULT_MIN_SCORE = 0.45;
const DEFAULT_TOP_K = 3;

/**
 * Compute cosine similarity between two numeric vectors.
 * Returns a score in [-1, 1], or 0 for empty/invalid/mismatched vectors.
 */
function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB)) {
    return 0;
  }
  if (vecA.length === 0 || vecB.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    const a = Number(vecA[i]) || 0;
    const b = Number(vecB[i]) || 0;
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) {
    return 0;
  }

  return dotProduct / denominator;
}

/**
 * Retrieve the most relevant FAQs from MongoDB using Gemini embeddings and cosine similarity.
 */
async function retrieveRelevantFaqs(
  query,
  { topK = DEFAULT_TOP_K, minScore = DEFAULT_MIN_SCORE } = {}
) {
  const { embedding: queryEmbedding } = await groqService.generateEmbedding(query);

  const faqsWithEmbeddings = await Faq.find({
    'embedding.0': { $exists: true },
  }).lean();

  if (!faqsWithEmbeddings || faqsWithEmbeddings.length === 0) {
    return [];
  }

  const scored = faqsWithEmbeddings
    .map((faq) => ({
      _id: faq._id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      score: Number(cosineSimilarity(queryEmbedding, faq.embedding).toFixed(4)),
    }))
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored;
}

/**
 * Answer a customer question using RAG:
 * 1. Embed customer question via Gemini
 * 2. Retrieve relevant FAQs via cosine similarity
 * 3. Generate grounded answer via Gemini (or offer ticket creation if no relevant FAQ exists)
 */
async function answerCustomerQuestion(question) {
  const retrievedFaqs = await retrieveRelevantFaqs(question, {
    topK: DEFAULT_TOP_K,
    minScore: DEFAULT_MIN_SCORE,
  });

  if (retrievedFaqs.length === 0) {
    return {
      answer:
        "I couldn't find relevant information in our product knowledge base to answer your question accurately. Please create a support ticket so one of our support agents can help you.",
      references: [],
      grounded: false,
      offerTicketCreation: true,
    };
  }

  const answer = await groqService.generateGroundedAnswer({
    question,
    retrievedFaqs,
  });

  return {
    answer,
    references: retrievedFaqs.map((faq) => ({
      id: faq._id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      score: faq.score,
    })),
    grounded: true,
    offerTicketCreation: false,
  };
}

/**
 * Generate a grounded suggested reply for a support ticket.
 */
async function suggestReplyForTicket(ticket) {
  const queryText = `${ticket.subject || ''}\n${ticket.description || ''}`.trim();

  const retrievedFaqs = await retrieveRelevantFaqs(queryText, {
    topK: DEFAULT_TOP_K,
    minScore: 0.35,
  });

  const suggestedReply = await groqService.generateTicketReplySuggestion({
    ticket,
    retrievedFaqs,
  });

  return {
    suggestedReply,
    references: retrievedFaqs.map((faq) => ({
      id: faq._id,
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      score: faq.score,
    })),
    grounded: retrievedFaqs.length > 0,
  };
}

module.exports = {
  cosineSimilarity,
  retrieveRelevantFaqs,
  answerCustomerQuestion,
  suggestReplyForTicket,
};
