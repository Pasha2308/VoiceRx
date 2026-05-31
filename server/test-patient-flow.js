import WebSocket from 'ws';

const WS_URL = 'ws://localhost:3001/ws?clinic=demo-clinic&lang=en-IN';
const ws = new WebSocket(WS_URL);

let step = 0;
const testPhoneNumber = '7993901255';

ws.on('open', () => {
  console.log('[TEST] Connected to WebSocket, waiting for CONNECTED signal...');
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  console.log('[DEBUG RAW MSG]:', msg.type);
  
  if (msg.type === 'CONNECTED') {
    console.log('[SERVER]:', msg.message);
    ws.send(JSON.stringify({ type: 'START_SESSION', language: 'en-IN' }));
  }
  
  if (msg.type === 'SESSION_STARTED') {
    console.log('[AI GREETING]:', msg.greeting);
    console.log('---');
    
    // Step 1: Initiate booking
    setTimeout(() => {
      console.log('[PATIENT]: I need to book an appointment with Dr. Sharma.');
      ws.send(JSON.stringify({
        type: 'TEXT_MESSAGE',
        text: 'I need to book an appointment with Dr. Sharma.',
        language: 'en-IN'
      }));
    }, 1000);
  }
  
  if (msg.type === 'TEXT_RESPONSE') {
    console.log('[AI]:', msg.message);
    console.log('Intent:', msg.intent);
    console.log('---');

    // Step 2: AI should ask for details (name, date, reason, phone number)
    if (msg.intent === 'BOOK_APPOINTMENT' && step === 0) {
      step = 1;
      setTimeout(() => {
        const text = `My name is Test User. I want the appointment for tomorrow at 10 AM. I have a headache. My phone number is ${testPhoneNumber}.`;
        console.log('[PATIENT]:', text);
        ws.send(JSON.stringify({
          type: 'TEXT_MESSAGE',
          text: text,
          language: 'en-IN'
        }));
      }, 1000);
    } 
    // Step 3: AI should confirm or ask for missing details
    else if (msg.intent === 'BOOK_APPOINTMENT' && step === 1) {
       step = 2;
       setTimeout(() => {
         console.log('[PATIENT]: Yes, please confirm it.');
         ws.send(JSON.stringify({
           type: 'TEXT_MESSAGE',
           text: 'Yes, please confirm it.',
           language: 'en-IN'
         }));
       }, 1000);
    }
    // Step 4: AI should return CONFIRMATION
    else if (msg.intent === 'CONFIRMATION') {
       console.log('✅ [SUCCESS] Appointment confirmed!');
       console.log('Booking details from AI:', JSON.stringify(msg.bookedAppointment, null, 2));
       
       if (msg.bookedAppointment && msg.bookedAppointment.phone === testPhoneNumber) {
         console.log('✅ [SUCCESS] Phone number successfully captured and saved in database!');
         process.exit(0);
       } else {
         console.error('❌ [ERROR] Phone number was not captured correctly!');
         console.error('Expected:', testPhoneNumber);
         console.error('Got:', msg.bookedAppointment?.phone);
         process.exit(1);
       }
    }
  }

  if (msg.type === 'ERROR') {
    console.error('❌ [ERROR] from server:', msg.message);
    process.exit(1);
  }
});

ws.on('close', () => {
  console.log('[TEST] Connection closed');
});

ws.on('error', (err) => {
  console.error('[TEST] WebSocket Error:', err);
  process.exit(1);
});

// Timeout after 45 seconds
setTimeout(() => {
  console.error('❌ [ERROR] Test timed out');
  process.exit(1);
}, 45000);
