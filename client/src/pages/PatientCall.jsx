import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mic, MicOff, Phone, PhoneOff, Volume2, VolumeX, X, ChevronLeft, AlertTriangle } from 'lucide-react';
import './PatientCall.css';

const LANGUAGES = [
  { code: 'hi-IN', name: 'हिंदी', label: 'Hindi' },
  { code: 'en-IN', name: 'English', label: 'English' },
  { code: 'bn-IN', name: 'বাংলা', label: 'Bengali' },
  { code: 'te-IN', name: 'తెలుగు', label: 'Telugu' },
  { code: 'mr-IN', name: 'मराठी', label: 'Marathi' },
  { code: 'ta-IN', name: 'தமிழ்', label: 'Tamil' },
  { code: 'gu-IN', name: 'ગુજરાતી', label: 'Gujarati' },
  { code: 'ur-IN', name: 'اردو', label: 'Urdu' },
  { code: 'kn-IN', name: 'ಕನ್ನಡ', label: 'Kannada' },
  { code: 'ml-IN', name: 'മലയാളം', label: 'Malayalam' },
  { code: 'pa-IN', name: 'ਪੰਜਾਬੀ', label: 'Punjabi' },
  { code: 'or-IN', name: 'ଓଡ଼ିଆ', label: 'Odia' },
];

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/ws';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function PatientCall() {
  const { clinicId = 'demo-clinic' } = useParams();
  const navigate = useNavigate();

  // State
  const [callStatus, setCallStatus] = useState('idle'); // idle | connecting | active | ended
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [selectedLang, setSelectedLang] = useState('hi-IN');
  const [messages, setMessages] = useState([]);
  const [transcript, setTranscript] = useState('');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [clinicInfo, setClinicInfo] = useState(null);
  const [isEmergency, setIsEmergency] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [callDuration, setCallDuration] = useState(0);
  const [useWebSpeech, setUseWebSpeech] = useState(true); // Fallback mode

  // Refs
  const wsRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const messagesEndRef = useRef(null);
  const callTimerRef = useRef(null);
  const currentAudioRef = useRef(null);
  const speechRecognitionRef = useRef(null);

  // Fetch clinic info
  useEffect(() => {
    fetch(`${API_URL}/api/clinics/${clinicId}`)
      .then(r => r.json())
      .then(data => setClinicInfo(data.data))
      .catch(() => setClinicInfo({ name: 'Demo Clinic', doctors: [] }));
  }, [clinicId]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Call timer
  useEffect(() => {
    if (callStatus === 'active') {
      callTimerRef.current = setInterval(() => {
        setCallDuration(d => d + 1);
      }, 1000);
    }
    return () => clearInterval(callTimerRef.current);
  }, [callStatus]);

  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Play audio from base64
  const playAudioResponse = useCallback(async (base64Audio) => {
    if (!base64Audio) return;
    
    try {
      setIsAiSpeaking(true);
      
      // Stop any currently playing audio
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
      }

      const binary = atob(base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      
      const blob = new Blob([bytes], { type: 'audio/mp3' });
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      currentAudioRef.current = audio;
      
      audio.onended = () => {
        setIsAiSpeaking(false);
        URL.revokeObjectURL(url);
      };
      
      audio.onerror = () => {
        setIsAiSpeaking(false);
        URL.revokeObjectURL(url);
      };
      
      await audio.play();
    } catch (error) {
      console.error('Audio playback error:', error);
      setIsAiSpeaking(false);
      // Fallback to browser TTS
      fallbackTTS(messages[messages.length - 1]?.text || '');
    }
  }, []);

  // Browser TTS fallback
  const fallbackTTS = (text, lang = selectedLang) => {
    if (!text || !window.speechSynthesis) return;
    
    const langMap = {
      'hi-IN': 'hi-IN', 'en-IN': 'en-IN', 'bn-IN': 'bn-IN',
      'ta-IN': 'ta-IN', 'te-IN': 'te-IN', 'mr-IN': 'mr-IN',
    };
    
    setIsAiSpeaking(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langMap[lang] || 'hi-IN';
    utterance.rate = 0.9;
    utterance.onend = () => setIsAiSpeaking(false);
    utterance.onerror = () => setIsAiSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  // Initialize WebSocket
  const initWebSocket = useCallback(() => {
    const ws = new WebSocket(`${WS_URL}?clinic=${clinicId}&lang=${selectedLang}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Connected');
      ws.send(JSON.stringify({ type: 'START_SESSION', language: selectedLang }));
    };

    ws.onmessage = async (event) => {
      const data = JSON.parse(event.data);
      console.log('[WS] Message:', data.type);

      switch (data.type) {
        case 'SESSION_STARTED':
          setSessionId(data.sessionId);
          setCallStatus('active');
          addMessage('ai', data.greeting, 'GREETING', data.detectedLanguage);
          if (data.audioBase64) {
            await playAudioResponse(data.audioBase64);
          } else {
            fallbackTTS(data.greeting, data.detectedLanguage);
          }
          break;

        case 'VOICE_RESPONSE':
        case 'TEXT_RESPONSE':
          if (data.transcript) {
            addMessage('patient', data.transcript, null, data.detectedLanguage);
          }
          if (data.message) {
            addMessage('ai', data.message, data.intent, data.detectedLanguage);
            if (data.isEmergency) {
              setIsEmergency(true);
            }
            if (data.audioBase64) {
              await playAudioResponse(data.audioBase64);
            } else {
              fallbackTTS(data.message, data.detectedLanguage);
            }
          }
          if (data.bookedAppointment) {
            addMessage('system', `✅ Appointment confirmed! Booking ID: ${data.bookedAppointment.id.slice(0,8).toUpperCase()}`, 'CONFIRMATION');
          }
          break;

        case 'ERROR':
          console.error('[WS] Error:', data.message);
          addMessage('system', '⚠️ Connection issue. Please try again.', 'ERROR');
          break;

        case 'CONNECTED':
          console.log('[WS] Ready');
          break;
      }
    };

    ws.onerror = (err) => {
      console.error('[WS] Error:', err);
      setCallStatus('error');
      // Fallback to text-based mode
      startTextFallbackMode();
    };

    ws.onclose = () => {
      console.log('[WS] Closed');
      if (callStatus === 'active') {
        setCallStatus('ended');
      }
    };
  }, [clinicId, selectedLang, playAudioResponse]);

  // Text fallback mode when WS fails
  const startTextFallbackMode = async () => {
    setCallStatus('active');
    const greeting = `नमस्ते! ${clinicInfo?.name || 'क्लिनिक'} में आपका स्वागत है। मैं VoiceRx हूँ। आप हिंदी या English में बात कर सकते हैं। कैसे मदद करूँ?`;
    addMessage('ai', greeting, 'GREETING', 'hi-IN');
    fallbackTTS(greeting, 'hi-IN');
  };

  // Start call
  const startCall = useCallback(async () => {
    setCallStatus('connecting');
    setMessages([]);
    setCallDuration(0);
    setIsEmergency(false);
    
    try {
      initWebSocket();
    } catch (err) {
      console.error('Failed to connect:', err);
      startTextFallbackMode();
    }
  }, [initWebSocket]);

  // End call
  const endCall = useCallback(() => {
    stopRecording();
    
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'END_SESSION' }));
      wsRef.current.close();
    }
    
    if (speechRecognitionRef.current) {
      speechRecognitionRef.current.stop();
    }
    
    window.speechSynthesis?.cancel();
    if (currentAudioRef.current) currentAudioRef.current.pause();
    
    setCallStatus('ended');
    setIsRecording(false);
    setIsAiSpeaking(false);
    clearInterval(callTimerRef.current);
  }, []);

  // Start recording (audio)
  const startRecording = useCallback(async () => {
    if (isRecording || isAiSpeaking) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Audio visualization
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioCtxRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);
      
      // Animate levels
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      const animateLevel = () => {
        analyserRef.current.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(avg / 128);
        animFrameRef.current = requestAnimationFrame(animateLevel);
      };
      animateLevel();

      // Use Web Speech API for transcription (browser-native, free)
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        speechRecognitionRef.current = recognition;
        
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = selectedLang;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          const result = event.results[event.results.length - 1];
          const text = result[0].transcript;
          setTranscript(text);
          
          if (result.isFinal) {
            setTranscript('');
            sendTextToServer(text);
          }
        };

        recognition.onerror = (e) => {
          console.error('Speech recognition error:', e.error);
          setIsRecording(false);
          stopAudioVisualization();
        };

        recognition.onend = () => {
          setIsRecording(false);
          stopAudioVisualization();
          stream.getTracks().forEach(t => t.stop());
        };

        recognition.start();
        setIsRecording(true);
      } else {
        // MediaRecorder fallback - send audio to server
        const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        recorder.onstop = async () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          sendAudioToServer(blob);
          stream.getTracks().forEach(t => t.stop());
        };

        recorder.start();
        setIsRecording(true);
      }
    } catch (err) {
      console.error('Mic access denied:', err);
      alert('Microphone access is needed to use VoiceRx. Please allow mic access and try again.');
    }
  }, [isRecording, isAiSpeaking, selectedLang]);

  // Stop recording
  const stopRecording = useCallback(() => {
    if (speechRecognitionRef.current) {
      speechRecognitionRef.current.stop();
    }
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    stopAudioVisualization();
    setIsRecording(false);
  }, []);

  const stopAudioVisualization = () => {
    cancelAnimationFrame(animFrameRef.current);
    setAudioLevel(0);
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  };

  // Send text to server via WebSocket
  const sendTextToServer = (text) => {
    if (!text.trim()) return;
    
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'TEXT_MESSAGE',
        text,
        language: selectedLang
      }));
    } else {
      // Direct API fallback
      callGeminiDirect(text);
    }
  };

  // Send audio blob to server
  const sendAudioToServer = (blob) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(reader.result);
      }
    };
    reader.readAsArrayBuffer(blob);
  };

  // Direct Gemini API fallback
  const callGeminiDirect = async (text) => {
    addMessage('patient', text, null, selectedLang);
    
    try {
      const response = await fetch(`${API_URL}/api/voice/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          language: selectedLang,
          clinicId,
          sessionId
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        addMessage('ai', data.message, data.intent, selectedLang);
        fallbackTTS(data.message, selectedLang);
      }
    } catch (err) {
      // Ultra fallback - simple responses
      const simpleResponse = getSimpleResponse(text, selectedLang);
      addMessage('ai', simpleResponse, 'FAQ', selectedLang);
      fallbackTTS(simpleResponse, selectedLang);
    }
  };

  const getSimpleResponse = (text, lang) => {
    const responses = {
      'hi-IN': 'आपका संदेश मिल गया। हमारी टीम जल्द आपसे संपर्क करेगी। क्या आप अपॉइंटमेंट बुक करना चाहते हैं?',
      'en-IN': 'Got your message. Our team will contact you shortly. Would you like to book an appointment?',
    };
    return responses[lang] || responses['en-IN'];
  };

  const addMessage = (role, text, intent, lang) => {
    setMessages(prev => [...prev, {
      id: Date.now() + Math.random(),
      role, text, intent, lang,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    }]);
  };

  const handleLangChange = (lang) => {
    setSelectedLang(lang);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'CHANGE_LANGUAGE', language: lang }));
    }
  };

  const getIntentColor = (intent) => {
    const map = {
      'GREETING': '#10b981',
      'BOOK_APPOINTMENT': '#3b82f6',
      'EMERGENCY': '#ef4444',
      'CONFIRMATION': '#10b981',
      'ERROR': '#f59e0b',
      'FAREWELL': '#8b5cf6',
    };
    return map[intent] || '#94a3b8';
  };

  return (
    <div className="patient-call">
      {/* Header */}
      <div className="call-header">
        <button className="btn btn-ghost back-btn" onClick={() => navigate('/')}>
          <ChevronLeft size={18} /> Back
        </button>
        
        <div className="call-clinic-info">
          <div className="clinic-logo">
            {clinicInfo?.name?.charAt(0) || 'C'}
          </div>
          <div>
            <h3>{clinicInfo?.name || 'Clinic'}</h3>
            <span className={`call-status-badge ${callStatus}`}>
              {callStatus === 'idle' && '⚫ Ready to connect'}
              {callStatus === 'connecting' && '🟡 Connecting...'}
              {callStatus === 'active' && `🟢 Connected • ${formatDuration(callDuration)}`}
              {callStatus === 'ended' && '🔴 Call ended'}
            </span>
          </div>
        </div>

        <div className="call-header-actions">
          <button
            className={`btn btn-ghost ${isMuted ? 'btn-muted' : ''}`}
            onClick={() => setIsMuted(!isMuted)}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </div>

      <div className="call-body">
        {/* Language Selector */}
        <div className="lang-selector-bar">
          <span className="lang-selector-label">🌐 Language:</span>
          <div className="lang-chips">
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                className={`lang-chip ${selectedLang === lang.code ? 'active' : ''}`}
                onClick={() => handleLangChange(lang.code)}
                title={lang.label}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>

        {/* Emergency Banner */}
        {isEmergency && (
          <div className="emergency-banner">
            <AlertTriangle size={20} />
            <strong>EMERGENCY DETECTED</strong> — Please call 108 immediately or the clinic emergency number.
            <button className="btn btn-danger" onClick={() => window.open('tel:108')}>Call 108</button>
          </div>
        )}

        {/* Main Content */}
        <div className="call-main">
          {/* Voice Orb */}
          <div className="voice-center">
            <div className={`voice-orb-container ${callStatus}`}>
              {/* Pulse rings */}
              {callStatus === 'active' && (
                <>
                  <div className="orb-ring ring-1" style={{ opacity: isRecording ? audioLevel * 0.8 : 0.2 }} />
                  <div className="orb-ring ring-2" style={{ opacity: isRecording ? audioLevel * 0.5 : 0.1 }} />
                  <div className="orb-ring ring-3" style={{ opacity: isRecording ? audioLevel * 0.3 : 0.05 }} />
                </>
              )}
              
              {/* Main orb */}
              <div
                className={`voice-orb ${callStatus} ${isRecording ? 'recording' : ''} ${isAiSpeaking ? 'speaking' : ''}`}
                onClick={callStatus === 'idle' ? startCall : (callStatus === 'active' ? (isRecording ? stopRecording : startRecording) : null)}
              >
                {callStatus === 'idle' && (
                  <div className="orb-content">
                    <Phone size={40} />
                    <span>Tap to Call</span>
                  </div>
                )}
                {callStatus === 'connecting' && (
                  <div className="orb-content">
                    <div className="connecting-spinner" />
                    <span>Connecting</span>
                  </div>
                )}
                {callStatus === 'active' && (
                  <div className="orb-content">
                    {isRecording ? (
                      <>
                        <MicOff size={36} />
                        <span>Listening...</span>
                      </>
                    ) : isAiSpeaking ? (
                      <>
                        <Volume2 size={36} />
                        <span>AI Speaking</span>
                      </>
                    ) : (
                      <>
                        <Mic size={36} />
                        <span>Tap to Speak</span>
                      </>
                    )}
                  </div>
                )}
                {callStatus === 'ended' && (
                  <div className="orb-content">
                    <Phone size={36} />
                    <span>Call Again</span>
                  </div>
                )}

                {/* Audio visualizer bars inside orb when recording */}
                {isRecording && (
                  <div className="orb-visualizer">
                    {[...Array(8)].map((_, i) => (
                      <div
                        key={i}
                        className="orb-bar"
                        style={{
                          height: `${Math.max(20, audioLevel * 60 + Math.sin(i) * 15)}%`,
                          animationDelay: `${i * 80}ms`
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Live transcript */}
              {transcript && (
                <div className="live-transcript">
                  <span className="transcript-dot" />
                  {transcript}
                </div>
              )}
            </div>

            {/* Call controls */}
            {callStatus === 'active' && (
              <div className="call-controls">
                <button
                  className={`control-btn mic-btn ${isRecording ? 'active' : ''}`}
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isAiSpeaking}
                >
                  {isRecording ? <MicOff size={22} /> : <Mic size={22} />}
                  <span>{isRecording ? 'Stop' : 'Speak'}</span>
                </button>
                
                <button
                  className="control-btn end-btn"
                  onClick={endCall}
                >
                  <PhoneOff size={22} />
                  <span>End Call</span>
                </button>
              </div>
            )}

            {callStatus === 'ended' && (
              <div className="call-ended-actions">
                <p>Call duration: {formatDuration(callDuration)}</p>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button className="btn btn-primary" onClick={startCall}>
                    <Phone size={16} /> Call Again
                  </button>
                  <button className="btn btn-secondary" onClick={() => navigate('/')}>
                    Home
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Transcript Panel */}
          <div className="transcript-panel glass-card">
            <div className="transcript-header">
              <h4>Conversation</h4>
              {messages.length > 0 && (
                <span className="msg-count">{messages.length} messages</span>
              )}
            </div>
            
            <div className="transcript-messages scroll-panel">
              {messages.length === 0 && (
                <div className="transcript-empty">
                  <Mic size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 12px', display: 'block' }} />
                  <p>Tap the call button to start speaking with VoiceRx</p>
                  <p style={{ fontSize: '0.8125rem', marginTop: 8 }}>Supports 12 Indian languages</p>
                </div>
              )}
              
              {messages.map((msg) => (
                <div key={msg.id} className={`transcript-msg ${msg.role}`}>
                  {msg.role === 'ai' && (
                    <div className="msg-avatar-small ai">AI</div>
                  )}
                  {msg.role === 'patient' && (
                    <div className="msg-avatar-small patient">You</div>
                  )}
                  
                  <div className="msg-content-wrap">
                    <div className={`msg-bubble-main ${msg.role}`}>
                      {msg.text}
                    </div>
                    <div className="msg-meta">
                      {msg.time}
                      {msg.intent && msg.intent !== 'null' && (
                        <span
                          className="msg-intent"
                          style={{ color: getIntentColor(msg.intent) }}
                        >
                          {msg.intent?.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
