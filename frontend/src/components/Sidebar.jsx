import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Ticket,
  BookOpen,
  Bot,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tickets', label: 'Tickets & Search', icon: Ticket },
  { to: '/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { to: '/chatbot', label: 'AI Support Chat', icon: Bot },
];

export default function Sidebar({ health }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo">
          <Sparkles size={20} />
        </div>
        <div>
          <h1 className="brand-title">Aivia Desk</h1>
          <p className="brand-subtitle">AI Support &amp; RAG</p>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-status-card">
        <div className="status-card-title">System Status</div>
        <div className="status-row">
          {health?.dbConnected ? (
            <CheckCircle2 size={15} className="text-success" />
          ) : (
            <AlertCircle size={15} className="text-warning" />
          )}
          <span>
            MongoDB: {health?.dbConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="status-row">
          {health?.geminiConfigured ? (
            <CheckCircle2 size={15} className="text-success" />
          ) : (
            <AlertCircle size={15} className="text-warning" />
          )}
          <span>
            Gemini AI: {health?.geminiConfigured ? 'Ready' : 'Key Required'}
          </span>
        </div>
      </div>
    </aside>
  );
}
