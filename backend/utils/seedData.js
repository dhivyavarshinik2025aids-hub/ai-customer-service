require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Faq = require('../models/Faq');
const Ticket = require('../models/Ticket');
const groqService = require('../services/groqService');

const SAMPLE_FAQS = [
  {
    question: 'How do I reset my account password?',
    answer:
      'Go to the Login page, click "Forgot Password", enter your registered email address, and follow the 6-digit verification link sent to your inbox. The reset link expires after 15 minutes.',
    category: 'Account',
    tags: ['password', 'login', 'security'],
  },
  {
    question: 'What is your refund and cancellation policy?',
    answer:
      'Monthly and annual subscriptions can be cancelled anytime from Billing Settings. Full refunds are eligible within 14 days of initial purchase or renewal if you contact support with your invoice number.',
    category: 'Billing',
    tags: ['refund', 'billing', 'subscription'],
  },
  {
    question: 'How do I export my support analytics or invoice PDFs?',
    answer:
      'Navigate to Settings > Billing History to download PDF invoices. For ticket reports, open the Dashboard and click "Export CSV" in the top-right corner.',
    category: 'Product',
    tags: ['export', 'invoice', 'reports'],
  },
  {
    question: 'Why am I getting a 401 Unauthorized API error?',
    answer:
      'A 401 error occurs when the API token is missing, expired, or lacks workspace permissions. Regenerate your API key under Settings > Developer Keys and pass it in the Authorization Bearer header.',
    category: 'Technical',
    tags: ['api', '401', 'authentication'],
  },
  {
    question: 'How long does hardware or replacement shipping take?',
    answer:
      'Standard shipping takes 3 to 5 business days domestically, while Express shipping takes 1 to 2 business days. Tracking links are emailed automatically once the order leaves our warehouse.',
    category: 'Shipping',
    tags: ['shipping', 'delivery', 'tracking'],
  },
];

const SAMPLE_TICKETS = [
  {
    ticketId: 'TKT-1001',
    customerName: 'Aarav Sharma',
    customerEmail: 'aarav.sharma@example.com',
    subject: 'Unable to reset my account password',
    description:
      'I clicked Forgot Password twice today, but I did not receive the verification link in my inbox.',
    category: 'Account',
    priority: 'High',
    status: 'Open',
    assignedAgent: 'Priya Nair',
    conversations: [
      {
        sender: 'Customer',
        message:
          'I clicked Forgot Password twice today, but I did not receive the verification link in my inbox.',
      },
    ],
    history: [
      {
        action: 'Ticket Created',
        details: 'Ticket opened by Aarav Sharma',
        updatedBy: 'Aarav Sharma',
      },
    ],
  },
  {
    ticketId: 'TKT-1002',
    customerName: 'Maya Patel',
    customerEmail: 'maya.patel@example.com',
    subject: 'Requesting refund for duplicate annual renewal charge',
    description:
      'My card was charged twice for our annual plan renewal yesterday. Invoice #INV-4092.',
    category: 'Billing',
    priority: 'Urgent',
    status: 'In Progress',
    assignedAgent: 'Rohan Verma',
    conversations: [
      {
        sender: 'Customer',
        message:
          'My card was charged twice for our annual plan renewal yesterday. Invoice #INV-4092.',
      },
      {
        sender: 'Agent',
        message:
          'Hi Maya, I am verifying invoice #INV-4092 with our billing team and will confirm your refund shortly.',
      },
    ],
    history: [
      {
        action: 'Ticket Created',
        details: 'Ticket opened by Maya Patel',
        updatedBy: 'Maya Patel',
      },
      {
        action: 'Status Updated',
        details: 'Status changed from "Open" to "In Progress"',
        updatedBy: 'Rohan Verma',
      },
    ],
  },
  {
    ticketId: 'TKT-1003',
    customerName: 'Liam Chen',
    customerEmail: 'liam.chen@example.com',
    subject: '401 Unauthorized error on webhook integration',
    description:
      'Our staging integration suddenly started returning HTTP 401 Unauthorized after rotating credentials.',
    category: 'Technical',
    priority: 'Medium',
    status: 'Resolved',
    assignedAgent: 'Ananya Rao',
    conversations: [
      {
        sender: 'Customer',
        message:
          'Our staging integration suddenly started returning HTTP 401 Unauthorized after rotating credentials.',
      },
      {
        sender: 'Agent',
        message:
          'Hi Liam, please make sure the regenerated key from Settings > Developer Keys is sent as an Authorization Bearer header.',
      },
      {
        sender: 'Customer',
        message: 'That fixed it immediately, thank you!',
      },
    ],
    history: [
      {
        action: 'Ticket Created',
        details: 'Ticket opened by Liam Chen',
        updatedBy: 'Liam Chen',
      },
      {
        action: 'Status Updated',
        details: 'Status changed from "In Progress" to "Resolved"',
        updatedBy: 'Ananya Rao',
      },
    ],
  },
];

async function seedDatabase() {
  await connectDB();

  const existingFaqs = await Faq.countDocuments();
  if (existingFaqs === 0) {
    const canEmbed = groqService.isGroqConfigured();
    for (const item of SAMPLE_FAQS) {
      let embedding = [];
      let embeddingModel = '';
      if (canEmbed) {
        const res = await groqService.generateEmbedding(`${item.question}\n${item.answer}`);
        embedding = res.embedding;
        embeddingModel = res.model;
      }
      await Faq.create({ ...item, embedding, embeddingModel });
    }
    console.log(`Seeded ${SAMPLE_FAQS.length} FAQs (embeddings generated: ${canEmbed}).`);
  } else {
    console.log(`Skipped FAQ seed (${existingFaqs} already exist).`);
  }

  const existingTickets = await Ticket.countDocuments();
  if (existingTickets === 0) {
    await Ticket.insertMany(SAMPLE_TICKETS);
    console.log(`Seeded ${SAMPLE_TICKETS.length} sample tickets.`);
  } else {
    console.log(`Skipped Ticket seed (${existingTickets} already exist).`);
  }

  await mongoose.connection.close();
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err.message);
      process.exit(1);
    });
}

module.exports = { SAMPLE_FAQS, SAMPLE_TICKETS, seedDatabase };
