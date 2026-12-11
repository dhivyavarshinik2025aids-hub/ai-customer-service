import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Clock,
  Loader2,
  CheckCircle2,
  Plus,
  ArrowRight,
  Bot,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ticketApi, extractErrorMessage } from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import CreateTicketModal from '../components/CreateTicketModal';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    byPriority: {},
    byCategory: {},
    recentTickets: [],
  });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ticketApi.getStats();
      setStats(data);
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to load dashboard stats'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const priorityEntries = Object.entries(stats.byPriority || {});
  const categoryEntries = Object.entries(stats.byCategory || {});
  const totalCount = Math.max(stats.total || 0, 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Support Dashboard</h1>
          <p className="muted-text">
            Monitor ticket queue health, agent workload, and recent customer requests
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/chatbot" className="btn btn-secondary">
            <Bot size={16} />
            Try AI RAG Chat
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={16} />
            New Ticket
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Tickets</div>
            <div className="stat-value">{loading ? '—' : stats.total}</div>
          </div>
          <div className="stat-icon stat-icon-indigo">
            <Ticket size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Open Tickets</div>
            <div className="stat-value">{loading ? '—' : stats.open}</div>
          </div>
          <div className="stat-icon stat-icon-amber">
            <Clock size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{loading ? '—' : stats.inProgress}</div>
          </div>
          <div className="stat-icon stat-icon-sky">
            <Loader2 size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Resolved Tickets</div>
            <div className="stat-value">{loading ? '—' : stats.resolved}</div>
          </div>
          <div className="stat-icon stat-icon-green">
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '20px' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Tickets by Priority</h3>
          {priorityEntries.length === 0 ? (
            <p className="muted-text">No priority data available yet.</p>
          ) : (
            <div className="progress-list">
              {priorityEntries.map(([priority, count]) => (
                <div key={priority}>
                  <div className="progress-item-header">
                    <span>{priority}</span>
                    <span>{count}</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.round((count / totalCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Tickets by Category</h3>
          {categoryEntries.length === 0 ? (
            <p className="muted-text">No category data available yet.</p>
          ) : (
            <div className="progress-list">
              {categoryEntries.map(([category, count]) => (
                <div key={category}>
                  <div className="progress-item-header">
                    <span>{category}</span>
                    <span>{count}</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.round((count / totalCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="page-header" style={{ marginBottom: '14px' }}>
          <h3 style={{ margin: 0 }}>Recent Support Tickets</h3>
          <Link to="/tickets" className="btn btn-secondary btn-sm">
            View All Tickets
            <ArrowRight size={14} />
          </Link>
        </div>

        {stats.recentTickets?.length === 0 ? (
          <div className="empty-state">
            No support tickets found. Create your first ticket to get started.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned Agent</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentTickets.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>
                      <Link
                        to={`/tickets/${ticket._id}`}
                        style={{ color: 'var(--primary)', fontWeight: 600 }}
                      >
                        {ticket.ticketId}
                      </Link>
                    </td>
                    <td>{ticket.customerName}</td>
                    <td>
                      <Link to={`/tickets/${ticket._id}`}>{ticket.subject}</Link>
                    </td>
                    <td>
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td>{ticket.assignedAgent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateTicketModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={loadStats}
      />
    </div>
  );
}
