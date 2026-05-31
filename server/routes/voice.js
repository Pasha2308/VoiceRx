import express from 'express';
import { SUPPORTED_LANGUAGES } from '../services/speechService.js';
import { getAvailableVoices, synthesizeSpeech } from '../services/ttsService.js';
import { createSession, processTextMessage, getGreeting } from '../services/conversationManager.js';

const router = express.Router();

// In-memory REST session store (for fallback)
const restSessions = new Map();

// GET supported languages
router.get('/languages', (req, res) => {
  res.json({ success: true, data: SUPPORTED_LANGUAGES });
});

// GET available TTS voices
router.get('/voices', async (req, res) => {
  try {
    const voices = await getAvailableVoices();
    res.json({ success: true, data: voices });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST synthesize text to speech (for testing)
router.post('/tts', async (req, res) => {
  const { text, language } = req.body;
  if (!text) return res.status(400).json({ success: false, error: 'text is required' });

  try {
    const audioBuffer = await synthesizeSpeech(text, language || 'en-IN');
    const audioBase64 = audioBuffer.toString('base64');
    res.json({ success: true, audioBase64, language: language || 'en-IN' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /chat - REST fallback for voice conversation
router.post('/chat', async (req, res) => {
  const { text, language, clinicId, sessionId: existingSessionId } = req.body;
  if (!text) return res.status(400).json({ success: false, error: 'text is required' });

  try {
    let sessionId = existingSessionId;
    
    // Create session if needed
    if (!sessionId || !restSessions.has(sessionId)) {
      const session = createSession(clinicId || 'demo-clinic');
      sessionId = session.id;
      restSessions.set(sessionId, true);
      
      // Cleanup after 30 min
      setTimeout(() => restSessions.delete(sessionId), 30 * 60 * 1000);
    }

    const result = await processTextMessage(sessionId, text, language || 'en-IN');
    
    // TTS the response
    let audioBase64 = null;
    try {
      const audioBuffer = await synthesizeSpeech(
        result.response.message,
        result.response.detectedLanguage || language
      );
      audioBase64 = audioBuffer.toString('base64');
    } catch (ttsErr) {
      console.warn('[REST] TTS failed:', ttsErr.message);
    }

    res.json({
      success: true,
      sessionId,
      message: result.response.message,
      intent: result.response.intent,
      detectedLanguage: result.response.detectedLanguage,
      audioBase64,
      appointmentData: result.response.appointmentData,
      isEmergency: result.response.isEmergency
    });
  } catch (error) {
    console.error('[REST /chat] Error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /start - Start a new REST-based session and get greeting
router.post('/start', async (req, res) => {
  const { clinicId = 'demo-clinic', language = 'hi-IN' } = req.body;
  
  try {
    const session = createSession(clinicId);
    restSessions.set(session.id, true);
    
    const { getGreeting } = await import('../services/conversationManager.js');
    const greetingResult = await getGreeting(session.id);
    
    res.json({
      success: true,
      sessionId: session.id,
      greeting: greetingResult.greeting,
      audioBase64: greetingResult.audioBase64,
      detectedLanguage: greetingResult.detectedLanguage
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
