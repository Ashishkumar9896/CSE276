// src/App.tsx
import React, { useEffect, useState } from 'react';
import { ChatWidget } from './components/ChatWidget';
import { EnquiryForm } from './components/EnquiryForm';
import { DemoRequestForm } from './components/DemoRequestForm';
import { ComplaintForm } from './components/ComplaintForm';
import { AdminPortal } from './components/AdminPortal';
import { faqApi } from './services/api';
import type { FAQ } from './types';

interface QuizQuestion {
  subject: string;
  by: string;
  question: string;
  options: string[];
  answerIdx: number;
  tip: string;
}

const BRAIN_TEASERS: QuizQuestion[] = [
  {
    subject: '⚡ Physics',
    by: 'Mr. CarryMinati',
    question: 'A ball is thrown vertically upward. At its highest point, what are its velocity and acceleration?',
    options: ['v = 0, a = 0', 'v = 0, a = g downward', 'v = g, a = 0', 'v = 9.8 m/s, a = 9.8'],
    answerIdx: 1,
    tip: 'Velocity stops momentarily (v = 0), but gravity never takes a break (a = 9.8 m/s² downward)!',
  },
  {
    subject: '🧪 Chemistry',
    by: 'Mr. Narender Modi',
    question: 'Which gas turns moist red litmus paper blue and has a sharp pungent smell?',
    options: ['CO₂ (Carbon Dioxide)', 'SO₂ (Sulphur Dioxide)', 'NH₃ (Ammonia)', 'Cl₂ (Chlorine)'],
    answerIdx: 2,
    tip: 'Ammonia (NH₃) is basic in nature — bases turn red litmus Blue (B for Base, B for Blue)!',
  },
  {
    subject: '📐 Maths',
    by: 'Mr. Rahul Gandhi',
    question: 'If sin θ + cos θ = √2 (for 0° < θ < 90°), what is the value of θ?',
    options: ['30°', '45°', '60°', '90°'],
    answerIdx: 1,
    tip: 'At 45°, sin 45° + cos 45° = 1/√2 + 1/√2 = 2/√2 = √2. Classic JEE speed trick!',
  },
];

const PROGRAMS = [
  {
    id: '2yr',
    track: 'jee-neet',
    badge: 'Flagship 2-Year',
    badgeColor: '#dbeafe',
    badgeText: '#1d4ed8',
    accent: '#2563eb',
    title: '2-Year Integrated (10th Passed)',
    fee: '₹1.75 Lakh',
    period: 'Total 2 Years',
    desc: 'Complete IIT-JEE (Main & Advanced) or NEET-UG mastery for students entering Class 11.',
    points: [
      'Class 11th & 12th Board + Competitive Syllabus',
      'Daily Practice Problem (DPP) Booklets',
      '50+ All-India Test Series (AITS) Mock Exams',
      '1-on-1 Doubt Clinics after every class',
    ],
    footer: 'JEE / NEET Track',
  },
  {
    id: '1yr',
    track: 'jee-neet',
    badge: 'Target / Dropper',
    badgeColor: '#d1fae5',
    badgeText: '#065f46',
    accent: '#059669',
    title: '1-Year Intensive JEE & NEET',
    fee: '₹90,000',
    period: '1 Year',
    desc: 'High-intensity rank booster coaching for Class 12 appearing & dropper/repeater students.',
    points: [
      'Daily 4-Hour Concept + Problem Solving',
      'Speed & Accuracy CBT Clinics',
      'Formula Sheets & Rapid Revision Maps',
      'Weekly Rank Benchmarking Tests',
    ],
    footer: 'Morning / Evening',
  },
  {
    id: '11-12',
    track: '11-12',
    badge: 'Classes 11 & 12',
    badgeColor: '#fef3c7',
    badgeText: '#92400e',
    accent: '#d97706',
    title: 'Board + Competitive (PCM / PCB)',
    fee: '₹20,000',
    period: 'Per Subject / Year',
    desc: 'Pick Physics, Chemistry, Maths, or Biology — master NCERT boards and entrance numericals together.',
    points: [
      'PCM (Engineering) or PCB (Medical) tracks',
      'NCERT Line-by-Line + Numericals',
      'Weekly Board-Style Subjective Tests',
      'Evening timings suited to school hours',
    ],
    footer: 'Modular Subjects',
  },
  {
    id: '9-10',
    track: '9-10',
    badge: 'Classes 9 & 10',
    badgeColor: '#ede9fe',
    badgeText: '#5b21b6',
    accent: '#7c3aed',
    title: 'Foundation & Boards (9th & 10th)',
    fee: '₹10,000',
    period: 'Per Subject / Year',
    desc: 'Strong Science, Maths & English fundamentals for 95%+ board results and early Olympiads.',
    points: [
      'Science, Maths & English (₹10k / subj / yr)',
      'Full 3-Subject Bundle at ₹30,000 / yr',
      'NCERT Depth + Board Answer Writing',
      'NTSE, PRMO & Junior Olympiad Prep',
    ],
    footer: 'Evening Batches',
  },
];

const FACULTY_LIST = [
  {
    id: 'carry',
    name: 'Mr. CarryMinati',
    subject: 'Physics',
    emoji: '⚡',
    avatar: '👨‍🔬',
    bg: '#eff6ff',
    accent: '#1d4ed8',
    tagline: 'Makes Mechanics & Electrodynamics click in seconds.',
    style: 'High-energy visual derivations, real-life analogies & zero rote memorization.',
    funFact: 'Known for turning toughest rotational motion sums into 30-second shortcuts!',
  },
  {
    id: 'modi',
    name: 'Mr. Narender Modi',
    subject: 'Chemistry',
    emoji: '🧪',
    avatar: '👨‍🔬',
    bg: '#ecfdf5',
    accent: '#059669',
    tagline: 'Organic mechanisms & Inorganic trends made unforgettable.',
    style: 'Story-driven reaction maps, NCERT line mastery & memory mnemonics.',
    funFact: 'Students remember entire periodic trends after just one lecture!',
  },
  {
    id: 'rahul',
    name: 'Mr. Rahul Gandhi',
    subject: 'Mathematics',
    emoji: '📐',
    avatar: '👨‍💼',
    bg: '#fefce8',
    accent: '#b45309',
    tagline: 'Calculus, Algebra & Geometry solved with crystal clarity.',
    style: 'Step-by-step multiple approaches: Board full-marks method + JEE 1-line trick.',
    funFact: 'Believes any student can fall in love with Calculus once graphs make sense.',
  },
  {
    id: 'xyz',
    name: 'Mr. XYZ',
    subject: 'Biology',
    emoji: '🌱',
    avatar: '👨‍🏫',
    bg: '#f5f3ff',
    accent: '#7c3aed',
    tagline: '360/360 NEET Biology strategy built straight from NCERT.',
    style: 'Diagram drills, Genetics flowcharts & rapid-fire revision quizzes every Friday.',
    funFact: 'Has every single NCERT diagram annotated for quick last-week revision!',
  },
];

const SHIFTS = [
  {
    id: 'morning',
    label: '🌅 Morning Shift',
    time: '8:00 AM – 12:00 PM',
    who: '1-Year Target, Dropper & Full-Time JEE/NEET Aspirants',
    highlights: [
      'Two 90-minute deep-dive concept lectures daily',
      '45-minute supervised DPP solving & doubt clinic',
      'Quiet library & study desk access post-class',
    ],
    badge: 'High Focus Batch',
    color: '#dbeafe',
  },
  {
    id: 'evening',
    label: '🌇 School Evening',
    time: '4:00 PM – 7:30 PM',
    who: 'School-Going Students (Classes 9, 10, 11 & 12)',
    highlights: [
      'Relaxed start after school hours with light break',
      'Balances CBSE/HBSE board syllabus with competitive prep',
      'Small 1:20 batch size so every student is noticed',
    ],
    badge: 'Most Popular',
    color: '#fef3c7',
  },
  {
    id: 'weekend',
    label: '🧪 Weekend Arena',
    time: '9:00 AM – 2:00 PM (Sat–Sun)',
    who: 'Mock Tests, Error Analysis & 1-on-1 Doubt Clinics',
    highlights: [
      'Full-syllabus CBT & OMR practice tests',
      'Live paper discussion with subject teachers',
      'Parents-faculty monthly progress check-in',
    ],
    badge: 'Exam Readiness',
    color: '#d1fae5',
  },
];

export const App: React.FC = () => {
  const [activeModal, setActiveModal] = useState<'enquiry' | 'demo' | 'complaint' | null>(null);
  const [showAdmin, setShowAdmin] = useState<boolean>(
    () => window.location.hash === '#admin' || window.location.pathname === '/admin'
  );

  useEffect(() => {
    const onHashChange = () => {
      setShowAdmin(window.location.hash === '#admin' || window.location.pathname === '/admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Hero Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  // Programs & Fee Estimator state
  const [programFilter, setProgramFilter] = useState<'all' | '9-10' | '11-12' | 'jee-neet'>('all');
  const [calcProgram, setCalcProgram] = useState<'9-10' | '11-12' | '1yr' | '2yr'>('11-12');
  const [calcSubjects, setCalcSubjects] = useState<string[]>(['Physics', 'Chemistry', 'Maths']);
  const [marksPercent, setMarksPercent] = useState(85);

  // Faculty interactive state
  const [expandedFaculty, setExpandedFaculty] = useState<string | null>('carry');
  const [priyanshiApplause, setPriyanshiApplause] = useState(128);

  // Toppers interactive state
  const [topperFilter, setTopperFilter] = useState<'all' | 'jee' | 'boards'>('all');
  const [cheers, setCheers] = useState<Record<string, number>>({
    ashish_jee: 245,
    kushagra_jee: 42,
    ashish_boards: 184,
    kushagra_boards: 37,
  });

  // Batch shift tab
  const [activeShift, setActiveShift] = useState('evening');

  // FAQ state
  const [faqQuery, setFaqQuery] = useState('courses');
  const [faqResults, setFaqResults] = useState<FAQ[]>([]);
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const term = faqQuery.trim() || 'courses';
    faqApi.search(term)
      .then((items) => {
        if (active && Array.isArray(items)) {
          setFaqResults((items as FAQ[]).slice(0, 6));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [faqQuery]);

  if (showAdmin) {
    return (
      <AdminPortal
        onBack={() => {
          setShowAdmin(false);
          if (window.location.hash === '#admin') {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
      />
    );
  }

  const openChat = () => {
    const toggle = document.querySelector('.cw-fab') as HTMLButtonElement | null;
    toggle?.click();
  };

  // Quiz handlers
  const currentQuiz = BRAIN_TEASERS[quizIdx];
  const handleQuizOption = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    if (idx === currentQuiz.answerIdx) {
      setQuizScore(s => s + 1);
    }
  };
  const nextQuestion = () => {
    setSelectedOpt(null);
    if (quizIdx < BRAIN_TEASERS.length - 1) {
      setQuizIdx(i => i + 1);
    } else {
      setQuizIdx(0);
      setQuizScore(0);
    }
  };

  // Fee calculator computation
  const availableSubjects = calcProgram === '9-10'
    ? ['Science', 'Maths', 'English']
    : ['Physics', 'Chemistry', 'Maths', 'Biology'];

  const handleProgramSwitch = (prog: '9-10' | '11-12' | '1yr' | '2yr') => {
    setCalcProgram(prog);
    if (prog === '9-10') setCalcSubjects(['Science', 'Maths', 'English']);
    if (prog === '11-12') setCalcSubjects(['Physics', 'Chemistry', 'Maths']);
  };

  const toggleCalcSubject = (subj: string) => {
    setCalcSubjects(prev =>
      prev.includes(subj)
        ? (prev.length > 1 ? prev.filter(s => s !== subj) : prev)
        : [...prev, subj]
    );
  };

  const baseFee =
    calcProgram === '9-10' ? calcSubjects.length * 10000 :
    calcProgram === '11-12' ? calcSubjects.length * 20000 :
    calcProgram === '1yr' ? 90000 : 175000;

  const scholarshipRate =
    marksPercent >= 95 ? 0.40 :
    marksPercent >= 90 ? 0.25 :
    marksPercent >= 80 ? 0.15 :
    marksPercent >= 70 ? 0.10 : 0;

  const estimatedPayable = Math.round(baseFee * (1 - scholarshipRate));

  const filteredPrograms = programFilter === 'all'
    ? PROGRAMS
    : PROGRAMS.filter(p => p.track === programFilter);

  const shift = SHIFTS.find(s => s.id === activeShift) || SHIFTS[1];

  const addCheer = (key: string) => {
    setCheers(prev => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  };

  return (
    <div className="fv-page">
      {/* Top Campus Ticker */}
      <div className="fv-topbar">
        🎒 <strong>Admissions Open 2026–27</strong> — Classes 9–12, IIT-JEE &amp; NEET-UG | Merit Scholarships up to <strong>40%+</strong> | Sector 16, Sonipat
      </div>

      {/* Crisp Light Sticky Navbar */}
      <header className="fv-nav">
        <div className="container fv-nav__inner">
          <a href="#" className="fv-brand">
            <div className="fv-brand__badge">🎓</div>
            <div>
              <div className="fv-brand__title">Future Vision Classes</div>
              <div className="fv-brand__sub">Sector 16, Sonipat • Learn &amp; Lead</div>
            </div>
          </a>

          <nav className="fv-nav__links">
            <a href="#programs" className="fv-nav__link">Courses &amp; Fees</a>
            <a href="#faculty" className="fv-nav__link">Teachers</a>
            <a href="#toppers" className="fv-nav__link">Top Scorers</a>
            <a href="#timings" className="fv-nav__link">Batches</a>
            <a href="#faqs" className="fv-nav__link">FAQs</a>
            <button className="fv-nav__link" onClick={() => setActiveModal('complaint')}>
              Support
            </button>
            <button
              className="fv-nav__link"
              onClick={() => {
                window.location.hash = '#admin';
                setShowAdmin(true);
              }}
            >
              Admin
            </button>
            <button className="fv-btn fv-btn--white fv-btn--sm" onClick={() => setActiveModal('enquiry')}>
              Enquire
            </button>
            <button className="fv-btn fv-btn--amber fv-btn--sm" onClick={() => setActiveModal('demo')}>
              Book Free Demo
            </button>
          </nav>
        </div>
      </header>

      {/* Interactive Hero Section */}
      <section className="fv-hero">
        <div className="container fv-hero__grid">
          {/* Left Copy & Quick Actions */}
          <div>
            <div className="fv-pill">✨ Sonipat&apos;s Student-First Coaching Hub</div>
            <h1 className="fv-hero__title">
              Learn Smarter. <span className="fv-hero__highlight">Crack JEE, NEET</span> &amp; Boards With Confidence.
            </h1>
            <p className="fv-hero__desc">
              Small batches of 20 students, concept-first classes by teachers students actually love learning from,
              daily practice sheets (DPPs), and weekly mock tests that build real exam confidence.
            </p>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button className="fv-btn fv-btn--primary" onClick={() => setActiveModal('demo')}>
                🎯 Book a Free Trial Class
              </button>
              <a href="#calculator" className="fv-btn fv-btn--amber">
                🧮 Fee &amp; Scholarship Calc
              </a>
              <button className="fv-btn fv-btn--white" onClick={openChat}>
                💬 Ask Vidya
              </button>
            </div>

            <div className="fv-hero__stats">
              <div className="fv-stat-chip">
                <strong>1 : 20</strong>
                <span>Personal Attention Ratio</span>
              </div>
              <div className="fv-stat-chip">
                <strong>95%+</strong>
                <span>Board Excellence Rate</span>
              </div>
              <div className="fv-stat-chip">
                <strong>50+ Tests</strong>
                <span>CBT &amp; Board Practice</span>
              </div>
              <div className="fv-stat-chip">
                <strong>15+ Yrs</strong>
                <span>Sonipat Campus Legacy</span>
              </div>
            </div>
          </div>

          {/* Right Interactive Daily Brain Teaser Quiz */}
          <div className="fv-quiz-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ background: '#dbeafe', color: '#1d4ed8', fontWeight: 800, fontSize: '0.75rem', padding: '4px 10px', borderRadius: '999px' }}>
                🧠 60-Sec Brain Teaser ({quizIdx + 1}/{BRAIN_TEASERS.length})
              </span>
              <span style={{ fontWeight: 800, fontSize: '0.825rem', color: '#059669' }}>
                🔥 Score: {quizScore}/{BRAIN_TEASERS.length}
              </span>
            </div>

            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', marginBottom: '6px' }}>
              {currentQuiz.subject} • Challenge by <strong>{currentQuiz.by}</strong>
            </div>

            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.02rem', color: '#111827', marginBottom: '14px', lineHeight: 1.4 }}>
              {currentQuiz.question}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {currentQuiz.options.map((opt, idx) => {
                const isPicked = selectedOpt === idx;
                const isRight = idx === currentQuiz.answerIdx;
                let cls = 'fv-quiz-opt';
                if (selectedOpt !== null) {
                  if (isRight) cls += ' fv-quiz-opt--correct';
                  else if (isPicked) cls += ' fv-quiz-opt--wrong';
                }
                return (
                  <button
                    key={idx}
                    className={cls}
                    disabled={selectedOpt !== null}
                    onClick={() => handleQuizOption(idx)}
                  >
                    <span>{String.fromCharCode(65 + idx)}. {opt}</span>
                    {selectedOpt !== null && isRight && <span>✅</span>}
                    {selectedOpt !== null && isPicked && !isRight && <span>❌</span>}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div style={{ marginTop: '14px', padding: '12px', borderRadius: '12px', background: '#fefce8', border: '1.5px solid #fde047', fontSize: '0.82rem', color: '#374151' }}>
                <strong>💡 Quick Trick:</strong> {currentQuiz.tip}
                <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <button className="fv-btn fv-btn--amber fv-btn--sm" onClick={nextQuestion}>
                    {quizIdx < BRAIN_TEASERS.length - 1 ? 'Next Question →' : 'Play Again ↻'}
                  </button>
                  <button
                    style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setActiveModal('demo')}
                  >
                    Learn more in a Free Demo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="container" style={{ padding: '48px 16px' }}>
        {/* Programs & Interactive Fee Calculator */}
        <section id="programs" style={{ marginBottom: '64px' }}>
          <div className="fv-sec-head">
            <span className="fv-sec-tag">Transparent Pricing &amp; Tracks</span>
            <h2 className="fv-sec-title">Pick Your Class &amp; Target Batch</h2>
            <p className="fv-sec-desc">
              Filter programs by your grade, or use our interactive calculator below to customize subjects and estimate your scholarship!
            </p>
            <div className="fv-tabs" style={{ marginTop: '18px' }}>
              {[
                { id: 'all', label: '✨ All Programs' },
                { id: '9-10', label: '📗 Class 9–10' },
                { id: '11-12', label: '📘 Class 11–12' },
                { id: 'jee-neet', label: '🎯 JEE & NEET' },
              ].map(t => (
                <button
                  key={t.id}
                  className={`fv-tab ${programFilter === t.id ? 'active' : ''}`}
                  onClick={() => setProgramFilter(t.id as typeof programFilter)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            {filteredPrograms.map(p => (
              <div key={p.id} className="fv-card fv-card--interactive" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderTop: `6px solid ${p.accent}` }}>
                <div>
                  <span style={{ display: 'inline-block', background: p.badgeColor, color: p.badgeText, fontSize: '0.72rem', fontWeight: 800, padding: '3px 10px', borderRadius: '999px', marginBottom: '10px' }}>
                    {p.badge}
                  </span>
                  <h3 style={{ fontSize: '1.15rem', marginBottom: '6px' }}>{p.title}</h3>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: p.accent, marginBottom: '10px' }}>
                    {p.fee} <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#6b7280' }}>/ {p.period}</span>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: '#4b5563', marginBottom: '12px', lineHeight: 1.55 }}>{p.desc}</p>
                  <ul style={{ paddingLeft: '18px', fontSize: '0.82rem', color: '#374151', lineHeight: 1.75, marginBottom: '16px' }}>
                    {p.points.map((pt, idx) => <li key={idx}>{pt}</li>)}
                  </ul>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1.5px dashed #e5e7eb' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#6b7280' }}>{p.footer}</span>
                  <button className="fv-btn fv-btn--amber fv-btn--sm" onClick={() => setActiveModal('demo')}>
                    Book Trial →
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Batch & Scholarship Fee Calculator */}
          <div id="calculator" className="fv-calc">
            <div className="fv-calc__grid">
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#1d4ed8', marginBottom: '4px' }}>
                  🧮 Interactive Estimator
                </div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '14px' }}>
                  Build Your Batch &amp; Check Merit Scholarship
                </h3>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '8px', color: '#374151' }}>1. Choose Program:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {[
                      { id: '9-10', label: 'Class 9–10 (₹10k/subj)' },
                      { id: '11-12', label: 'Class 11–12 (₹20k/subj)' },
                      { id: '1yr', label: '1-Yr JEE/NEET (₹90k)' },
                      { id: '2yr', label: '2-Yr Integrated (₹1.75L)' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        className={`fv-subj-chip ${calcProgram === opt.id ? 'selected' : ''}`}
                        onClick={() => handleProgramSwitch(opt.id as typeof calcProgram)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {(calcProgram === '9-10' || calcProgram === '11-12') && (
                  <div style={{ marginBottom: '14px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '8px', color: '#374151' }}>
                      2. Select Your Subjects (click to toggle):
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {availableSubjects.map(subj => (
                        <button
                          key={subj}
                          className={`fv-subj-chip ${calcSubjects.includes(subj) ? 'selected' : ''}`}
                          onClick={() => toggleCalcSubject(subj)}
                        >
                          {calcSubjects.includes(subj) ? '✓ ' : '+ '}{subj}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                    <span>{(calcProgram === '9-10' || calcProgram === '11-12') ? '3.' : '2.'} Last Class / Pre-Board Marks:</span>
                    <span style={{ color: '#1d4ed8', fontWeight: 800 }}>{marksPercent}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={99}
                    value={marksPercent}
                    onChange={e => setMarksPercent(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#2563eb', cursor: 'pointer' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#6b7280' }}>
                    <span>50%</span>
                    <span>70% (10% off)</span>
                    <span>80% (15% off)</span>
                    <span>90% (25% off)</span>
                    <span>95%+ (40% off)</span>
                  </div>
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '2px solid #111827', borderRadius: '18px', padding: '22px', boxShadow: '4px 4px 0 #111827' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b7280', marginBottom: '6px' }}>Estimated Fee Summary</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '6px' }}>
                  <span>Standard Tuition:</span>
                  <strong>₹{baseFee.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#059669', marginBottom: '12px' }}>
                  <span>Merit Scholarship ({Math.round(scholarshipRate * 100)}%):</span>
                  <strong>− ₹{(baseFee - estimatedPayable).toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ borderTop: '2px dashed #e5e7eb', paddingTop: '12px', marginBottom: '16px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b7280' }}>Estimated Payable:</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, color: '#2563eb', lineHeight: 1.1 }}>
                    ₹{estimatedPayable.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#6b7280', marginTop: '4px' }}>
                    *Final scholarship confirmed at Sonipat center desk.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="fv-btn fv-btn--primary fv-btn--sm" style={{ flex: 1 }} onClick={() => setActiveModal('enquiry')}>
                    Claim Scholarship →
                  </button>
                  <button className="fv-btn fv-btn--amber fv-btn--sm" onClick={() => setActiveModal('demo')}>
                    Free Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Distinguished Faculty */}
        <section id="faculty" style={{ marginBottom: '64px' }}>
          <div className="fv-sec-head">
            <span className="fv-sec-tag" style={{ background: '#fef3c7', color: '#92400e' }}>Learn From Legends</span>
            <h2 className="fv-sec-title">Meet Our Teachers</h2>
            <p className="fv-sec-desc">
              Click any teacher card to see their teaching style and classroom tips!
            </p>
          </div>

          {/* Spotlight Card: Priyanshi Saxena */}
          <div className="fv-card" style={{
            background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fed7aa 100%)',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flex: '1 1 320px' }}>
              <div style={{
                width: '78px', height: '78px', borderRadius: '20px',
                background: '#ffffff', border: '2.5px solid #111827', boxShadow: '3px 3px 0 #111827',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.2rem', flexShrink: 0,
              }}>
                👩‍🏫
              </div>
              <div>
                <span style={{ display: 'inline-block', background: '#111827', color: '#fbbf24', fontSize: '0.72rem', fontWeight: 800, padding: '3px 10px', borderRadius: '999px', marginBottom: '6px' }}>
                  ⭐ BEST TEACHER IN THE WORLD
                </span>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '4px' }}>Priyanshi Saxena</h3>
                <p style={{ fontSize: '0.9rem', color: '#374151', margin: 0 }}>
                  Senior Academic Mentor — renowned for crystal-clear explanations, boundless patience, and inspiring every student to aim higher.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="fv-btn fv-btn--white fv-btn--sm" onClick={() => setPriyanshiApplause(c => c + 1)}>
                ❤️ Applaud ({priyanshiApplause})
              </button>
              <button className="fv-btn fv-btn--primary fv-btn--sm" onClick={() => setActiveModal('demo')}>
                Join Her Session →
              </button>
            </div>
          </div>

          {/* Interactive Subject Faculty Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
            {FACULTY_LIST.map(f => {
              const isExpanded = expandedFaculty === f.id;
              return (
                <div
                  key={f.id}
                  className="fv-card fv-card--interactive"
                  style={{ background: f.bg }}
                  onClick={() => setExpandedFaculty(isExpanded ? null : f.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <div style={{
                      width: '54px', height: '54px', borderRadius: '14px',
                      background: '#ffffff', border: '2px solid #111827',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', flexShrink: 0,
                    }}>
                      {f.avatar}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#111827' }}>{f.name}</div>
                      <span style={{ display: 'inline-block', background: '#ffffff', border: '1.5px solid #111827', borderRadius: '999px', padding: '2px 10px', fontSize: '0.75rem', fontWeight: 800, color: f.accent }}>
                        {f.emoji} {f.subject}
                      </span>
                    </div>
                  </div>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>{f.tagline}</p>

                  {isExpanded ? (
                    <div style={{ background: '#ffffff', border: '1.5px solid #111827', borderRadius: '12px', padding: '12px', fontSize: '0.8rem', color: '#374151', marginTop: '10px' }}>
                      <div style={{ marginBottom: '6px' }}><strong>🎯 Style:</strong> {f.style}</div>
                      <div style={{ marginBottom: '10px' }}><strong>✨ Student Note:</strong> {f.funFact}</div>
                      <button
                        className="fv-btn fv-btn--amber fv-btn--sm"
                        style={{ width: '100%' }}
                        onClick={e => { e.stopPropagation(); setActiveModal('demo'); }}
                      >
                        Book {f.subject} Demo
                      </button>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: f.accent }}>
                      Tap card to see teaching style ↓
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Hall of Fame — Top Scorers */}
        <section id="toppers" style={{ marginBottom: '64px' }}>
          <div className="fv-sec-head">
            <span className="fv-sec-tag" style={{ background: '#d1fae5', color: '#065f46' }}>Student Results</span>
            <h2 className="fv-sec-title">🏆 Hall of Fame — Top Scorers</h2>
            <p className="fv-sec-desc">Tap &ldquo;Cheer 👏&rdquo; to celebrate our students&apos; JEE &amp; Class 12 Board milestones!</p>

            <div className="fv-tabs" style={{ marginTop: '16px' }}>
              {[
                { id: 'all', label: '🏆 All Achievers' },
                { id: 'jee', label: '🚀 IIT-JEE Ranks' },
                { id: 'boards', label: '📋 Class 12 Boards' },
              ].map(t => (
                <button
                  key={t.id}
                  className={`fv-tab ${topperFilter === t.id ? 'active' : ''}`}
                  onClick={() => setTopperFilter(t.id as typeof topperFilter)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {(topperFilter === 'all' || topperFilter === 'jee') && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '20px', marginBottom: '24px' }}>
              <div className="fv-card" style={{ background: 'linear-gradient(135deg, #fef9c3 0%, #fef08a 100%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '62px', height: '62px', borderRadius: '16px', background: '#ffffff', border: '2px solid #111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.9rem' }}>🥇</div>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#92400e', textTransform: 'uppercase' }}>IIT-JEE All India Topper</span>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>Ashish Kumar</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#1d4ed8' }}>JEE AIR 1 · Rank #1</div>
                  </div>
                </div>
                <button className="fv-cheer-btn" onClick={() => addCheer('ashish_jee')}>
                  👏 Cheer {cheers.ashish_jee}
                </button>
              </div>

              <div className="fv-card" style={{ background: '#f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '62px', height: '62px', borderRadius: '16px', background: '#ffffff', border: '2px solid #111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.9rem' }}>🎯</div>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>IIT-JEE Challenger</span>
                    <div style={{ fontSize: '1.35rem', fontWeight: 800 }}>Kushagra</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#334155' }}>JEE AIR 112345678</div>
                  </div>
                </div>
                <button className="fv-cheer-btn" onClick={() => addCheer('kushagra_jee')}>
                  👏 Cheer {cheers.kushagra_jee}
                </button>
              </div>
            </div>
          )}

          {(topperFilter === 'all' || topperFilter === 'boards') && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>📋 Class 12 Board Exam — Subject Scoreboard</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="fv-cheer-btn" onClick={() => addCheer('ashish_boards')}>
                    👏 Cheer Ashish ({cheers.ashish_boards})
                  </button>
                  <button className="fv-cheer-btn" onClick={() => addCheer('kushagra_boards')}>
                    👏 Cheer Kushagra ({cheers.kushagra_boards})
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
                {[
                  { name: 'Ashish', score: '100 / 100', subject: 'Physics', tag: 'Perfect', bg: '#eff6ff', accent: '#1d4ed8', emoji: '⚡' },
                  { name: 'Ashish', score: '100 / 100', subject: 'Chemistry', tag: 'Perfect', bg: '#ecfdf5', accent: '#059669', emoji: '🧪' },
                  { name: 'Ashish', score: '100 / 100', subject: 'Mathematics', tag: 'Perfect', bg: '#fefce8', accent: '#b45309', emoji: '📐' },
                  { name: 'Kushagra', score: '1 / 100', subject: 'Physics', tag: 'Board', bg: '#ffffff', accent: '#475569', emoji: '⚡' },
                  { name: 'Kushagra', score: '1 / 100', subject: 'Chemistry', tag: 'Board', bg: '#ffffff', accent: '#475569', emoji: '🧪' },
                  { name: 'Kushagra', score: '1 / 100', subject: 'Maths', tag: 'Board', bg: '#ffffff', accent: '#475569', emoji: '📐' },
                ].map((t, i) => (
                  <div key={i} className="fv-card" style={{ background: t.bg, padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#ffffff', border: '2px solid #111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0 }}>
                      {t.emoji}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>{t.name}</div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: t.accent }}>{t.subject} • Class 12</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 900, color: t.accent }}>{t.score}</div>
                    </div>
                    <span style={{ background: t.accent, color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '3px 8px', borderRadius: '8px' }}>
                      {t.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Interactive Batch Schedule Explorer & Campus Card */}
        <section id="timings" style={{ marginBottom: '64px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '24px' }}>
            <div className="fv-card">
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', marginBottom: '4px' }}>
                ⏰ Pick Your Slot
              </div>
              <h3 style={{ fontSize: '1.35rem', marginBottom: '14px' }}>Interactive Batch Timings</h3>

              <div className="fv-tabs" style={{ justifyContent: 'flex-start', marginBottom: '16px' }}>
                {SHIFTS.map(s => (
                  <button
                    key={s.id}
                    className={`fv-tab ${activeShift === s.id ? 'active' : ''}`}
                    onClick={() => setActiveShift(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div style={{ background: shift.color, border: '2px solid #111827', borderRadius: '14px', padding: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '1.15rem', color: '#111827' }}>{shift.time}</strong>
                  <span style={{ background: '#111827', color: '#fbbf24', fontSize: '0.72rem', fontWeight: 800, padding: '3px 10px', borderRadius: '999px' }}>
                    {shift.badge}
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#374151', marginBottom: '10px' }}>
                  For: {shift.who}
                </div>
                <ul style={{ paddingLeft: '18px', fontSize: '0.84rem', color: '#1f2937', lineHeight: 1.7 }}>
                  {shift.highlights.map((h, i) => <li key={i}>{h}</li>)}
                </ul>
              </div>
            </div>

            {/* Campus Card */}
            <div id="campus" className="fv-card" style={{ background: '#f0f9ff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0369a1', textTransform: 'uppercase', marginBottom: '4px' }}>
                  📍 Visit Us in Sonipat
                </div>
                <h3 style={{ fontSize: '1.35rem', marginBottom: '10px' }}>Future Vision Campus</h3>
                <p style={{ fontSize: '0.94rem', color: '#1e293b', lineHeight: 1.6, marginBottom: '14px' }}>
                  <strong>SCO No. 21–22, Rangoli Green, Sector 16, Sonipat, Haryana 131001</strong><br />
                  <span style={{ fontSize: '0.82rem', color: '#475569' }}>Near Sector 15 &amp; main arterial roads — easy commute after school.</span>
                </p>
                <div style={{ background: '#ffffff', border: '2px solid #111827', borderRadius: '12px', padding: '14px', marginBottom: '16px', fontSize: '0.84rem' }}>
                  <strong>🕒 Counseling &amp; Walk-In Hours</strong>
                  <div style={{ marginTop: '6px', color: '#374151' }}>
                    • Monday – Saturday: <strong>9:00 AM – 7:00 PM</strong><br />
                    • Sunday: <strong>10:00 AM – 2:00 PM</strong>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button className="fv-btn fv-btn--primary fv-btn--sm" onClick={() => setActiveModal('demo')}>
                  Book Campus Visit
                </button>
                <button className="fv-btn fv-btn--white fv-btn--sm" onClick={() => setActiveModal('enquiry')}>
                  Request Callback
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Live Searchable FAQ Hub */}
        <section id="faqs" style={{ marginBottom: '64px' }}>
          <div className="fv-sec-head">
            <span className="fv-sec-tag">Quick Answers</span>
            <h2 className="fv-sec-title">Frequently Asked Questions</h2>
            <p className="fv-sec-desc" style={{ marginBottom: '16px' }}>
              Tap a topic pill or search below for instant verified answers.
            </p>
            <div className="fv-tabs" style={{ marginBottom: '16px' }}>
              {['courses', 'fees', 'timings', 'scholarship', 'demo', 'location'].map(topic => (
                <button
                  key={topic}
                  className={`fv-tab ${faqQuery.toLowerCase() === topic ? 'active' : ''}`}
                  style={{ textTransform: 'capitalize' }}
                  onClick={() => setFaqQuery(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>
            <div style={{ maxWidth: '480px', margin: '0 auto' }}>
              <input
                className="form-input"
                style={{ border: '2px solid #111827', borderRadius: '12px' }}
                placeholder="Type to search (e.g., 1.75 lakh, JEE, dropper, timings)..."
                value={faqQuery === 'courses' ? '' : faqQuery}
                onChange={e => setFaqQuery(e.target.value || 'courses')}
              />
            </div>
          </div>

          <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {faqResults.length === 0 ? (
              <div className="fv-card" style={{ textAlign: 'center', color: '#4b5563' }}>
                No matching FAQs found. Tap <strong>Ask AI</strong> in the bottom-right to ask Vidya directly!
              </div>
            ) : (
              faqResults.map(faq => {
                const isExpanded = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="fv-card fv-card--interactive"
                    style={{ padding: '16px 20px' }}
                    onClick={() => setOpenFaqId(isExpanded ? null : faq.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                      <div style={{ fontWeight: 700, color: '#111827' }}>
                        <span style={{ background: '#dbeafe', color: '#1d4ed8', fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', marginRight: '8px', textTransform: 'uppercase' }}>
                          {faq.category}
                        </span>
                        {faq.question}
                      </div>
                      <span style={{ fontWeight: 800, fontSize: '1.2rem', color: '#2563eb' }}>{isExpanded ? '−' : '+'}</span>
                    </div>
                    {isExpanded && (
                      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1.5px dashed #e5e7eb', fontSize: '0.9rem', color: '#374151', lineHeight: 1.65 }}>
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Student Support Banner */}
        <section className="fv-card" style={{
          background: 'linear-gradient(135deg, #111827 0%, #1e3a8a 100%)',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '20px',
          padding: '28px',
        }}>
          <div>
            <h3 style={{ color: '#fbbf24', margin: '0 0 6px', fontSize: '1.3rem' }}>Need Help With an Existing Ticket or Grievance?</h3>
            <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0, fontSize: '0.9375rem', maxWidth: '580px' }}>
              Enrolled students &amp; parents can raise concerns or track live ticket resolution status anytime.
            </p>
          </div>
          <button className="fv-btn fv-btn--amber" onClick={() => setActiveModal('complaint')}>
            🎫 Track / File Support Ticket
          </button>
        </section>
      </main>

      {/* Modal Dialogs */}
      {activeModal && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
              <h3 style={{ margin: 0 }}>
                {activeModal === 'enquiry' && 'Admission Enquiry'}
                {activeModal === 'demo' && 'Book a Free Demo Class'}
                {activeModal === 'complaint' && 'Student Grievance & Support'}
              </h3>
              <button
                className="btn btn--sm"
                style={{ background: 'var(--clr-gray-100)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', padding: 0 }}
                onClick={() => setActiveModal(null)}
              >
                ✕
              </button>
            </div>

            {activeModal === 'enquiry' && <EnquiryForm />}
            {activeModal === 'demo' && <DemoRequestForm />}
            {activeModal === 'complaint' && <ComplaintForm />}
          </div>
        </div>
      )}

      {/* Persistent Floating Chatbot Widget */}
      <ChatWidget
        onOpenEnquiry={() => setActiveModal('enquiry')}
        onOpenDemo={() => setActiveModal('demo')}
        onOpenComplaint={() => setActiveModal('complaint')}
      />

      {/* Footer */}
      <footer style={{ background: '#111827', color: 'rgba(255,255,255,0.75)', padding: '48px 0 28px', fontSize: '0.875rem', borderTop: '3px solid #fbbf24' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '28px', marginBottom: '28px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ fontSize: '1.25rem' }}>🎓</span>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: '1.05rem' }}>Future Vision Classes</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,0.68)', lineHeight: 1.6, fontSize: '0.8125rem' }}>
                Sonipat&apos;s student-first coaching hub for IIT-JEE, NEET-UG, and Classes 9–12 Board excellence.
              </p>
            </div>
            <div>
              <h4 style={{ color: '#fbbf24', fontSize: '0.9rem', marginBottom: '10px' }}>Quick Links</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.8125rem' }}>
                <li><a href="#programs" style={{ color: 'rgba(255,255,255,0.75)' }}>Programs &amp; Fee Calculator</a></li>
                <li><a href="#faculty" style={{ color: 'rgba(255,255,255,0.75)' }}>Distinguished Faculty</a></li>
                <li><a href="#toppers" style={{ color: 'rgba(255,255,255,0.75)' }}>Hall of Fame</a></li>
                <li><a href="#faqs" style={{ color: 'rgba(255,255,255,0.75)' }}>FAQs</a></li>
              </ul>
            </div>
            <div>
              <h4 style={{ color: '#fbbf24', fontSize: '0.9rem', marginBottom: '10px' }}>Campus Address</h4>
              <p style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.6, fontSize: '0.8125rem' }}>
                SCO No. 21–22, Rangoli Green,<br />
                Sector 16, Sonipat, Haryana 131001
              </p>
            </div>
            <div>
              <h4 style={{ color: '#fbbf24', fontSize: '0.9rem', marginBottom: '10px' }}>Office Hours</h4>
              <p style={{ color: 'rgba(255,255,255,0.72)', lineHeight: 1.6, fontSize: '0.8125rem' }}>
                Mon – Sat: 9:00 AM – 7:00 PM<br />
                Sunday: 10:00 AM – 2:00 PM
              </p>
            </div>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', fontSize: '0.8rem', color: 'rgba(255,255,255,0.55)' }}>
            <p style={{ margin: 0 }}>© 2026 Future Vision Classes, Sonipat. Built for Students.</p>
            <button
              onClick={() => {
                window.location.hash = '#admin';
                setShowAdmin(true);
              }}
              style={{ background: 'none', border: 'none', color: '#fbbf24', cursor: 'pointer', fontSize: '0.8125rem', textDecoration: 'underline', fontWeight: 600 }}
            >
              Staff / Admin Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
