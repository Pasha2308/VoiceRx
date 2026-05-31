import { createSession, getGreeting, processVoiceMessage, processTextMessage, endSession, updateSessionLanguage } from './conversationManager.js';
import { synthesizeSpeech } from './ttsService.js';

// Map of WebSocket clients to sessions
const wsSessionMap = new Map();

export function handleWebSocketConnection(ws, req) {
  let sessionId = null;
  let clinicId = 'demo-clinic';
  
  // Parse query params
  const url = new URL(req.url, 'http://localhost');
  clinicId = url.searchParams.get('clinic') || 'demo-clinic';
  const preferredLang = url.searchParams.get('lang') || 'hi-IN';

  console.log(`[WS] New session for clinic: ${clinicId}, lang: ${preferredLang}`);

  ws.on('message', async (data, isBinary) => {
    try {
      // Check if it's binary (audio) or JSON (control message)
      if (isBinary) {
        // Binary audio data
        if (!sessionId) {
          sendError(ws, 'No active session. Send START message first.');
          return;
        }

        const session = wsSessionMap.get(ws);
        if (!session) {
          sendError(ws, 'Session expired.');
          return;
        }

        // Process audio
        const result = await processVoiceMessage(sessionId, data, session.language);
        
        ws.send(JSON.stringify({
          type: 'VOICE_RESPONSE',
          transcript: result.transcript,
          confidence: result.confidence,
          detectedLanguage: result.detectedLanguage,
          message: result.response?.message,
          intent: result.response?.intent,
          audioBase64: result.audioBase64,
          appointmentData: result.response?.appointmentData,
          bookedAppointment: result.response?.bookedAppointment,
          isEmergency: result.response?.isEmergency,
          sessionStats: result.sessionStats
        }));

      } else {
        // JSON control message
        const message = JSON.parse(data.toString());
        
        switch (message.type) {
          case 'START_SESSION': {
            const requestedLang = message.language || preferredLang;
            const session = createSession(clinicId, requestedLang);
            sessionId = session.id;
            wsSessionMap.set(ws, { sessionId, language: requestedLang });
            
            // Send greeting
            const greetingResult = await getGreeting(sessionId);
            
            ws.send(JSON.stringify({
              type: 'SESSION_STARTED',
              sessionId,
              clinicId,
              greeting: greetingResult.greeting,
              audioBase64: greetingResult.audioBase64,
              detectedLanguage: greetingResult.detectedLanguage
            }));
            break;
          }
          
          case 'TEXT_MESSAGE': {
            if (!sessionId) {
              sendError(ws, 'No active session');
              return;
            }
            
            const result = await processTextMessage(sessionId, message.text, message.language);
            
            // TTS the response
            let audioBase64 = null;
            try {
              const audioBuffer = await synthesizeSpeech(
                result.response.message,
                result.response.detectedLanguage
              );
              audioBase64 = audioBuffer.toString('base64');
            } catch (e) {
              console.error('[WS] TTS failed:', e.message);
            }

            ws.send(JSON.stringify({
              type: 'TEXT_RESPONSE',
              message: result.response.message,
              intent: result.response.intent,
              audioBase64,
              appointmentData: result.response.appointmentData,
              bookedAppointment: result.response.bookedAppointment,
              isEmergency: result.response.isEmergency,
              detectedLanguage: result.response.detectedLanguage,
              sessionStats: result.sessionStats
            }));
            break;
          }

          case 'CHANGE_LANGUAGE': {
            if (wsSessionMap.has(ws)) {
              const sessionInfo = wsSessionMap.get(ws);
              sessionInfo.language = message.language;
              wsSessionMap.set(ws, sessionInfo);
              if (sessionId) {
                updateSessionLanguage(sessionId, message.language);
              }
            }
            ws.send(JSON.stringify({ type: 'LANGUAGE_CHANGED', language: message.language }));
            break;
          }

          case 'END_SESSION': {
            if (sessionId) {
              const summary = endSession(sessionId);
              ws.send(JSON.stringify({ type: 'SESSION_ENDED', summary }));
              wsSessionMap.delete(ws);
              sessionId = null;
            }
            break;
          }

          case 'PING':
            ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
            break;

          default:
            sendError(ws, `Unknown message type: ${message.type}`);
        }
      }
    } catch (error) {
      console.error('[WS] Error handling message:', error.message);
      sendError(ws, error.message);
    }
  });

  ws.on('close', () => {
    console.log(`[WS] Connection closed for session: ${sessionId}`);
    if (sessionId) {
      endSession(sessionId);
    }
    wsSessionMap.delete(ws);
  });

  ws.on('error', (err) => {
    console.error('[WS] Connection error:', err.message);
  });

  // Send ready signal
  ws.send(JSON.stringify({
    type: 'CONNECTED',
    message: 'VoiceRx WebSocket ready. Send START_SESSION to begin.',
    clinicId,
    timestamp: Date.now()
  }));
}

function sendError(ws, message) {
  if (ws.readyState === 1) { // OPEN
    ws.send(JSON.stringify({ type: 'ERROR', message }));
  }
}

export default { handleWebSocketConnection };
