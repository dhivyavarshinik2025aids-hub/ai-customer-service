# Aivia — AI Customer Support Desk (MERN + Gemini RAG)

An intelligent customer support platform built with **React (Vite)**, **Node.js + Express**, **MongoDB Atlas (Mongoose)**, and **Google Gemini API (`@google/genai`)** with **Retrieval-Augmented Generation (RAG)** over product FAQs.

## Key Modules

1. **Support Dashboard** — Total, Open, In Progress, and Resolved ticket metrics, priority/category breakdowns, and recent tickets.
2. **Ticket Management & Search** — Create, view, edit, assign agents, update status (`Open`, `In Progress`, `Resolved`), search by ticket ID / customer / subject / conversation history, and track audit history.
3. **Knowledge Base (FAQs)** — CRUD management for product FAQs stored in MongoDB with Gemini vector embeddings (`text-embedding-004`).
4. **AI Customer Support Chatbot (RAG)** — Embeds customer queries, retrieves top matching FAQs via cosine similarity, generates grounded Gemini answers with FAQ references, and offers 1-click ticket creation when no FAQ matches.
5. **AI Ticket Reply Suggestion** — Retrieves relevant FAQs for any ticket and drafts an editable agent response ready to copy or send.

## Local Setup

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit backend/.env with your real MONGODB_URI and GEMINI_API_KEY
npm install
npm run seed   # Optional: seeds 5 sample FAQs and 3 sample tickets
npm run dev
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Testing

```bash
# Backend unit + Supertest API tests
cd backend
npm test

# Frontend production build check
cd frontend
npm run build
```

You can also import `postman/AI_Customer_Support_Desk.postman_collection.json` into Postman to test every REST endpoint.

## Deployment (Render + GitHub Actions)

- `.github/workflows/ci.yml` automatically runs backend Jest/Supertest tests and the frontend Vite build on every push/PR.
- `render.yaml` defines both the Express web service (`backend/`) and the static React site (`frontend/`).
