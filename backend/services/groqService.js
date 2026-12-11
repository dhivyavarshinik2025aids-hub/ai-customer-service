const Groq = require('groq-sdk');
const { ApiError } = require('../middleware/errorHandler');

const DEFAULT_CHAT_MODEL = 'llama-3.3-70b-versatile';
const DEFAULT_EMBEDDING_MODEL = 'Xenova/all-MiniLM-L6-v2';

function isGroqConfigured() {
  const key = process.env.GROQ_API_KEY;
  return Boolean(key && key.trim() && key.trim() !== 'your_groq_api_key_here');
}

function getGroqClient() {
  if (!isGroqConfigured()) {
    throw new ApiError(
      503,
      'Groq API is not configured. Please add a valid GROQ_API_KEY to backend/.env.'
    );
  }
  return new Groq({ apiKey: process.env.GROQ_API_KEY.trim() });
}

function getChatModel() {
  return process.env.GROQ_CHAT_MODEL || DEFAULT_CHAT_MODEL;
}

function getEmbeddingModel() {
  return process.env.GROQ_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
}

let _pipeline = null;
async function getEmbeddingPipeline() {
  if (!_pipeline) {
    const { pipeline } = await import('@xenova/transformers');
    _pipeline = await pipeline('feature-extraction', getEmbeddingModel());
  }
  return _pipeline;
}

async function generateEmbedding(text) {
  if (!text || !String(text).trim()) {
    throw new ApiError(400, 'Text is required to generate an embedding');
  }

  const extractor = await getEmbeddingPipeline();
  const output = await extractor(String(text).trim(), { pooling: 'mean', normalize: true });
  const values = Array.from(output.data);

  if (!Array.isArray(values) || values.length === 0) {
    throw new ApiError(502, 'Embedding model did not return a valid vector');
  }

  return { embedding: values, model: getEmbeddingModel() };
}

async function generateGroundedAnswer({ question, retrievedFaqs }) {
  const client = getGroqClient();
  const model = getChatModel();

  const faqContext = retrievedFaqs
    .map(
      (faq, idx) =>
        `[FAQ ${idx + 1}] (Category: ${faq.category || 'General'})\nQ: ${faq.question}\nA: ${faq.answer}`
    )
    .join('\n\n');

  const prompt = [
    'You are a helpful, accurate customer support AI assistant.',
    'Answer the customer question using ONLY the retrieved FAQ entries below.',
    'Rules:',
    '1. Do NOT invent product features, policies, pricing, or steps not present in the FAQs.',
    '2. If the retrieved FAQs do not fully answer the question, state clearly what is missing and suggest creating a support ticket.',
    '3. Keep the answer clear, concise, and friendly.',
    '',
    'Retrieved FAQ Context:',
    faqContext,
    '',
    `Customer Question: ${question}`,
  ].join('\n');

  const response = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new ApiError(502, 'Groq did not return a response');
  }

  return text;
}

async function generateTicketReplySuggestion({ ticket, retrievedFaqs }) {
  const client = getGroqClient();
  const model = getChatModel();

  const recentConversation = (ticket.conversations || [])
    .slice(-6)
    .map((entry) => `${entry.sender}: ${entry.message}`)
    .join('\n');

  const faqContext =
    retrievedFaqs && retrievedFaqs.length > 0
      ? retrievedFaqs
          .map((faq, idx) => `[FAQ ${idx + 1}] Q: ${faq.question}\nA: ${faq.answer}`)
          .join('\n\n')
      : 'No matching FAQs were found in the knowledge base.';

  const prompt = [
    'You are assisting a human customer support agent by drafting a professional reply.',
    'Rules:',
    '1. Address the customer by name politely.',
    '2. Use ONLY factual details from the retrieved FAQs when referencing product policies or troubleshooting steps.',
    '3. If no relevant FAQ is available, acknowledge the issue and ask clear clarifying or next-step questions without inventing facts.',
    '4. Output ONLY the suggested reply text ready for the agent to review and edit.',
    '',
    `Ticket ID: ${ticket.ticketId}`,
    `Customer Name: ${ticket.customerName}`,
    `Subject: ${ticket.subject}`,
    `Category: ${ticket.category}`,
    `Priority: ${ticket.priority}`,
    `Description: ${ticket.description}`,
    '',
    'Recent Conversation:',
    recentConversation || 'No prior conversation messages.',
    '',
    'Retrieved Knowledge Base FAQs:',
    faqContext,
  ].join('\n');

  const response = await client.chat.completions.create({
    model,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = response?.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new ApiError(502, 'Groq did not return a suggested reply');
  }

  return text;
}

module.exports = {
  isGroqConfigured,
  generateEmbedding,
  generateGroundedAnswer,
  generateTicketReplySuggestion,
  getChatModel,
  getEmbeddingModel,
};
