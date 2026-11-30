// src/components/ChatWidget.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { chatApi, feedbackApi, handoverApi } from '../services/api';
import type { ChatMessage, SuggestedAction, ChatResponse } from '../types';

interface ChatWidgetProps {
  onOpenEnquiry?: () => void;
  onOpenDemo?: () => void;
  onOpenComplaint?: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  body: "Hello! 👋 I'm Vidya, the AI advisor for **Future Vision Classes**.\n\nI can instantly answer questions about our IIT-JEE, NEET, and board coaching programs, batch timings, fee structures, and more.\n\nWhat can I help you with today?",
  created_at: new Date().toISOString(),
  suggestedActions: [
    { label: '📚 Our Courses', message: 'What courses do you offer?' },
    { label: '💰 Fees & Batches', message: 'What are the fees?' },
    { label: '👨‍🏫 Our Faculty', message: 'Who are your teachers?' },
    { label: '🏆 Top Scorers', message: 'Who are your top scorers?' },
    { label: '🎯 Book Free Demo', message: 'I want to book a demo class' },
  ],
};

/* ---- Markdown-like renderer (bold + newlines) ---- */
const renderBody = (text: string) => {
  return text.split('\n').map((line, li) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <span key={li}>
        {parts.map((part, pi) =>
          part.startsWith('**') && part.endsWith('**')
            ? <strong key={pi}>{part.slice(2, -2)}</strong>
            : part
        )}
        {li < text.split('\n').length - 1 && <br />}
      </span>
    );
  });
};

export const ChatWidget: React.FC<ChatWidgetProps> = ({ onOpenEnquiry, onOpenDemo, onOpenComplaint }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<Set<string>>(new Set());
  const [, setError] = useState<string | null>(null);
  const [showHandoverForm, setShowHandoverForm] = useState(false);
  const [handoverSubmitted, setHandoverSubmitted] = useState(false);
  const [handoverName, setHandoverName] = useState('');
  const [handoverPhone, setHandoverPhone] = useState('');
  const [handoverMethod, setHandoverMethod] = useState('phone');
  const [handoverError, setHandoverError] = useState('');
  const [submittingHandover, setSubmittingHandover] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, messages, scrollToBottom]);

  const resetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setSessionToken(null);
    setFeedbackGiven(new Set());
    setError(null);
    setShowHandoverForm(false);
    setHandoverSubmitted(false);
    setHandoverName('');
    setHandoverPhone('');
    setHandoverError('');
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    setError(null);
    setShowHandoverForm(false);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'customer',
      body: text.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatApi.sendMessage({
        message: text.trim(),
        session_token: sessionToken || undefined,
      }) as ChatResponse;

      if (!sessionToken && response.session_token) {
        setSessionToken(response.session_token);
      }

      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        body: response.reply,
        intent: response.intent,
        created_at: new Date().toISOString(),
        suggestedActions: response.suggested_actions,
      };

      setMessages(prev => [...prev, botMessage]);

      if (response.handover && !handoverSubmitted) {
        setTimeout(() => setShowHandoverForm(true), 600);
      }

      if (response.intent === 'enquiry') setTimeout(() => onOpenEnquiry?.(), 1600);
      else if (response.intent === 'demo_request') setTimeout(() => onOpenDemo?.(), 1600);
      else if (response.intent === 'complaint') setTimeout(() => onOpenComplaint?.(), 1600);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection error. Please try again.';
      setError(msg);
      setMessages(prev => [
        ...prev,
        { id: `err-${Date.now()}`, sender: 'bot', body: `⚠️ ${msg}`, created_at: new Date().toISOString() },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  const giveFeedback = async (messageId: string, rating: 'helpful' | 'not_helpful') => {
    if (feedbackGiven.has(messageId)) return;
    try {
      await feedbackApi.submit({ session_token: sessionToken || undefined, rating });
      setFeedbackGiven(prev => new Set([...prev, messageId]));
    } catch { /* silent */ }
  };

  const submitHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    setHandoverError('');
    if (!handoverName.trim() || !handoverPhone.trim()) {
      setHandoverError('Please enter your name and mobile number.');
      return;
    }
    setSubmittingHandover(true);
    try {
      await handoverApi.create({
        session_token: sessionToken || undefined,
        customer_name: handoverName.trim(),
        customer_phone: handoverPhone.trim(),
        preferred_contact_method: handoverMethod,
      });
      setHandoverSubmitted(true);
      setShowHandoverForm(false);
      setMessages(prev => [
        ...prev,
        {
          id: `hok-${Date.now()}`,
          sender: 'bot',
          body: `✅ Noted! Our counselor will call **${handoverName.trim()}** on **${handoverPhone.trim()}** soon. Feel free to ask anything else meanwhile!`,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setHandoverError(err instanceof Error ? err.message : 'Enter a valid 10-digit Indian mobile number.');
    } finally {
      setSubmittingHandover(false);
    }
  };

  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  /* ---- RENDER ---- */
  return (
    <div className="cw-root" role="complementary" aria-label="Future Vision Classes AI chat">
      {/* FAB toggle */}
      <button
        className={`cw-fab ${isOpen ? 'cw-fab--open' : ''}`}
        onClick={() => setIsOpen(v => !v)}
        aria-label="Open AI academic advisor chat"
        aria-expanded={isOpen}
      >
        <span className="cw-fab__icon">{isOpen ? '✕' : '✦'}</span>
        {!isOpen && <span className="cw-fab__label">Ask AI</span>}
      </button>

      {/* Chat window */}
      {isOpen && (
        <div className="cw-window" role="dialog" aria-modal="true" aria-label="Vidya — Future Vision AI Advisor">
          {/* Header */}
          <div className="cw-header">
            <div className="cw-header__avatar">
              <span>🎓</span>
            </div>
            <div className="cw-header__info">
              <div className="cw-header__name">Vidya — AI Advisor</div>
              <div className="cw-header__sub">
                <span className="cw-online-dot" />
                Future Vision Classes • Online 24/7
              </div>
            </div>
            <div className="cw-header__actions">
              {!handoverSubmitted && (
                <button
                  className="cw-icon-btn"
                  title="Request counselor callback"
                  onClick={() => setShowHandoverForm(v => !v)}
                >
                  📞
                </button>
              )}
              <button className="cw-icon-btn" title="New conversation" onClick={resetChat}>
                ↺
              </button>
              <button className="cw-icon-btn cw-icon-btn--close" onClick={() => setIsOpen(false)} aria-label="Close chat">
                ✕
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="cw-messages" role="log" aria-live="polite">
            {messages.map((msg) => (
              <div key={msg.id} className={`cw-msg-group cw-msg-group--${msg.sender}`}>
                {/* Avatar (bot only) */}
                {msg.sender === 'bot' && (
                  <div className="cw-avatar" aria-hidden="true">V</div>
                )}

                <div className="cw-msg-body">
                  <div className={`cw-bubble cw-bubble--${msg.sender}`}>
                    {renderBody(msg.body)}
                  </div>
                  <div className={`cw-time cw-time--${msg.sender}`}>{fmt(msg.created_at)}</div>

                  {/* Quick-reply chips */}
                  {msg.sender === 'bot' && msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="cw-chips">
                      {msg.suggestedActions.map((a: SuggestedAction) => (
                        <button
                          key={a.label}
                          className="cw-chip"
                          onClick={() => sendMessage(a.message)}
                          disabled={isLoading}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Feedback */}
                  {msg.sender === 'bot' && msg.id !== 'welcome' && !msg.id.startsWith('err') && (
                    <div className="cw-feedback">
                      <span className="cw-feedback__label">Was this helpful?</span>
                      <button
                        className={`cw-fb-btn ${feedbackGiven.has(msg.id) ? 'cw-fb-btn--yes' : ''}`}
                        onClick={() => giveFeedback(msg.id, 'helpful')}
                        disabled={feedbackGiven.has(msg.id)}
                        title="Helpful"
                      >👍</button>
                      <button
                        className={`cw-fb-btn ${feedbackGiven.has(msg.id) ? 'cw-fb-btn--no' : ''}`}
                        onClick={() => giveFeedback(msg.id, 'not_helpful')}
                        disabled={feedbackGiven.has(msg.id)}
                        title="Not helpful"
                      >👎</button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Typing dots */}
            {isLoading && (
              <div className="cw-msg-group cw-msg-group--bot">
                <div className="cw-avatar" aria-hidden="true">V</div>
                <div className="cw-typing" aria-label="AI is typing">
                  <span /><span /><span />
                </div>
              </div>
            )}

            {/* Inline callback form */}
            {showHandoverForm && !handoverSubmitted && (
              <div className="cw-callback-card">
                <div className="cw-callback-card__header">
                  <span>📞</span>
                  <div>
                    <div className="cw-callback-card__title">Request Counselor Callback</div>
                    <div className="cw-callback-card__sub">Our team will call you within 1 working day.</div>
                  </div>
                </div>
                {handoverError && <div className="cw-callback-card__error">{handoverError}</div>}
                <form onSubmit={submitHandover} className="cw-callback-form">
                  <input
                    className="cw-callback-input"
                    placeholder="Full Name *"
                    value={handoverName}
                    onChange={e => setHandoverName(e.target.value)}
                    required
                  />
                  <input
                    className="cw-callback-input"
                    placeholder="Mobile Number (10-digit) *"
                    value={handoverPhone}
                    onChange={e => setHandoverPhone(e.target.value)}
                    required
                  />
                  <select
                    className="cw-callback-select"
                    value={handoverMethod}
                    onChange={e => setHandoverMethod(e.target.value)}
                  >
                    <option value="phone">📞 Phone Call</option>
                    <option value="whatsapp">💬 WhatsApp</option>
                    <option value="callback">📲 Callback</option>
                  </select>
                  <div className="cw-callback-actions">
                    <button type="submit" className="cw-callback-submit" disabled={submittingHandover}>
                      {submittingHandover ? 'Sending…' : 'Request Callback'}
                    </button>
                    <button type="button" className="cw-callback-dismiss" onClick={() => setShowHandoverForm(false)}>
                      Maybe later
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input bar */}
          <div className="cw-input-bar">
            <div className="cw-input-row">
              <textarea
                ref={inputRef}
                className="cw-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about JEE, NEET, fees, timings…"
                rows={1}
                maxLength={2000}
                disabled={isLoading}
                aria-label="Type your message"
              />
              <button
                className="cw-send"
                onClick={() => sendMessage(input)}
                disabled={isLoading || !input.trim()}
                aria-label="Send"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
            <p className="cw-disclaimer">Powered by AI • Future Vision Classes, Sonipat</p>
          </div>
        </div>
      )}
    </div>
  );
};
