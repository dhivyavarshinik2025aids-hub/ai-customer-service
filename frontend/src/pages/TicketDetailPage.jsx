import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Copy,
  Send,
  Save,
  Trash2,
  BookOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ticketApi, aiApi, extractErrorMessage } from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';

const AGENTS = ['Unassigned', 'Priya Nair', 'Rohan Verma', 'Ananya Rao', 'Karthik Iyer'];
const STATUSES = ['Open', 'In Progress', 'Resolved'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const CATEGORIES = ['General', 'Account', 'Billing', 'Technical', 'Product', 'Shipping'];

export default function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    subject: '',
    description: '',
    category: 'General',
    priority: 'Medium',
  });

  const [replyText, setReplyText] = useState('');
  const [replySender, setReplySender] = useState('Agent');
  const [sendingReply, setSendingReply] = useState(false);

  const [suggesting, setSuggesting] = useState(false);
  const [suggestedReferences, setSuggestedReferences] = useState([]);

  const loadTicket = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ticketApi.getById(id);
      setTicket(data);
      setEditForm({
        subject: data.subject,
        description: data.description,
        category: data.category,
        priority: data.priority,
      });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Could not load ticket'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleStatusChange = async (newStatus) => {
    try {
      const updated = await ticketApi.updateStatus(ticket._id, newStatus);
      setTicket(updated);
      toast.success(`Status updated to ${newStatus}`);
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to update status'));
    }
  };

  const handleAgentChange = async (agent) => {
    try {
      const updated = await ticketApi.assign(ticket._id, agent);
      setTicket(updated);
      toast.success(`Ticket assigned to ${agent}`);
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to assign agent'));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const updated = await ticketApi.update(ticket._id, editForm);
      setTicket(updated);
      setEditMode(false);
      toast.success('Ticket details updated');
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to update ticket'));
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSendingReply(true);
    try {
      const updated = await ticketApi.addMessage(ticket._id, {
        sender: replySender,
        message: replyText.trim(),
      });
      setTicket(updated);
      setReplyText('');
      toast.success('Reply added to ticket conversation');
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to send reply'));
    } finally {
      setSendingReply(false);
    }
  };

  const handleGenerateSuggestion = async () => {
    setSuggesting(true);
    try {
      const data = await aiApi.suggestReply(ticket._id);
      setReplyText(data.suggestedReply || '');
      setSuggestedReferences(data.references || []);
      toast.success(
        data.grounded
          ? 'AI reply generated using relevant FAQs'
          : 'AI draft generated (no direct FAQ match found)'
      );
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to generate AI reply'));
    } finally {
      setSuggesting(false);
    }
  };

  const handleCopySuggestion = async () => {
    if (!replyText.trim()) return;
    try {
      await navigator.clipboard.writeText(replyText);
      toast.success('Copied reply to clipboard');
    } catch {
      toast.error('Clipboard permission unavailable');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete ticket ${ticket.ticketId}?`)) return;
    try {
      await ticketApi.remove(ticket._id);
      toast.success('Ticket deleted');
      navigate('/tickets');
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to delete ticket'));
    }
  };

  if (loading) {
    return <div className="card empty-state">Loading ticket details...</div>;
  }

  if (!ticket) {
    return (
      <div className="card empty-state">
        <p>Ticket not found.</p>
        <Link to="/tickets" className="btn btn-primary">
          Back to Tickets
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to="/tickets"
            className="muted-text"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}
          >
            <ArrowLeft size={15} /> Back to Tickets
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1>
              {ticket.ticketId}: {ticket.subject}
            </h1>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <p className="muted-text">
            {ticket.customerName} ({ticket.customerEmail}) • Category: {ticket.category}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setEditMode((prev) => !prev)}
          >
            {editMode ? 'Cancel Edit' : 'Edit Ticket'}
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDelete}>
            <Trash2 size={15} />
            Delete
          </button>
        </div>
      </div>

      <div className="ticket-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {editMode && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Edit Ticket Information</h3>
              <form onSubmit={handleSaveEdit} className="form-grid">
                <div className="form-group">
                  <label htmlFor="edit-subject">Subject</label>
                  <input
                    id="edit-subject"
                    value={editForm.subject}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, subject: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-description">Description</label>
                  <textarea
                    id="edit-description"
                    rows={3}
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="edit-category">Category</label>
                    <select
                      id="edit-category"
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, category: e.target.value }))
                      }
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="edit-priority">Priority</label>
                    <select
                      id="edit-priority"
                      value={editForm.priority}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, priority: e.target.value }))
                      }
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary">
                    <Save size={15} /> Save Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Support Conversation</h3>
            <div className="chat-thread">
              {(ticket.conversations || []).map((msg, idx) => (
                <div
                  key={msg._id || idx}
                  className={`message-bubble ${
                    msg.sender === 'Agent'
                      ? 'message-bubble-agent'
                      : msg.sender === 'AI'
                      ? 'message-bubble-ai'
                      : ''
                  }`}
                >
                  <div className="message-meta">
                    <span>{msg.sender}</span>
                    <span>
                      {msg.createdAt
                        ? new Date(msg.createdAt).toLocaleString()
                        : ''}
                    </span>
                  </div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.message}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="page-header" style={{ marginBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Agent Reply &amp; AI RAG Suggestion</h3>
                <p className="muted-text">
                  Generate a grounded reply from the FAQ knowledge base, edit it, copy, or send
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleGenerateSuggestion}
                disabled={suggesting}
              >
                <Sparkles size={15} />
                {suggesting ? 'Generating...' : 'Suggest AI Reply'}
              </button>
            </div>

            {suggestedReferences.length > 0 && (
              <div style={{ marginBottom: '14px' }}>
                <div
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <BookOpen size={14} /> Retrieved FAQ References:
                </div>
                {suggestedReferences.map((ref) => (
                  <div key={ref.id} className="reference-chip">
                    <strong>{ref.question}</strong> (Match: {Math.round(ref.score * 100)}%)
                    <div className="muted-text" style={{ marginTop: '4px' }}>
                      {ref.answer}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSendReply} className="form-grid">
              <div className="form-group">
                <label htmlFor="reply-sender">Reply As</label>
                <select
                  id="reply-sender"
                  value={replySender}
                  onChange={(e) => setReplySender(e.target.value)}
                >
                  <option value="Agent">Support Agent</option>
                  <option value="Customer">Customer</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="reply-message">Message (editable)</label>
                <textarea
                  id="reply-message"
                  rows={5}
                  placeholder="Write a reply or click 'Suggest AI Reply' above..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCopySuggestion}
                  disabled={!replyText.trim()}
                >
                  <Copy size={15} /> Copy Reply
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={sendingReply || !replyText.trim()}
                >
                  <Send size={15} /> {sendingReply ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Ticket Workflow</h3>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="workflow-status">Ticket Status</label>
                <select
                  id="workflow-status"
                  value={ticket.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="workflow-agent">Assigned Agent</label>
                <select
                  id="workflow-agent"
                  value={ticket.assignedAgent}
                  onChange={(e) => handleAgentChange(e.target.value)}
                >
                  {AGENTS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Ticket History</h3>
            {ticket.history?.length === 0 ? (
              <p className="muted-text">No audit history yet.</p>
            ) : (
              <div className="history-list">
                {[...(ticket.history || [])].reverse().map((item, idx) => (
                  <div key={item._id || idx} className="history-item">
                    <div style={{ fontWeight: 600 }}>{item.action}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{item.details}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {item.updatedBy} •{' '}
                      {item.timestamp
                        ? new Date(item.timestamp).toLocaleString()
                        : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
