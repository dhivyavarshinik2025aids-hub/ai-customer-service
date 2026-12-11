import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { ticketApi, extractErrorMessage } from '../services/api';

const CATEGORIES = ['General', 'Account', 'Billing', 'Technical', 'Product', 'Shipping'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const AGENTS = ['Unassigned', 'Priya Nair', 'Rohan Verma', 'Ananya Rao', 'Karthik Iyer'];

export default function CreateTicketModal({
  isOpen,
  onClose,
  onCreated,
  initialSubject = '',
  initialDescription = '',
}) {
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    subject: initialSubject,
    description: initialDescription,
    category: 'General',
    priority: 'Medium',
    assignedAgent: 'Unassigned',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm((prev) => ({
        ...prev,
        subject: initialSubject || prev.subject,
        description: initialDescription || prev.description,
      }));
    }
  }, [isOpen, initialSubject, initialDescription]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await ticketApi.create(form);
      toast.success(`Ticket ${created.ticketId} created`);
      setForm({
        customerName: '',
        customerEmail: '',
        subject: '',
        description: '',
        category: 'General',
        priority: 'Medium',
        assignedAgent: 'Unassigned',
      });
      onCreated?.(created);
      onClose();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Could not create ticket'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>Create Support Ticket</h2>
            <p className="muted-text">Log a new customer inquiry for the support queue</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="customerName">Customer Name *</label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                required
                placeholder="e.g. Aarav Sharma"
                value={form.customerName}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="customerEmail">Customer Email *</label>
              <input
                id="customerEmail"
                name="customerEmail"
                type="email"
                required
                placeholder="e.g. aarav@example.com"
                value={form.customerEmail}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="subject">Subject *</label>
            <input
              id="subject"
              name="subject"
              type="text"
              required
              placeholder="Brief summary of the issue"
              value={form.subject}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              rows={4}
              required
              placeholder="Describe the customer issue in detail..."
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select id="category" name="category" value={form.category} onChange={handleChange}>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="priority">Priority</label>
              <select id="priority" name="priority" value={form.priority} onChange={handleChange}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="assignedAgent">Assign Agent</label>
              <select
                id="assignedAgent"
                name="assignedAgent"
                value={form.assignedAgent}
                onChange={handleChange}
              >
                {AGENTS.map((agent) => (
                  <option key={agent} value={agent}>
                    {agent}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
