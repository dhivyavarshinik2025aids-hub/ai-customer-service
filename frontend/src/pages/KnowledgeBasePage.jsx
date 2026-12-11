import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { faqApi, extractErrorMessage } from '../services/api';

const CATEGORIES = ['General', 'Account', 'Billing', 'Technical', 'Product', 'Shipping'];

export default function KnowledgeBasePage() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    question: '',
    answer: '',
    category: 'General',
  });
  const [saving, setSaving] = useState(false);
  const [reindexing, setReindexing] = useState(false);

  const loadFaqs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await faqApi.getAll({
        search: search.trim() || undefined,
        category: categoryFilter,
      });
      setFaqs(data);
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to load FAQs'));
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFaqs();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadFaqs]);

  const resetForm = () => {
    setEditingId(null);
    setForm({ question: '', answer: '', category: 'General' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = editingId
        ? await faqApi.update(editingId, form)
        : await faqApi.create(form);

      if (response.warning) {
        toast(response.warning, { icon: '⚠️' });
      } else {
        toast.success(
          editingId ? 'FAQ updated & re-indexed' : 'FAQ added & indexed for RAG'
        );
      }

      resetForm();
      loadFaqs();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to save FAQ'));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (faq) => {
    setEditingId(faq._id);
    setForm({
      question: faq.question,
      answer: faq.answer,
      category: faq.category || 'General',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this FAQ from the knowledge base?')) return;
    try {
      await faqApi.remove(id);
      toast.success('FAQ deleted');
      loadFaqs();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to delete FAQ'));
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    try {
      const res = await faqApi.reindex(false);
      toast.success(res.message || 'Embeddings updated');
      loadFaqs();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to generate embeddings'));
    } finally {
      setReindexing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Product Knowledge Base (FAQs)</h1>
          <p className="muted-text">
            Manage product FAQs stored in MongoDB with Gemini vector embeddings for RAG retrieval
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleReindex}
          disabled={reindexing}
        >
          <RefreshCw size={15} />
          {reindexing ? 'Indexing...' : 'Generate Missing Embeddings'}
        </button>
      </div>

      <div className="ticket-layout">
        <div className="card">
          <div className="toolbar">
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search FAQs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="empty-state">Loading FAQs...</div>
          ) : faqs.length === 0 ? (
            <div className="empty-state">
              No FAQs found. Add your first product FAQ on the right.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {faqs.map((faq) => (
                <div key={faq._id} className="reference-chip" style={{ marginTop: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '12px',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                        {faq.question}
                      </div>
                      <div style={{ marginTop: '6px', color: 'var(--text-secondary)' }}>
                        {faq.answer}
                      </div>
                      <div
                        style={{
                          marginTop: '10px',
                          display: 'flex',
                          gap: '10px',
                          alignItems: 'center',
                          fontSize: '0.78rem',
                        }}
                      >
                        <span className="badge badge-priority-medium">{faq.category}</span>
                        {faq.hasEmbedding ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: 'var(--success)',
                              fontWeight: 600,
                            }}
                          >
                            <CheckCircle2 size={13} /> RAG Indexed
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              color: 'var(--warning)',
                              fontWeight: 600,
                            }}
                          >
                            <Clock size={13} /> Embedding Pending
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Edit FAQ"
                        onClick={() => handleEdit(faq)}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete FAQ"
                        onClick={() => handleDelete(faq._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>
            {editingId ? 'Edit Product FAQ' : 'Add New Product FAQ'}
          </h3>
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group">
              <label htmlFor="faq-category">Category</label>
              <select
                id="faq-category"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="faq-question">Question *</label>
              <input
                id="faq-question"
                type="text"
                required
                placeholder="e.g. How do I reset my password?"
                value={form.question}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, question: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="faq-answer">Answer *</label>
              <textarea
                id="faq-answer"
                rows={5}
                required
                placeholder="Write the official product FAQ answer..."
                value={form.answer}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, answer: e.target.value }))
                }
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Plus size={15} />
                {saving ? 'Saving...' : editingId ? 'Update FAQ' : 'Add FAQ'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
