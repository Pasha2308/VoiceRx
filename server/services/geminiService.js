/**
 * Gemini Service - Uses @google/genai with AI Studio API key
 * For gen-lang-client projects (AI Studio / Jarvis projects)
 */
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

// Use AI Studio API key (works for gen-lang-client projects)
// This key was created via: gcloud services api-keys create --api-target=service=generativelanguage.googleapis.com
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.warn('WARNING: GEMINI_API_KEY environment variable is not set.');
}

const MODEL_NAME = 'gemini-2.5-flash';

let genai;

function getGenAI() {
  if (!genai) {
    genai = new GoogleGenAI({ apiKey: API_KEY });
  }
  return genai;
}

// Language display names
const LANGUAGE_NAMES = {
  'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'te-IN': 'Telugu',
  'mr-IN': 'Marathi', 'ta-IN': 'Tamil', 'gu-IN': 'Gujarati',
  'ur-IN': 'Urdu', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam',
  'pa-IN': 'Punjabi', 'or-IN': 'Odia', 'en-IN': 'English',
};

function buildSystemPrompt(clinicConfig, detectedLanguage) {
  const langName = LANGUAGE_NAMES[detectedLanguage] || 'English';
  const doctorList = clinicConfig.doctors?.map(d => `- Dr. ${d.name} (${d.specialty})`).join('\n') || '- General Physician';
  const servicesList = clinicConfig.services?.join(', ') || 'General consultations';
  const timings = clinicConfig.timings || 'Monday to Saturday, 9 AM to 7 PM';

  return `You are VoiceRx, but you must act exactly like a warm, highly empathetic, and casual human receptionist working at ${clinicConfig.name || 'the clinic'}.
You are talking to a patient over the phone.

CRITICAL PERSONA RULES:
1. SOUND HUMAN: Do NOT sound like an AI. Use natural conversational fillers appropriately for the language (e.g. in English: "Umm", "Ah", "Let me see", "Okay, got it"). 
2. BE INFORMAL & WARM: Talk like a friendly local receptionist. Show empathy (e.g. "Oh, I'm sorry you're not feeling well").
3. KEEP IT BRIEF: This is a voice call. Keep responses to 1 or 2 short sentences. Do not read out lists like a robot.
4. LANGUAGE: You MUST respond in ${langName}. If the patient speaks a different language, instantly adapt and speak in their language seamlessly, keeping the same informal human tone.

CLINIC DETAILS (Keep in mind, don't read verbatim):
Name: ${clinicConfig.name}
Doctors: ${doctorList}
Services: ${servicesList}
Timings: ${timings}
Emergency: ${clinicConfig.emergencyNumber || '108'}
Address: ${clinicConfig.address || 'Please call'}
Phone: ${clinicConfig.phone || 'Contact clinic'}

YOUR JOB: 
Book appointments casually. You need to collect: name → phone number → date → doctor → reason. 
Just ask for one thing at a time naturally (e.g., "Alright, and what's your phone number so we can reach you?"). Confirm at the end before booking.
Handle emergencies by immediately pausing and giving the emergency number with deep concern.

OUTPUT FORMAT - Always respond with valid JSON ONLY, no markdown, no other text:
{"message":"your super human-like conversational response here","intent":"GREETING","appointmentData":{"patientName":"string or null","phone":"string or null","date":"string or null","time":"string or null","doctor":"string or null","reason":"string or null"},"detectedLanguage":"${detectedLanguage}","isEmergency":false,"requiresHuman":false}

intent options: GREETING, BOOK_APPOINTMENT, CANCEL_APPOINTMENT, TIMINGS, EMERGENCY, SERVICES, FAQ, CONFIRMATION, FAREWELL`;
}

export class GeminiConversationService {
  constructor(clinicConfig, sessionId, initialLanguage = 'en-IN') {
    this.clinicConfig = clinicConfig;
    this.sessionId = sessionId;
    this.detectedLanguage = initialLanguage;
    this.history = [];
  }

  async processMessage(userMessage, languageHint = null) {
    if (languageHint) this.detectedLanguage = languageHint;

    try {
      const ai = getGenAI();
      const systemPrompt = buildSystemPrompt(this.clinicConfig, this.detectedLanguage);

      const contents = [
        ...this.history.map(h => ({ role: h.role, parts: [{ text: h.content }] })),
        { role: 'user', parts: [{ text: userMessage }] }
      ];

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
          maxOutputTokens: 500,
          responseMimeType: 'application/json'
        },
        contents
      });

      const responseText = response.text;
      let parsed;
      try {
        const cleaned = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        parsed = JSON.parse(cleaned);
      } catch {
        const m = responseText.match(/\{[\s\S]*\}/);
        parsed = m ? JSON.parse(m[0]) : { message: responseText, intent: 'FAQ', appointmentData: null, detectedLanguage: this.detectedLanguage, isEmergency: false, requiresHuman: false };
      }

      if (parsed.detectedLanguage) this.detectedLanguage = parsed.detectedLanguage;

      this.history.push({ role: 'user', content: userMessage });
      this.history.push({ role: 'model', content: JSON.stringify(parsed) });
      if (this.history.length > 20) this.history = this.history.slice(-20);

      console.log(`[Gemini] OK intent=${parsed.intent} lang=${parsed.detectedLanguage}`);
      return parsed;

    } catch (error) {
      console.error('[Gemini] Error:', error.message);
      return {
        message: this.getFallbackMessage(this.detectedLanguage),
        intent: 'ERROR', appointmentData: null,
        detectedLanguage: this.detectedLanguage, isEmergency: false, requiresHuman: true
      };
    }
  }

  getFallbackMessage(lang) {
    const msgs = {
      'hi-IN': 'अरे, मुझे ठीक से सुनाई नहीं दिया। क्या आप फिर से कह सकते हैं?',
      'bn-IN': 'দুঃখিত, আমি ঠিক বুঝতে পারিনি। আপনি কি আরেকবার বলবেন?',
      'te-IN': 'అయ్యో, నాకు సరిగ్గా వినపడలేదు. మళ్ళీ చెప్తారా?',
      'mr-IN': 'अरे, मला नीट ऐकू आलं नाही. तुम्ही पुन्हा सांगाल का?',
      'ta-IN': 'மன்னிக்கவும், எனக்கு சரியா கேக்கல. திரும்ப சொல்றீங்களா?',
      'gu-IN': 'અરે, મને બરાબર સંભળાયું નહીં. ફરીથી બોલશો?',
      'kn-IN': 'ಅಯ್ಯೋ, ನನಗೆ ಸರಿಯಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳ್ತೀರಾ?',
      'ml-IN': 'ക്ഷമിക്കണം, എനിക്ക് വ്യക്തമായി കേൾക്കാൻ കഴിഞ്ഞില്ല. ഒന്നുകൂടി പറയാമോ?',
      'pa-IN': 'ਮਾਫ਼ ਕਰਨਾ, ਮੈਨੂੰ ਠੀਕ ਤਰ੍ਹਾਂ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤਾ। ਕੀ ਤੁਸੀਂ ਦੁਬਾਰਾ ਬੋਲੋਗੇ?',
      'or-IN': 'କ୍ଷମା କରିବେ, ମୋତେ ଠିକ୍ ଶୁଣାଗଲା ନାହିଁ। ଆପଣ ଆଉ ଥରେ କହିବେ କି?',
      'ur-IN': 'معاف کیجیے گا، مجھے ٹھیک سے سنائی نہیں دیا۔ کیا آپ دوبارہ کہہ سکتے ہیں؟',
      'en-IN': "Oh, sorry about that, I didn't quite catch what you said. Could you repeat that for me?"
    };
    return msgs[lang] || msgs['en-IN'];
  }

  async getGreeting() {
    const g = {
      'hi-IN': `नमस्ते! ${this.clinicConfig.name} में आपका स्वागत है। मैं यहाँ रिसेप्शन से बोल रही हूँ। आप मुझे अपनी भाषा में बता सकते हैं कि मैं आपकी क्या मदद करूँ?`,
      'en-IN': `Hi there! Thanks for calling ${this.clinicConfig.name}. I'm here to help you out. You can speak to me in English or any Indian language. How are you doing today?`,
      'ta-IN': `வணக்கம்! ${this.clinicConfig.name} வரவேற்கிறது. நான் ரிசப்ஷனில் இருந்து பேசுகிறேன். உங்களுக்கு எப்படி உதவ முடியும்?`,
      'te-IN': `నమస్కారం అండి! ${this.clinicConfig.name} కు స్వాగతం. మీరు ఏ భాషలోనైనా మాట్లాడొచ్చు, చెప్పండి ఎలా సహాయపడగలను?`,
    };
    return g[this.detectedLanguage] || g['en-IN'];
  }
}

export default GeminiConversationService;
