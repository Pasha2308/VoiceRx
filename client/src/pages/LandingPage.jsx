import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Phone, Calendar, Globe, Shield, Zap, ChevronRight, Star, CheckCircle, ArrowRight, Activity, Clock, Users } from 'lucide-react';
import './LandingPage.css';

const LANGUAGES = [
  { name: 'हिंदी', script: 'Devanagari', speakers: '600M+' },
  { name: 'বাংলা', script: 'Bengali', speakers: '230M+' },
  { name: 'తెలుగు', script: 'Telugu', speakers: '82M+' },
  { name: 'मराठी', script: 'Marathi', speakers: '83M+' },
  { name: 'தமிழ்', script: 'Tamil', speakers: '77M+' },
  { name: 'ગુજરાતી', script: 'Gujarati', speakers: '56M+' },
  { name: 'اردو', script: 'Urdu', speakers: '50M+' },
  { name: 'ಕನ್ನಡ', script: 'Kannada', speakers: '44M+' },
  { name: 'മലയാളം', script: 'Malayalam', speakers: '36M+' },
  { name: 'ਪੰਜਾਬੀ', script: 'Punjabi', speakers: '33M+' },
  { name: 'ଓଡ଼ିଆ', script: 'Odia', speakers: '38M+' },
  { name: 'English', script: 'Latin', speakers: '125M+' },
];

const FEATURES = [
  {
    icon: <Mic size={24} />,
    title: 'Voice-First Experience',
    description: 'Patients simply speak — in their mother tongue. No app downloads, no typing, no menus.',
    color: '#10b981'
  },
  {
    icon: <Globe size={24} />,
    title: '12 Indian Languages',
    description: 'From Hindi to Malayalam, Punjabi to Odia — every patient feels heard in their language.',
    color: '#8b5cf6'
  },
  {
    icon: <Calendar size={24} />,
    title: 'Smart Booking',
    description: 'AI collects patient details and books appointments automatically. No staff needed.',
    color: '#3b82f6'
  },
  {
    icon: <Zap size={24} />,
    title: 'Instant Responses',
    description: 'Powered by Gemini 2.5 Pro + GCP. Answers in under 2 seconds, 24/7.',
    color: '#f59e0b'
  },
  {
    icon: <Shield size={24} />,
    title: 'Emergency Detection',
    description: 'Automatically detects emergencies and immediately provides emergency numbers.',
    color: '#ef4444'
  },
  {
    icon: <Activity size={24} />,
    title: 'Admin Dashboard',
    description: 'Real-time appointment management, call logs, and language analytics.',
    color: '#06b6d4'
  }
];

const STATS = [
  { value: '12', label: 'Indian Languages', icon: <Globe size={20} /> },
  { value: '< 2s', label: 'Response Time', icon: <Zap size={20} /> },
  { value: '24/7', label: 'Always Available', icon: <Clock size={20} /> },
  { value: '₹0', label: 'For Patients', icon: <Star size={20} /> },
];

const DEMO_CONVERSATION = [
  { role: 'ai', text: 'नमस्ते! Sharma Clinic में आपका स्वागत है। मैं VoiceRx हूँ। मैं आपकी कैसे मदद कर सकती हूँ?', lang: 'Hindi' },
  { role: 'patient', text: 'मुझे कल डॉक्टर से मिलना है...', lang: 'Hindi' },
  { role: 'ai', text: 'ज़रूर! आपका नाम क्या है? और किस समस्या के लिए डॉक्टर से मिलना है?', lang: 'Hindi' },
  { role: 'patient', text: 'मेरा नाम Ramesh है। बुखार है 2 दिन से।', lang: 'Hindi' },
  { role: 'ai', text: 'ठीक है Ramesh जी। Dr. Rajesh Sharma कल सुबह 10 बजे उपलब्ध हैं। क्या यह समय आपके लिए ठीक रहेगा?', lang: 'Hindi' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [activeConvMsg, setActiveConvMsg] = useState(0);
  const [langScrollPos, setLangScrollPos] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveConvMsg(prev => (prev + 1) % DEMO_CONVERSATION.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setLangScrollPos(prev => (prev + 1) % LANGUAGES.length);
    }, 800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="landing">
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="container">
          <div className="nav-inner">
            <div className="nav-logo">
              <div className="logo-icon">🎙️</div>
              <span className="logo-text">VoiceRx</span>
              <span className="logo-tag">AI</span>
            </div>
            <div className="nav-links">
              <a href="#features">Features</a>
              <a href="#how-it-works">How it Works</a>
              <a href="#languages">Languages</a>
            </div>
            <div className="nav-actions">
              <button className="btn btn-ghost" onClick={() => navigate('/admin/demo-clinic')}>
                Admin Login
              </button>
              <button className="btn btn-primary" onClick={() => navigate('/call/demo-clinic')}>
                <Phone size={16} /> Try Demo
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div className="hero-content">
              <div className="hero-badge">
                <span className="badge badge-success">🚀 Powered by Gemini 2.5 + GCP</span>
              </div>
              
              <h1 className="hero-title">
                Your Clinic's
                <br />
                <span className="gradient-text">AI Voice Receptionist</span>
                <br />
                in 12 Languages
              </h1>
              
              <p className="hero-desc">
                Patients call, speak in Hindi, Tamil, Telugu or any Indian language, 
                and VoiceRx books appointments, answers queries, and handles emergencies — 
                automatically. 24 hours a day.
              </p>

              <div className="hero-ctas">
                <button className="btn btn-primary btn-lg" onClick={() => navigate('/call/demo-clinic')}>
                  <Phone size={20} /> Try Voice Demo
                  <ArrowRight size={16} />
                </button>
                <button className="btn btn-secondary btn-lg" onClick={() => navigate('/admin/demo-clinic')}>
                  View Dashboard
                </button>
              </div>

              <div className="hero-trust">
                {['No app install needed', 'Free for patients', '10-minute setup'].map(item => (
                  <div key={item} className="trust-item">
                    <CheckCircle size={14} color="#10b981" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="hero-demo">
              {/* Animated phone mockup */}
              <div className="phone-mockup animate-float">
                <div className="phone-screen">
                  <div className="phone-header">
                    <div className="phone-clinic">
                      <div className="clinic-avatar">SC</div>
                      <div>
                        <div className="clinic-name">Sharma Clinic</div>
                        <div className="clinic-status">
                          <span className="status-dot"></span> VoiceRx Active
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="phone-conversation">
                    {DEMO_CONVERSATION.map((msg, i) => (
                      <div
                        key={i}
                        className={`conv-msg ${msg.role} ${i <= activeConvMsg ? 'visible' : ''}`}
                        style={{ transitionDelay: `${i * 50}ms` }}
                      >
                        {msg.role === 'ai' && (
                          <div className="msg-avatar ai-avatar">AI</div>
                        )}
                        <div className="msg-bubble">
                          <p>{msg.text}</p>
                          <span className="msg-lang">{msg.lang}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="phone-input">
                    <div className="voice-bar">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="voice-wave" style={{ animationDelay: `${i * 100}ms` }} />
                      ))}
                    </div>
                    <button className="phone-mic-btn">
                      <Mic size={18} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Floating badges */}
              <div className="float-badge badge-1">
                <span className="fb-icon">🇮🇳</span>
                <div>
                  <div className="fb-value">12</div>
                  <div className="fb-label">Languages</div>
                </div>
              </div>
              <div className="float-badge badge-2">
                <span className="fb-icon">⚡</span>
                <div>
                  <div className="fb-value">&lt;2s</div>
                  <div className="fb-label">Response</div>
                </div>
              </div>
              <div className="float-badge badge-3">
                <span className="fb-icon">📅</span>
                <div>
                  <div className="fb-value">Auto</div>
                  <div className="fb-label">Booking</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="stats-bar">
          <div className="container">
            <div className="stats-grid">
              {STATS.map((stat, i) => (
                <div key={i} className="stat-item">
                  <div className="stat-icon">{stat.icon}</div>
                  <div className="stat-value">{stat.value}</div>
                  <div className="stat-label">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Features</span>
            <h2>Everything your clinic needs</h2>
            <p>Built specifically for Indian clinics, with Indian languages and Indian patients in mind.</p>
          </div>
          <div className="features-grid">
            {FEATURES.map((feature, i) => (
              <div
                key={i}
                className="feature-card glass-card glass-card-hover"
                style={{ '--feature-color': feature.color }}
              >
                <div className="feature-icon" style={{ background: `${feature.color}20`, color: feature.color }}>
                  {feature.icon}
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="how-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">How It Works</span>
            <h2>3 steps. That's it.</h2>
          </div>
          <div className="steps-grid">
            {[
              { num: '01', title: 'Patient Visits Your Link', desc: 'Share your VoiceRx link on WhatsApp, Google Maps, or your website. Patient opens it — no app needed.', icon: '🔗' },
              { num: '02', title: 'They Speak Naturally', desc: 'Patient taps the mic and speaks in Hindi, Tamil, or any Indian language. AI listens and understands.', icon: '🎙️' },
              { num: '03', title: 'Appointment Booked', desc: 'AI collects their details, books the slot, and it appears instantly in your admin dashboard.', icon: '✅' },
            ].map((step, i) => (
              <div key={i} className="step-card glass-card">
                <div className="step-num">{step.num}</div>
                <div className="step-emoji">{step.icon}</div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
                {i < 2 && <div className="step-arrow"><ChevronRight size={20} /></div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Languages Section */}
      <section id="languages" className="languages-section">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">12 Indian Languages</span>
            <h2>Speak in your mother tongue</h2>
            <p>VoiceRx uses Google Cloud Speech-to-Text and Text-to-Speech — the most accurate models for Indian languages.</p>
          </div>
          <div className="lang-grid">
            {LANGUAGES.map((lang, i) => (
              <div key={i} className="lang-card glass-card glass-card-hover">
                <div className="lang-script">{lang.name}</div>
                <div className="lang-name">{lang.script}</div>
                <div className="lang-speakers">{lang.speakers} speakers</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card glass-card">
            <div className="cta-glow" />
            <div className="cta-content">
              <h2>Ready to try VoiceRx?</h2>
              <p>Experience the demo — speak in any Indian language and see the AI respond instantly.</p>
              <div className="cta-buttons">
                <button className="btn btn-primary btn-lg" onClick={() => navigate('/call/demo-clinic')}>
                  <Phone size={20} /> Start Voice Demo
                  <ArrowRight size={16} />
                </button>
                <button className="btn btn-secondary btn-lg" onClick={() => navigate('/admin/demo-clinic')}>
                  <Users size={20} /> View Admin Panel
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container">
          <div className="footer-inner">
            <div className="footer-brand">
              <span>🎙️</span>
              <span className="logo-text">VoiceRx</span>
            </div>
            <p>AI Voice Receptionist for Indian Clinics</p>
            <p className="footer-powered">Powered by Gemini 2.5 Pro + Google Cloud</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
