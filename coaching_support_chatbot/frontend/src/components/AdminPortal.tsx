import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi, ApiError } from '../services/api';
import type {
  ComplaintTicket,
  DashboardStats,
  DemoRequest,
  Enquiry,
  FAQ,
  HumanHandover,
  PaginatedResponse,
  TokenResponse,
} from '../types';

interface AdminPortalProps {
  onBack: () => void;
}

type AdminTab = 'overview' | 'handovers' | 'enquiries' | 'demos' | 'complaints' | 'faqs';

const STORAGE_KEY = 'fvc_admin_token';

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  pending: { bg: '#fef2f2', color: '#b91c1c' },
  open: { bg: '#fef2f2', color: '#b91c1c' },
  new: { bg: '#eff6ff', color: '#1d4ed8' },
  requested: { bg: '#eff6ff', color: '#1d4ed8' },
  in_progress: { bg: '#fffbeb', color: '#b45309' },
  follow_up: { bg: '#fffbeb', color: '#b45309' },
  awaiting_response: { bg: '#fffbeb', color: '#b45309' },
  contacted: { bg: '#f0f9ff', color: '#0369a1' },
  confirmed: { bg: '#ecfdf5', color: '#047857' },
  completed: { bg: '#ecfdf5', color: '#047857' },
  resolved: { bg: '#ecfdf5', color: '#047857' },
  closed: { bg: '#f1f5f9', color: '#475569' },
  cancelled: { bg: '#f1f5f9', color: '#475569' },
};

const StatusPill: React.FC<{ status: string }> = ({ status }) => {
  const style = STATUS_COLORS[status] || { bg: '#f1f5f9', color: '#334155' };
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: '9999px',
        fontSize: '0.75rem',
        fontWeight: 600,
        textTransform: 'capitalize',
        background: style.bg,
        color: style.color,
      }}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
};

export const AdminPortal: React.FC<AdminPortalProps> = ({ onBack }) => {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(STORAGE_KEY) || '');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [adminUser, setAdminUser] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [demos, setDemos] = useState<DemoRequest[]>([]);
  const [complaints, setComplaints] = useState<ComplaintTicket[]>([]);
  const [handovers, setHandovers] = useState<HumanHandover[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);

  // Inline note/detail editing modal
  const [editingNote, setEditingNote] = useState<{
    type: 'enquiry' | 'demo' | 'complaint' | 'handover';
    id: number;
    title: string;
    notes: string;
    assignedAgent?: string;
    resolutionNotes?: string;
  } | null>(null);

  // FAQ form state (Create or Edit)
  const [showFaqForm, setShowFaqForm] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<number | null>(null);
  const [faqCode, setFaqCode] = useState('');
  const [faqCategory, setFaqCategory] = useState('courses');
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');
  const [faqPublished, setFaqPublished] = useState(true);
  const [savingFaq, setSavingFaq] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setToken('');
    setAdminUser('');
    setStats(null);
  }, []);

  const loadData = useCallback(
    async (authToken: string, tab: AdminTab, filterStatus = '') => {
      setLoading(true);
      setError('');
      try {
        const [me, dashStats] = await Promise.all([
          adminApi.me(authToken) as Promise<{ username: string }>,
          adminApi.dashboard(authToken) as Promise<DashboardStats>,
        ]);
        setAdminUser(me.username);
        setStats(dashStats);

        if (tab === 'enquiries') {
          const res = (await adminApi.listEnquiries(authToken, 1, filterStatus || undefined)) as PaginatedResponse<Enquiry>;
          setEnquiries(res.items);
        } else if (tab === 'demos') {
          const res = (await adminApi.listDemoRequests(authToken, 1, filterStatus || undefined)) as PaginatedResponse<DemoRequest>;
          setDemos(res.items);
        } else if (tab === 'complaints') {
          const res = (await adminApi.listComplaints(authToken, 1, filterStatus || undefined)) as PaginatedResponse<ComplaintTicket>;
          setComplaints(res.items);
        } else if (tab === 'handovers') {
          const res = (await adminApi.listHandovers(authToken, 1, filterStatus || undefined)) as PaginatedResponse<HumanHandover>;
          setHandovers(res.items);
        } else if (tab === 'faqs') {
          const res = (await adminApi.listFaqs(authToken, 1)) as PaginatedResponse<FAQ>;
          setFaqs(res.items);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          logout();
          setLoginError('Session expired. Please sign in again.');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load admin data.');
        }
      } finally {
        setLoading(false);
      }
    },
    [logout]
  );

  useEffect(() => {
    if (token) {
      loadData(token, activeTab, statusFilter);
    }
  }, [token, activeTab, statusFilter, loadData]);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setStatusFilter('');
    setSearchQuery('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = (await adminApi.login(username.trim(), password)) as TokenResponse;
      sessionStorage.setItem(STORAGE_KEY, res.access_token);
      setToken(res.access_token);
      setPassword('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid username or password.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleStatusUpdate = async (
    type: 'enquiry' | 'demo' | 'complaint' | 'handover',
    id: number,
    status: string
  ) => {
    setError('');
    try {
      if (type === 'enquiry') {
        await adminApi.updateEnquiry(token, id, { status });
        setEnquiries(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
      } else if (type === 'demo') {
        await adminApi.updateDemoRequest(token, id, { status });
        setDemos(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
      } else if (type === 'complaint') {
        await adminApi.updateComplaint(token, id, { status });
        setComplaints(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
      } else if (type === 'handover') {
        await adminApi.updateHandover(token, id, { status });
        setHandovers(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
      }
      const dash = (await adminApi.dashboard(token)) as DashboardStats;
      setStats(dash);
      showToast('Status updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNote) return;
    setError('');
    try {
      const { type, id, notes, assignedAgent, resolutionNotes } = editingNote;
      if (type === 'enquiry') {
        await adminApi.updateEnquiry(token, id, { admin_notes: notes });
        setEnquiries(prev => prev.map(i => (i.id === id ? { ...i, admin_notes: notes } : i)));
      } else if (type === 'demo') {
        await adminApi.updateDemoRequest(token, id, { admin_notes: notes });
        setDemos(prev => prev.map(i => (i.id === id ? { ...i, admin_notes: notes } : i)));
      } else if (type === 'handover') {
        await adminApi.updateHandover(token, id, { admin_notes: notes });
        setHandovers(prev => prev.map(i => (i.id === id ? { ...i, admin_notes: notes } : i)));
      } else if (type === 'complaint') {
        await adminApi.updateComplaint(token, id, {
          admin_notes: notes,
          assigned_agent: assignedAgent || undefined,
          resolution_notes: resolutionNotes || undefined,
        });
        setComplaints(prev =>
          prev.map(i =>
            i.id === id
              ? { ...i, admin_notes: notes, assigned_agent: assignedAgent, resolution_notes: resolutionNotes }
              : i
          )
        );
      }
      setEditingNote(null);
      showToast('Notes saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save notes.');
    }
  };

  const handleToggleFaqPublish = async (faq: FAQ) => {
    try {
      const updated = (await adminApi.updateFaq(token, faq.id, {
        is_published: !faq.is_published,
      })) as FAQ;
      setFaqs(prev => prev.map(f => (f.id === faq.id ? updated : f)));
      showToast(updated.is_published ? 'FAQ published' : 'FAQ moved to draft');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update FAQ.');
    }
  };

  const handleDeleteFaq = async (id: number) => {
    if (!window.confirm('Delete this FAQ permanently?')) return;
    try {
      await adminApi.deleteFaq(token, id);
      setFaqs(prev => prev.filter(f => f.id !== id));
      showToast('FAQ deleted');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete FAQ.');
    }
  };

  const openFaqEditor = (faq?: FAQ) => {
    if (faq) {
      setEditingFaqId(faq.id);
      setFaqCode(faq.faq_code);
      setFaqCategory(faq.category);
      setFaqQuestion(faq.question);
      setFaqAnswer(faq.answer);
      setFaqPublished(faq.is_published);
    } else {
      setEditingFaqId(null);
      setFaqCode('');
      setFaqCategory('courses');
      setFaqQuestion('');
      setFaqAnswer('');
      setFaqPublished(true);
    }
    setShowFaqForm(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFaq(true);
    setError('');
    try {
      if (editingFaqId) {
        const updated = (await adminApi.updateFaq(token, editingFaqId, {
          category: faqCategory.trim(),
          question: faqQuestion.trim(),
          answer: faqAnswer.trim(),
          is_published: faqPublished,
        })) as FAQ;
        setFaqs(prev => prev.map(f => (f.id === editingFaqId ? updated : f)));
        showToast('FAQ updated');
      } else {
        const created = (await adminApi.createFaq(token, {
          faq_code: faqCode.trim() || undefined,
          category: faqCategory.trim(),
          question: faqQuestion.trim(),
          answer: faqAnswer.trim(),
          source_type: 'admin_portal',
          verification_status: 'verified',
          is_published: faqPublished,
        })) as FAQ;
        setFaqs(prev => [created, ...prev]);
        showToast('FAQ created');
      }
      setShowFaqForm(false);
      setEditingFaqId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save FAQ.');
    } finally {
      setSavingFaq(false);
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  // Filtered lists
  const q = searchQuery.trim().toLowerCase();
  const filteredHandovers = useMemo(
    () =>
      handovers.filter(
        h =>
          !q ||
          (h.customer_name || '').toLowerCase().includes(q) ||
          (h.customer_phone || '').toLowerCase().includes(q) ||
          (h.conversation_summary || '').toLowerCase().includes(q)
      ),
    [handovers, q]
  );

  const filteredEnquiries = useMemo(
    () =>
      enquiries.filter(
        e =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.phone.toLowerCase().includes(q) ||
          (e.course_interest || '').toLowerCase().includes(q) ||
          (e.message || '').toLowerCase().includes(q)
      ),
    [enquiries, q]
  );

  const filteredDemos = useMemo(
    () =>
      demos.filter(
        d =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.phone.toLowerCase().includes(q) ||
          (d.course_interest || '').toLowerCase().includes(q)
      ),
    [demos, q]
  );

  const filteredComplaints = useMemo(
    () =>
      complaints.filter(
        c =>
          !q ||
          c.ticket_ref.toLowerCase().includes(q) ||
          c.customer_name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      ),
    [complaints, q]
  );

  const filteredFaqs = useMemo(
    () =>
      faqs.filter(
        f =>
          (!statusFilter || f.category === statusFilter) &&
          (!q ||
            f.question.toLowerCase().includes(q) ||
            f.answer.toLowerCase().includes(q) ||
            f.faq_code.toLowerCase().includes(q))
      ),
    [faqs, q, statusFilter]
  );

  // ---- Login Screen ----
  if (!token) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #081530 0%, #0f2044 60%, #1e3a8a 100%)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <header style={{ padding: 'var(--space-4) var(--space-6)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fff' }}>
            <span style={{ fontSize: '1.5rem' }}>🎓</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>Future Vision Classes</div>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)' }}>Staff & Counselor Portal</div>
            </div>
          </div>
          <button
            className="btn btn--outline btn--sm"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
            onClick={onBack}
          >
            ← Back to Website
          </button>
        </header>

        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)' }}>
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: '420px',
              padding: 'var(--space-8)',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  background: 'var(--clr-blue-pale)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.5rem',
                  marginBottom: 'var(--space-3)',
                }}
              >
                🛡️
              </div>
              <h2 style={{ marginBottom: '6px' }}>Admin Sign In</h2>
              <p style={{ color: 'var(--clr-gray-500)', fontSize: '0.875rem', margin: 0 }}>
                Access student callbacks, enquiries, demos, tickets & FAQs
              </p>
            </div>

            {loginError && (
              <div className="alert alert--danger" style={{ marginBottom: 'var(--space-4)' }}>
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label" htmlFor="admin-username">Username</label>
                <input
                  id="admin-username"
                  className="form-input"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn--primary"
                style={{ width: '100%', marginTop: 'var(--space-2)' }}
                disabled={loggingIn}
              >
                {loggingIn ? 'Signing in...' : 'Sign In to Dashboard'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // ---- Authenticated Dashboard ----
  const navItems: { id: AdminTab; label: string; icon: string; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'handovers', label: 'Handovers', icon: '📞', badge: stats?.pending_handovers },
    { id: 'enquiries', label: 'Enquiries', icon: '📋', badge: stats?.open_enquiries },
    { id: 'demos', label: 'Demo Classes', icon: '🎯', badge: stats?.pending_demo_requests },
    { id: 'complaints', label: 'Support Tickets', icon: '🎫', badge: stats?.open_complaints },
    { id: 'faqs', label: 'Knowledge Base', icon: '📚', badge: stats?.published_faqs },
  ];

  const statusFilterOptions: Record<string, string[]> = {
    handovers: ['pending', 'in_progress', 'resolved', 'cancelled'],
    enquiries: ['new', 'contacted', 'follow_up', 'resolved', 'closed'],
    demos: ['requested', 'confirmed', 'completed', 'cancelled'],
    complaints: ['open', 'in_progress', 'awaiting_response', 'resolved', 'closed'],
    faqs: ['courses', 'fees', 'timings', 'admissions', 'faculty', 'location', 'general'],
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar */}
      <header
        style={{
          background: '#0f2044',
          color: '#fff',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: 'var(--shadow-sm)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '1.35rem' }}>🛡️</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.2 }}>Future Vision Admin</div>
            <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)' }}>
              Signed in as <strong>{adminUser || 'admin'}</strong>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {toast && (
            <span
              style={{
                background: '#10b981',
                color: '#fff',
                padding: '4px 12px',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                fontWeight: 600,
              }}
            >
              ✓ {toast}
            </span>
          )}
          <button
            className="btn btn--sm"
            style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}
            onClick={onBack}
          >
            ← Public Site
          </button>
          <button
            className="btn btn--sm"
            style={{ background: 'transparent', color: '#fca5a5', border: '1px solid rgba(252,165,165,0.4)' }}
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap' }}>
        {/* Left Navigation Rail */}
        <aside
          style={{
            width: '240px',
            background: '#fff',
            borderRight: '1px solid var(--clr-gray-200)',
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            flexShrink: 0,
          }}
        >
          {navItems.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => switchTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: active ? 600 : 500,
                  background: active ? 'var(--clr-blue-pale)' : 'transparent',
                  color: active ? 'var(--clr-blue)' : 'var(--clr-gray-700)',
                  textAlign: 'left',
                  transition: 'all 150ms ease',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    style={{
                      background: active ? 'var(--clr-blue)' : 'var(--clr-gray-100)',
                      color: active ? '#fff' : 'var(--clr-gray-600)',
                      padding: '1px 8px',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content Area */}
        <main style={{ flex: 1, minWidth: '300px', padding: 'var(--space-6)' }}>
          {error && (
            <div className="alert alert--danger" style={{ marginBottom: 'var(--space-4)' }}>
              {error}
            </div>
          )}

          {/* Filter / Search Toolbar (for non-overview tabs) */}
          {activeTab !== 'overview' && (
            <div
              style={{
                display: 'flex',
                gap: 'var(--space-3)',
                flexWrap: 'wrap',
                alignItems: 'center',
                marginBottom: 'var(--space-4)',
                background: '#fff',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1px solid var(--clr-gray-200)',
              }}
            >
              <input
                className="form-input"
                style={{ flex: '1 1 240px', padding: '8px 12px', fontSize: '0.875rem' }}
                placeholder="Search by name, phone, ref, or keyword..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              {statusFilterOptions[activeTab] && (
                <select
                  className="form-select"
                  style={{ width: 'auto', minWidth: '170px', padding: '8px 12px', fontSize: '0.875rem' }}
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                >
                  <option value="">All {activeTab === 'faqs' ? 'Categories' : 'Statuses'}</option>
                  {statusFilterOptions[activeTab].map(opt => (
                    <option key={opt} value={opt}>
                      {opt.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              )}
              <button
                className="btn btn--secondary btn--sm"
                onClick={() => loadData(token, activeTab, statusFilter)}
                disabled={loading}
              >
                {loading ? 'Refreshing...' : '↻ Refresh'}
              </button>
              {activeTab === 'faqs' && (
                <button className="btn btn--primary btn--sm" onClick={() => openFaqEditor()}>
                  + Add FAQ
                </button>
              )}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && stats && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
                <h2 style={{ margin: 0 }}>Dashboard Overview</h2>
                <button className="btn btn--secondary btn--sm" onClick={() => loadData(token, 'overview')} disabled={loading}>
                  {loading ? 'Refreshing...' : '↻ Refresh Stats'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-4)' }}>
                {[
                  { label: 'Pending Handovers', value: stats.pending_handovers, color: '#dc2626', icon: '📞', tab: 'handovers' as AdminTab },
                  { label: 'Open Enquiries', value: stats.open_enquiries, color: '#2563eb', icon: '📋', tab: 'enquiries' as AdminTab },
                  { label: 'Pending Demo Classes', value: stats.pending_demo_requests, color: '#7c3aed', icon: '🎯', tab: 'demos' as AdminTab },
                  { label: 'Open Support Tickets', value: stats.open_complaints, color: '#d97706', icon: '🎫', tab: 'complaints' as AdminTab },
                  { label: 'Published FAQs', value: stats.published_faqs, color: '#059669', icon: '📚', tab: 'faqs' as AdminTab },
                  { label: 'AI Chat Sessions', value: stats.total_conversations, color: '#0f2044', icon: '💬' },
                  { label: 'Helpful Ratings', value: stats.helpful_feedback, color: '#10b981', icon: '👍' },
                  { label: 'Not Helpful Ratings', value: stats.not_helpful_feedback, color: '#64748b', icon: '👎' },
                ].map(card => (
                  <div
                    key={card.label}
                    className="card"
                    onClick={() => card.tab && switchTab(card.tab)}
                    style={{
                      cursor: card.tab ? 'pointer' : 'default',
                      borderLeft: `4px solid ${card.color}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--clr-gray-500)', marginBottom: '4px' }}>{card.label}</div>
                      <div style={{ fontSize: '2rem', fontWeight: 800, color: card.color, lineHeight: 1.1 }}>{card.value}</div>
                    </div>
                    <span style={{ fontSize: '1.75rem', opacity: 0.85 }}>{card.icon}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HANDOVERS TAB */}
          {activeTab === 'handovers' && (
            <div className="card" style={{ overflowX: 'auto' }}>
              <h3 style={{ marginBottom: 'var(--space-4)' }}>Counselor Callback & Handovers ({filteredHandovers.length})</h3>
              {filteredHandovers.length === 0 ? (
                <p style={{ color: 'var(--clr-gray-500)' }}>No handover requests matching your filter.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--clr-gray-200)', color: 'var(--clr-gray-600)' }}>
                      <th style={{ padding: '10px 8px' }}>Who to Contact</th>
                      <th style={{ padding: '10px 8px' }}>Method</th>
                      <th style={{ padding: '10px 8px' }}>Chat Context / Summary</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHandovers.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--clr-gray-100)', verticalAlign: 'top' }}>
                        <td style={{ padding: '12px 8px', minWidth: '180px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--clr-gray-900)' }}>
                            {item.customer_name || 'Visitor (Name not shared)'}
                          </div>
                          {item.customer_phone ? (
                            <a
                              href={`tel:${item.customer_phone}`}
                              style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--clr-blue)' }}
                            >
                              📞 {item.customer_phone}
                            </a>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: '#b45309', background: '#fffbeb', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '2px' }}>
                              No phone provided
                            </span>
                          )}
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-400)', marginTop: '4px' }}>
                            {formatDateTime(item.created_at)}
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px', textTransform: 'capitalize' }}>
                          {item.preferred_contact_method}
                          {item.last_intent && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-500)' }}>
                              Intent: {item.last_intent}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px', maxWidth: '340px' }}>
                          <div style={{ fontSize: '0.8125rem', color: 'var(--clr-gray-700)', lineHeight: 1.5 }}>
                            {item.conversation_summary || 'Direct callback request (no chat messages).'}
                          </div>
                          {item.admin_notes && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-blue)', marginTop: '4px' }}>
                              Note: {item.admin_notes}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ marginBottom: '6px' }}><StatusPill status={item.status} /></div>
                          <select
                            className="form-select"
                            style={{ padding: '4px 8px', fontSize: '0.8125rem' }}
                            value={item.status}
                            onChange={e => handleStatusUpdate('handover', item.id, e.target.value)}
                          >
                            <option value="pending">pending</option>
                            <option value="in_progress">in_progress</option>
                            <option value="resolved">resolved</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <button
                            className="btn btn--secondary btn--sm"
                            onClick={() =>
                              setEditingNote({
                                type: 'handover',
                                id: item.id,
                                title: `Handover #${item.id} (${item.customer_name || 'Visitor'})`,
                                notes: item.admin_notes || '',
                              })
                            }
                          >
                            Notes
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ENQUIRIES TAB */}
          {activeTab === 'enquiries' && (
            <div className="card" style={{ overflowX: 'auto' }}>
              <h3 style={{ marginBottom: 'var(--space-4)' }}>Admission Enquiries ({filteredEnquiries.length})</h3>
              {filteredEnquiries.length === 0 ? (
                <p style={{ color: 'var(--clr-gray-500)' }}>No enquiries found.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--clr-gray-200)', color: 'var(--clr-gray-600)' }}>
                      <th style={{ padding: '10px 8px' }}>Student / Parent</th>
                      <th style={{ padding: '10px 8px' }}>Course</th>
                      <th style={{ padding: '10px 8px' }}>Message & Callback</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEnquiries.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--clr-gray-100)', verticalAlign: 'top' }}>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 700 }}>{item.name}</div>
                          <a href={`tel:${item.phone}`} style={{ fontSize: '0.8125rem', color: 'var(--clr-blue)' }}>
                            📞 {item.phone}
                          </a>
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-400)' }}>
                            {formatDateTime(item.created_at)}
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px' }}>{item.course_interest || '—'}</td>
                        <td style={{ padding: '12px 8px', maxWidth: '300px' }}>
                          <div>{item.message || '—'}</div>
                          {item.preferred_callback_time && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-500)' }}>
                              Preferred: {item.preferred_callback_time}
                            </div>
                          )}
                          {item.admin_notes && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-blue)', marginTop: '4px' }}>
                              Note: {item.admin_notes}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ marginBottom: '6px' }}><StatusPill status={item.status} /></div>
                          <select
                            className="form-select"
                            style={{ padding: '4px 8px', fontSize: '0.8125rem' }}
                            value={item.status}
                            onChange={e => handleStatusUpdate('enquiry', item.id, e.target.value)}
                          >
                            <option value="new">new</option>
                            <option value="contacted">contacted</option>
                            <option value="follow_up">follow_up</option>
                            <option value="resolved">resolved</option>
                            <option value="closed">closed</option>
                          </select>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <button
                            className="btn btn--secondary btn--sm"
                            onClick={() =>
                              setEditingNote({
                                type: 'enquiry',
                                id: item.id,
                                title: `Enquiry from ${item.name}`,
                                notes: item.admin_notes || '',
                              })
                            }
                          >
                            Notes
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* DEMOS TAB */}
          {activeTab === 'demos' && (
            <div className="card" style={{ overflowX: 'auto' }}>
              <h3 style={{ marginBottom: 'var(--space-4)' }}>Demo Class Requests ({filteredDemos.length})</h3>
              {filteredDemos.length === 0 ? (
                <p style={{ color: 'var(--clr-gray-500)' }}>No demo requests found.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--clr-gray-200)', color: 'var(--clr-gray-600)' }}>
                      <th style={{ padding: '10px 8px' }}>Student / Parent</th>
                      <th style={{ padding: '10px 8px' }}>Course</th>
                      <th style={{ padding: '10px 8px' }}>Preferred Slot</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDemos.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--clr-gray-100)', verticalAlign: 'top' }}>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 700 }}>{item.name}</div>
                          <a href={`tel:${item.phone}`} style={{ fontSize: '0.8125rem', color: 'var(--clr-blue)' }}>
                            📞 {item.phone}
                          </a>
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-400)' }}>
                            {formatDateTime(item.created_at)}
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px' }}>{item.course_interest || '—'}</td>
                        <td style={{ padding: '12px 8px' }}>
                          <div>{[item.preferred_date, item.preferred_time].filter(Boolean).join(' • ') || '—'}</div>
                          {item.admin_notes && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-blue)', marginTop: '4px' }}>
                              Note: {item.admin_notes}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ marginBottom: '6px' }}><StatusPill status={item.status} /></div>
                          <select
                            className="form-select"
                            style={{ padding: '4px 8px', fontSize: '0.8125rem' }}
                            value={item.status}
                            onChange={e => handleStatusUpdate('demo', item.id, e.target.value)}
                          >
                            <option value="requested">requested</option>
                            <option value="confirmed">confirmed</option>
                            <option value="completed">completed</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <button
                            className="btn btn--secondary btn--sm"
                            onClick={() =>
                              setEditingNote({
                                type: 'demo',
                                id: item.id,
                                title: `Demo Request: ${item.name}`,
                                notes: item.admin_notes || '',
                              })
                            }
                          >
                            Notes
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* COMPLAINTS TAB */}
          {activeTab === 'complaints' && (
            <div className="card" style={{ overflowX: 'auto' }}>
              <h3 style={{ marginBottom: 'var(--space-4)' }}>Support Tickets ({filteredComplaints.length})</h3>
              {filteredComplaints.length === 0 ? (
                <p style={{ color: 'var(--clr-gray-500)' }}>No support tickets found.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--clr-gray-200)', color: 'var(--clr-gray-600)' }}>
                      <th style={{ padding: '10px 8px' }}>Ticket</th>
                      <th style={{ padding: '10px 8px' }}>Contact</th>
                      <th style={{ padding: '10px 8px' }}>Issue Details</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComplaints.map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--clr-gray-100)', verticalAlign: 'top' }}>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 700 }}>{item.ticket_ref}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-500)' }}>
                            {item.category} • {item.priority}
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 600 }}>{item.customer_name}</div>
                          {item.customer_phone && (
                            <a href={`tel:${item.customer_phone}`} style={{ fontSize: '0.8125rem', color: 'var(--clr-blue)' }}>
                              📞 {item.customer_phone}
                            </a>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px', maxWidth: '300px' }}>
                          <div>{item.description}</div>
                          {item.assigned_agent && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-gray-600)', marginTop: '4px' }}>
                              Assigned: {item.assigned_agent}
                            </div>
                          )}
                          {item.resolution_notes && (
                            <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '2px' }}>
                              Resolution: {item.resolution_notes}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ marginBottom: '6px' }}><StatusPill status={item.status} /></div>
                          <select
                            className="form-select"
                            style={{ padding: '4px 8px', fontSize: '0.8125rem' }}
                            value={item.status}
                            onChange={e => handleStatusUpdate('complaint', item.id, e.target.value)}
                          >
                            <option value="open">open</option>
                            <option value="in_progress">in_progress</option>
                            <option value="awaiting_response">awaiting_response</option>
                            <option value="resolved">resolved</option>
                            <option value="closed">closed</option>
                          </select>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <button
                            className="btn btn--secondary btn--sm"
                            onClick={() =>
                              setEditingNote({
                                type: 'complaint',
                                id: item.id,
                                title: `Ticket ${item.ticket_ref}`,
                                notes: item.admin_notes || '',
                                assignedAgent: item.assigned_agent || '',
                                resolutionNotes: item.resolution_notes || '',
                              })
                            }
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* FAQS TAB */}
          {activeTab === 'faqs' && (
            <div className="card">
              <h3 style={{ marginBottom: 'var(--space-4)' }}>Knowledge Base FAQs ({filteredFaqs.length})</h3>

              {showFaqForm && (
                <form
                  onSubmit={handleSaveFaq}
                  style={{
                    background: 'var(--clr-gray-50)',
                    padding: 'var(--space-4)',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: 'var(--space-6)',
                    border: '1px solid var(--clr-gray-200)',
                  }}
                >
                  <h4 style={{ marginBottom: 'var(--space-3)' }}>
                    {editingFaqId ? 'Edit FAQ' : 'Create New FAQ'}
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                    {!editingFaqId && (
                      <div className="form-group">
                        <label className="form-label">FAQ Code (optional)</label>
                        <input
                          className="form-input"
                          placeholder="e.g., FAQ-NEW-01"
                          value={faqCode}
                          onChange={e => setFaqCode(e.target.value)}
                        />
                      </div>
                    )}
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select className="form-select" value={faqCategory} onChange={e => setFaqCategory(e.target.value)}>
                        <option value="courses">courses</option>
                        <option value="fees">fees</option>
                        <option value="timings">timings</option>
                        <option value="admissions">admissions</option>
                        <option value="faculty">faculty</option>
                        <option value="location">location</option>
                        <option value="general">general</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Question</label>
                    <input
                      className="form-input"
                      value={faqQuestion}
                      onChange={e => setFaqQuestion(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Answer</label>
                    <textarea
                      className="form-textarea"
                      rows={3}
                      value={faqAnswer}
                      onChange={e => setFaqAnswer(e.target.value)}
                      required
                    />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: 'var(--space-3)', fontSize: '0.875rem' }}>
                    <input type="checkbox" checked={faqPublished} onChange={e => setFaqPublished(e.target.checked)} />
                    Published on AI Chatbot & Help Center
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn btn--primary btn--sm" disabled={savingFaq}>
                      {savingFaq ? 'Saving...' : 'Save FAQ'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => {
                        setShowFaqForm(false);
                        setEditingFaqId(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {filteredFaqs.map(faq => (
                  <div
                    key={faq.id}
                    style={{
                      padding: 'var(--space-4)',
                      border: '1px solid var(--clr-gray-200)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 'var(--space-4)',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap' }}>
                        <span className="badge badge--info">{faq.category}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--clr-gray-500)' }}>{faq.faq_code}</span>
                        <span className={`badge ${faq.is_published ? 'badge--success' : 'badge--warning'}`}>
                          {faq.is_published ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, marginBottom: '4px' }}>{faq.question}</div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--clr-gray-600)' }}>{faq.answer}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                      <button className="btn btn--secondary btn--sm" onClick={() => openFaqEditor(faq)}>
                        Edit
                      </button>
                      <button className="btn btn--secondary btn--sm" onClick={() => handleToggleFaqPublish(faq)}>
                        {faq.is_published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        className="btn btn--outline btn--sm"
                        style={{ color: 'var(--clr-danger)', borderColor: 'var(--clr-danger)' }}
                        onClick={() => handleDeleteFaq(faq.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Admin Notes / Ticket Management Modal */}
      {editingNote && (
        <div className="modal-overlay" onClick={() => setEditingNote(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <h3 style={{ margin: 0 }}>{editingNote.title}</h3>
              <button
                className="btn btn--sm"
                style={{ background: 'var(--clr-gray-100)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', padding: 0 }}
                onClick={() => setEditingNote(null)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveNote}>
              {editingNote.type === 'complaint' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Assigned Staff / Counselor</label>
                    <input
                      className="form-input"
                      placeholder="e.g., Academic Coordinator"
                      value={editingNote.assignedAgent || ''}
                      onChange={e => setEditingNote({ ...editingNote, assignedAgent: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Resolution Summary</label>
                    <textarea
                      className="form-textarea"
                      rows={2}
                      placeholder="What action resolved this ticket?"
                      value={editingNote.resolutionNotes || ''}
                      onChange={e => setEditingNote({ ...editingNote, resolutionNotes: e.target.value })}
                    />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Internal Admin Notes</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="Add call log or follow-up notes..."
                  value={editingNote.notes}
                  onChange={e => setEditingNote({ ...editingNote, notes: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setEditingNote(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary btn--sm">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
