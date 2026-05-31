import WebSocket from 'ws';

// Connect to the local WebSocket server with language set to Hindi
const ws = new WebSocket('ws://localhost:3001/ws?clinic=demo-clinic&lang=hi-IN');

ws.on('open', () => {
  console.log('[TEST] Connected to WebSocket, waiting for CONNECTED signal...');
});

ws.on('message', (data, isBinary) => {
  if (isBinary) {
    // We expect some TTS audio responses. We can ignore them or just log size.
    console.log(`[DEBUG RAW MSG]: Received binary audio chunk of size ${data.length}`);
    return;
  }

  const message = data.toString();
  let parsed;
  try {
    parsed = JSON.parse(message);
    console.log(`[DEBUG RAW MSG]: ${parsed.type}`);
  } catch (e) {
    console.log(`[DEBUG RAW MSG]: Non-JSON text received: ${message}`);
    return;
  }

  // Handle the conversation flow
  if (parsed.type === 'CONNECTED') {
    console.log('[SERVER]: VoiceRx WebSocket ready. Send START_SESSION to begin.');
    ws.send(JSON.stringify({ type: 'START_SESSION', language: 'hi-IN' }));
  } 
  
  else if (parsed.type === 'SESSION_STARTED') {
    console.log(`[AI GREETING]: ${parsed.greeting}`);
    console.log('---');
    
    // Send first message in ENGLISH to see if it responds in HINDI
    const patientMsg = "I need to book an appointment with Dr. Sharma.";
    console.log(`[PATIENT]: ${patientMsg}`);
    ws.send(JSON.stringify({
      type: 'TEXT_MESSAGE',
      text: patientMsg,
      language: 'hi-IN'
    }));
  }

  else if (parsed.type === 'TEXT_RESPONSE') {
    console.log(`[AI (${parsed.detectedLanguage})]: ${parsed.message}`);
    console.log(`Intent: ${parsed.intent}`);
    console.log('---');

    if (parsed.intent === 'GREETING' || parsed.intent === 'FAQ') {
       // Ignore, wait for booking prompt
    }

    // Now we reply with our details
    if (parsed.message.toLowerCase().includes('name') || parsed.message.toLowerCase().includes('नाम')) {
      const patientMsg = "My name is Test User. I want it for tomorrow 10 AM. Phone number is 7993901255.";
      console.log(`[PATIENT]: ${patientMsg}`);
      ws.send(JSON.stringify({
        type: 'TEXT_MESSAGE',
        text: patientMsg,
        language: 'hi-IN'
      }));
    }
  }

  else if (parsed.type === 'LANGUAGE_CHANGED') {
     console.log(`Language changed to ${parsed.language}`);
  }

  if (parsed.bookedAppointment) {
    console.log('✅ [SUCCESS] Appointment confirmed!');
    console.log(JSON.stringify(parsed.bookedAppointment, null, 2));
    process.exit(0);
  }
});

ws.on('error', (err) => {
  console.error('[TEST ERROR]:', err.message);
  process.exit(1);
});

ws.on('close', () => {
  console.log('[TEST] Connection closed.');
});
