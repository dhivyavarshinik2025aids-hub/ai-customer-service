import { useState } from 'react';
import { Bot, Send, BookOpen, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { aiApi, extractErrorMessage } from '../services/api';
import CreateTicketModal from '../components/CreateTicketModal';

const INITIAL_MESSAGE = {
  id: 'welcome',
  sender: 'AI',
  text: 'Hello! Ask me any product or support question. I search our MongoDB FAQ knowledge base using Gemini embeddings and answer strictly from verified FAQs.',
  references: [],
  offerTicketCreation: false,
};

export default function ChatbotPage() {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);

  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [fallbackQuestion, setFallbackQuestion] = useState('');

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'Customer',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    try {
      const response = await aiApi.chat(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'AI',
          text: response.answer,
          references: response.references || [],
          offerTicketCreation: Boolean(response.offerTicketCreation),
          originalQuestion: trimmed,
        },
      ]);
    } catch (error) {
      const message = extractErrorMessage(error, 'Failed to get AI response');
      toast.error(message);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'AI',
          text: `Unable to answer right now: ${message}`,
          references: [],
          offerTicketCreation: true,
          originalQuestion: trimmed,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const openTicketFromQuestion = (q) => {
    setFallbackQuestion(q || '');
    setTicketModalOpen(true);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>AI Customer Support Chatbot (RAG)</h1>
          <p className="muted-text">
            Grounded answers retrieved from product FAQs using Gemini embeddings &amp; cosine similarity
          </p>
        </div>
      </div>

      <div className="card chatbot-container">
        <div className="chatbot-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`message-bubble ${
                msg.sender === 'AI' ? 'message-bubble-ai' : 'message-bubble-agent'
              }`}
            >
              <div className="message-meta">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {msg.sender === 'AI' && <Bot size={14} />}
                  {msg.sender === 'AI' ? 'Aivia RAG Assistant' : 'Customer'}
                </span>
              </div>

              <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>

              {msg.references && msg.references.length > 0 && (
                <div style={{ marginTop: '12px' }}>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <BookOpen size={13} /> Relevant FAQ References:
                  </div>
                  {msg.references.map((ref) => (
                    <div key={ref.id} className="reference-chip">
                      <strong>{ref.question}</strong>{' '}
                      <span className="muted-text">
                        ({ref.category} • Similarity: {Math.round(ref.score * 100)}%)
                      </span>
                      <div style={{ marginTop: '4px', color: 'var(--text-secondary)' }}>
                        {ref.answer}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {msg.offerTicketCreation && (
                <div style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openTicketFromQuestion(msg.originalQuestion)}
                  >
                    <PlusCircle size={14} /> Create Support Ticket
                  </button>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="message-bubble message-bubble-ai">
              Searching product FAQs and generating a grounded answer...
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="chatbot-input-bar">
          <input
            type="text"
            placeholder="Ask a question (e.g. How do I reset my password? or What is your refund policy?)"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading}
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !question.trim()}>
            <Send size={15} />
            Ask AI
          </button>
        </form>
      </div>

      <CreateTicketModal
        isOpen={ticketModalOpen}
        onClose={() => setTicketModalOpen(false)}
        initialSubject={fallbackQuestion ? `Support request: ${fallbackQuestion.slice(0, 60)}` : ''}
        initialDescription={fallbackQuestion}
      />
    </div>
  );
}
