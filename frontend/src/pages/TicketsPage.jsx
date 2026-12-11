import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { ticketApi, extractErrorMessage } from '../services/api';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import CreateTicketModal from '../components/CreateTicketModal';

export default function TicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ticketApi.getAll({
        search: search.trim() || undefined,
        status: statusFilter,
        priority: priorityFilter,
      });
      setTickets(data);
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Failed to fetch tickets'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTickets();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadTickets]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Tickets &amp; Support History</h1>
          <p className="muted-text">
            Search by ticket ID, customer name, subject, or previous conversation messages
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={16} />
          Create Ticket
        </button>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search ticket ID (TKT-...), customer name, subject, or message..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            className="filter-select"
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            No tickets match your current search or filter criteria.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned Agent</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket._id}>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                      {ticket.ticketId}
                    </td>
                    <td>
                      <div>{ticket.customerName}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {ticket.customerEmail}
                      </div>
                    </td>
                    <td>{ticket.subject}</td>
                    <td>{ticket.category}</td>
                    <td>
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td>{ticket.assignedAgent}</td>
                    <td>
                      <Link
                        to={`/tickets/${ticket._id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        <Eye size={14} />
                        Open
                      </Link>
                    </td>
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
        onCreated={loadTickets}
      />
    </div>
  );
}
