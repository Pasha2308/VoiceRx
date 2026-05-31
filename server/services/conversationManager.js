import { GeminiConversationService } from './geminiService.js';
import { transcribeAudio } from './speechService.js';
import { synthesizeSpeech } from './ttsService.js';
import { getClinicConfig } from './clinicStore.js';
import { saveAppointment } from './appointmentStore.js';
import { v4 as uuidv4 } from 'uuid';

// Active conversation sessions
const activeSessions = new Map();

/**
 * Create a new conversation session
 */
export function createSession(clinicId, initialLanguage = 'en-IN') {
  const sessionId = uuidv4();
  const clinicConfig = getClinicConfig(clinicId);
  
  const session = {
    id: sessionId,
    clinicId,
    clinicConfig,
    gemini: new GeminiConversationService(clinicConfig, sessionId, initialLanguage),
    startTime: new Date(),
    messages: [],
    detectedLanguage: initialLanguage,
    appointments: []
  };

  activeSessions.set(sessionId, session);
  
  // Auto-cleanup after 30 minutes
  setTimeout(() => {
    activeSessions.delete(sessionId);
  }, 30 * 60 * 1000);

  return session;
}

/**
 * Get existing session
 */
export function getSession(sessionId) {
  return activeSessions.get(sessionId);
}

/**
 * Force update the session language mid-call
 */
export function updateSessionLanguage(sessionId, languageCode) {
  const session = activeSessions.get(sessionId);
  if (!session) return false;
  
  session.detectedLanguage = languageCode;
  session.gemini.detectedLanguage = languageCode;
  console.log(`[Session ${sessionId}] Language explicitly switched to ${languageCode}`);
  return true;
}

/**
 * Process a text message through the conversation engine
 */
export async function processTextMessage(sessionId, userMessage, languageHint = null) {
  const session = activeSessions.get(sessionId);
  if (!session) throw new Error('Session not found');

  const timestamp = new Date().toISOString();
  
  // Store user message
  session.messages.push({
    role: 'user',
    content: userMessage,
    timestamp,
    language: languageHint || session.detectedLanguage
  });

  // Process with Gemini
  const aiResponse = await session.gemini.processMessage(userMessage, languageHint);
  
  // Update detected language
  if (aiResponse.detectedLanguage) {
    session.detectedLanguage = aiResponse.detectedLanguage;
  }

  // Handle appointment booking
  if (aiResponse.intent === 'CONFIRMATION' && aiResponse.appointmentData) {
    const appointment = await handleAppointmentBooking(session, aiResponse.appointmentData);
    aiResponse.bookedAppointment = appointment;
  }

  // Store AI response
  session.messages.push({
    role: 'assistant',
    content: aiResponse.message,
    intent: aiResponse.intent,
    timestamp: new Date().toISOString(),
    language: aiResponse.detectedLanguage
  });

  return {
    sessionId,
    response: aiResponse,
    sessionStats: {
      messageCount: session.messages.length,
      duration: Math.floor((Date.now() - session.startTime) / 1000),
      detectedLanguage: session.detectedLanguage
    }
  };
}

/**
 * Process audio → transcript → AI response → TTS audio
 */
export async function processVoiceMessage(sessionId, audioBuffer, languageCode) {
  const session = activeSessions.get(sessionId);
  if (!session) throw new Error('Session not found');

  // Step 1: Speech to Text
  const sttResult = await transcribeAudio(
    audioBuffer,
    languageCode || session.detectedLanguage,
    'WEBM_OPUS',
    48000
  );

  if (!sttResult.transcript || sttResult.transcript.trim() === '') {
    return {
      sessionId,
      transcript: '',
      detectedLanguage: languageCode,
      response: null,
      audioBase64: null,
      error: 'Could not transcribe audio'
    };
  }

  console.log(`[Session ${sessionId}] Transcript: "${sttResult.transcript}" (${sttResult.detectedLanguage})`);

  // Step 2: Process with Gemini
  const result = await processTextMessage(sessionId, sttResult.transcript, sttResult.detectedLanguage);

  // Step 3: Text to Speech
  let audioBase64 = null;
  try {
    const audioBuffer = await synthesizeSpeech(
      result.response.message,
      result.response.detectedLanguage || session.detectedLanguage
    );
    audioBase64 = audioBuffer.toString('base64');
  } catch (ttsError) {
    console.error('[TTS] Failed to synthesize:', ttsError.message);
  }

  return {
    sessionId,
    transcript: sttResult.transcript,
    confidence: sttResult.confidence,
    detectedLanguage: sttResult.detectedLanguage,
    response: result.response,
    audioBase64,
    sessionStats: result.sessionStats
  };
}

/**
 * Get initial greeting audio
 */
export async function getGreeting(sessionId) {
  const session = activeSessions.get(sessionId);
  if (!session) throw new Error('Session not found');

  const greeting = await session.gemini.getGreeting();
  
  // TTS the greeting
  let audioBase64 = null;
  try {
    const audioBuffer = await synthesizeSpeech(greeting, session.detectedLanguage);
    audioBase64 = audioBuffer.toString('base64');
  } catch (error) {
    console.error('[Greeting] TTS failed:', error.message);
  }

  session.messages.push({
    role: 'assistant',
    content: greeting,
    intent: 'GREETING',
    timestamp: new Date().toISOString(),
    language: session.detectedLanguage
  });

  return { greeting, audioBase64, detectedLanguage: session.detectedLanguage };
}

/**
 * End a session and save transcript
 */
export function endSession(sessionId) {
  const session = activeSessions.get(sessionId);
  if (!session) return null;

  const summary = {
    sessionId,
    clinicId: session.clinicId,
    startTime: session.startTime,
    endTime: new Date(),
    duration: Math.floor((Date.now() - session.startTime) / 1000),
    messageCount: session.messages.length,
    detectedLanguage: session.detectedLanguage,
    appointments: session.appointments,
    messages: session.messages
  };

  activeSessions.delete(sessionId);
  return summary;
}

async function handleAppointmentBooking(session, appointmentData) {
  const appointment = {
    id: uuidv4(),
    clinicId: session.clinicId,
    sessionId: session.id,
    ...appointmentData,
    status: 'confirmed',
    bookedAt: new Date().toISOString(),
    language: session.detectedLanguage
  };

  saveAppointment(appointment);
  session.appointments.push(appointment);
  
  console.log(`[Appointment] Booked: ${appointment.id} for ${appointment.patientName}`);
  return appointment;
}

export default { createSession, getSession, updateSessionLanguage, processTextMessage, processVoiceMessage, getGreeting, endSession };
