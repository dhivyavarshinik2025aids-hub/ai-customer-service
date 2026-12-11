# System Architecture & Data Flow

## 1. High-Level Architecture

```
React + Vite Frontend (frontend/)
  ├── Dashboard (Stats & Charts)
  ├── Tickets & Search (Create, Filter, Assign, Status, History)
  ├── Knowledge Base (CRUD FAQs + Embedding Status)
  └── AI Support Chatbot (RAG Q&A + Ticket Fallback)
          │
          │  REST API over HTTPS (Axios)
          ▼
Node.js + Express Backend (backend/)
  ├── Routes & Validation Middleware
  ├── Controllers (Tickets, FAQs, AI)
  └── Services
        ├── geminiService.js (@google/genai)
        └── ragService.js (Cosine Similarity Retrieval)
          │                         │
          ▼                         ▼
   MongoDB Atlas              Google Gemini API
  (Tickets & FAQs           (text-embedding-004 &
   with Embeddings)          gemini-2.5-flash)
```

## 2. RAG Pipeline Flow

1. **FAQ Indexing**: When an admin creates or updates an FAQ, `faqController` sends `question + answer` to `geminiService.generateEmbedding()`. The resulting vector is stored alongside the FAQ document in MongoDB.
2. **Customer Query**: When a customer asks a question in `/chatbot` (`POST /api/ai/chat`), `ragService.answerCustomerQuestion()` generates an embedding for the user's question.
3. **Similarity Search**: `ragService.retrieveRelevantFaqs()` computes cosine similarity between the query embedding and every indexed FAQ in MongoDB, keeping the top 3 matches above the similarity threshold (`0.45`).
4. **Grounded Generation**:
   - If relevant FAQs are found, they are passed as strict context to `geminiService.generateGroundedAnswer()`, returning an answer with FAQ references and similarity scores.
   - If no FAQ exceeds the threshold, the backend does **not** guess or invent product facts; instead it returns a clear fallback message offering 1-click support ticket creation.
5. **Agent Reply Suggestion**: Opening a ticket and clicking **Suggest AI Reply** (`POST /api/ai/suggest-reply/:ticketId`) retrieves FAQs matching the ticket subject/description and asks Gemini to draft an editable response for the support agent.
