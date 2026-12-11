const Faq = require('../models/Faq');
const groqService = require('../services/groqService');
const { ApiError } = require('../middleware/errorHandler');

function formatFaqResponse(faqDoc) {
  const obj = typeof faqDoc.toObject === 'function' ? faqDoc.toObject() : { ...faqDoc };
  const hasEmbedding = Array.isArray(obj.embedding) && obj.embedding.length > 0;
  delete obj.embedding;
  return {
    ...obj,
    hasEmbedding,
  };
}

async function getFaqs(req, res) {
  const { search, category } = req.query;
  const filter = {};

  if (category && category !== 'All') {
    filter.category = category;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    filter.$or = [{ question: regex }, { answer: regex }, { category: regex }];
  }

  const faqs = await Faq.find(filter).sort({ updatedAt: -1 }).lean();

  res.json({
    success: true,
    count: faqs.length,
    faqs: faqs.map(formatFaqResponse),
  });
}

async function createFaq(req, res) {
  const { question, answer, category = 'General', tags = [] } = req.body;
  const cleanQuestion = String(question).trim();
  const cleanAnswer = String(answer).trim();

  let embedding = [];
  let embeddingModel = '';
  let embeddingWarning = null;

  if (groqService.isGroqConfigured()) {
    try {
      const result = await groqService.generateEmbedding(`${cleanQuestion}\n${cleanAnswer}`);
      embedding = result.embedding;
      embeddingModel = result.model;
    } catch (err) {
      embeddingWarning = `Saved FAQ, but embedding generation failed: ${err.message}`;
    }
  } else {
    embeddingWarning = 'Saved FAQ without embedding because GROQ_API_KEY is not configured yet.';
  }

  const faq = await Faq.create({
    question: cleanQuestion,
    answer: cleanAnswer,
    category: String(category || 'General').trim(),
    tags: Array.isArray(tags) ? tags : [],
    embedding,
    embeddingModel,
  });

  res.status(201).json({
    success: true,
    faq: formatFaqResponse(faq),
    warning: embeddingWarning,
  });
}

async function updateFaq(req, res) {
  const faq = await Faq.findById(req.params.id);
  if (!faq) {
    throw new ApiError(404, 'FAQ not found');
  }

  const cleanQuestion = String(req.body.question).trim();
  const cleanAnswer = String(req.body.answer).trim();
  const contentChanged =
    cleanQuestion !== faq.question || cleanAnswer !== faq.answer;

  faq.question = cleanQuestion;
  faq.answer = cleanAnswer;
  if (req.body.category !== undefined) {
    faq.category = String(req.body.category || 'General').trim();
  }
  if (Array.isArray(req.body.tags)) {
    faq.tags = req.body.tags;
  }

  let embeddingWarning = null;
  if ((contentChanged || faq.embedding.length === 0) && groqService.isGroqConfigured()) {
    try {
      const result = await groqService.generateEmbedding(`${cleanQuestion}\n${cleanAnswer}`);
      faq.embedding = result.embedding;
      faq.embeddingModel = result.model;
    } catch (err) {
      embeddingWarning = `Updated FAQ, but embedding refresh failed: ${err.message}`;
    }
  }

  await faq.save();

  res.json({
    success: true,
    faq: formatFaqResponse(faq),
    warning: embeddingWarning,
  });
}

async function deleteFaq(req, res) {
  const faq = await Faq.findByIdAndDelete(req.params.id);
  if (!faq) {
    throw new ApiError(404, 'FAQ not found');
  }

  res.json({
    success: true,
    message: 'FAQ deleted successfully',
  });
}

async function reindexFaqs(req, res) {
  if (!groqService.isGroqConfigured()) {
    throw new ApiError(
      503,
      'Groq API is not configured. Add GROQ_API_KEY to backend/.env before indexing FAQs.'
    );
  }

  const forceAll = req.body?.force === true;
  const query = forceAll ? {} : { 'embedding.0': { $exists: false } };
  const faqs = await Faq.find(query);

  let indexedCount = 0;
  for (const faq of faqs) {
    const result = await groqService.generateEmbedding(`${faq.question}\n${faq.answer}`);
    faq.embedding = result.embedding;
    faq.embeddingModel = result.model;
    await faq.save();
    indexedCount += 1;
  }

  res.json({
    success: true,
    indexedCount,
    message: `Generated embeddings for ${indexedCount} FAQ(s).`,
  });
}

module.exports = {
  getFaqs,
  createFaq,
  updateFaq,
  deleteFaq,
  reindexFaqs,
};
