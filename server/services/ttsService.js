import textToSpeech from '@google-cloud/text-to-speech';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

let ttsClient;

function getTTSClient() {
  if (!ttsClient) {
    // Uses Application Default Credentials (gcloud auth application-default login)
    // or GOOGLE_APPLICATION_CREDENTIALS env var if set
    ttsClient = new textToSpeech.TextToSpeechClient({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID
    });
  }
  return ttsClient;
}

// Best GCP TTS voices for each Indian language
// Priority: Neural2 > Wavenet > Standard
const VOICE_MAP = {
  'hi-IN': { name: 'hi-IN-Neural2-A', ssmlGender: 'FEMALE' },
  'bn-IN': { name: 'bn-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'te-IN': { name: 'te-IN-Standard-A', ssmlGender: 'FEMALE' },
  'mr-IN': { name: 'mr-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'ta-IN': { name: 'ta-IN-Neural2-A', ssmlGender: 'FEMALE' },
  'gu-IN': { name: 'gu-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'ur-IN': { name: 'ur-IN-Standard-A', ssmlGender: 'FEMALE' },
  'kn-IN': { name: 'kn-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'ml-IN': { name: 'ml-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'pa-IN': { name: 'pa-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'or-IN': { name: 'or-IN-Standard-A', ssmlGender: 'FEMALE' },
  'en-IN': { name: 'en-IN-Neural2-A', ssmlGender: 'FEMALE' },
};

// Fallback voices if primary not available
const FALLBACK_VOICE_MAP = {
  'hi-IN': { name: 'hi-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'bn-IN': { name: 'bn-IN-Standard-A', ssmlGender: 'FEMALE' },
  'te-IN': { name: 'te-IN-Standard-B', ssmlGender: 'MALE' },
  'mr-IN': { name: 'mr-IN-Standard-A', ssmlGender: 'FEMALE' },
  'ta-IN': { name: 'ta-IN-Wavenet-A', ssmlGender: 'FEMALE' },
  'gu-IN': { name: 'gu-IN-Standard-A', ssmlGender: 'FEMALE' },
  'ur-IN': { name: 'ur-IN-Standard-B', ssmlGender: 'MALE' },
  'kn-IN': { name: 'kn-IN-Standard-A', ssmlGender: 'FEMALE' },
  'ml-IN': { name: 'ml-IN-Standard-A', ssmlGender: 'FEMALE' },
  'pa-IN': { name: 'pa-IN-Standard-A', ssmlGender: 'FEMALE' },
  'or-IN': { name: 'or-IN-Standard-B', ssmlGender: 'MALE' },
  'en-IN': { name: 'en-IN-Wavenet-A', ssmlGender: 'FEMALE' },
};

/**
 * Convert text to speech using GCP TTS
 * @param {string} text - Text to synthesize
 * @param {string} languageCode - Language code (e.g., 'hi-IN')
 * @returns {Buffer} Audio content as buffer
 */
export async function synthesizeSpeech(text, languageCode = 'en-IN') {
  const voice = VOICE_MAP[languageCode] || VOICE_MAP['en-IN'];
  
  try {
    const client = getTTSClient();
    
    const request = {
      input: { text },
      voice: {
        languageCode: languageCode,
        name: voice.name,
        ssmlGender: voice.ssmlGender
      },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: 0.90,   // Slower for natural human-like cadence
        pitch: 0.5,           // Slight pitch adjustment for warmth
        volumeGainDb: 0.0,
        effectsProfileId: ['telephony-class-application']  // Optimized for phone-like audio
      }
    };

    const [response] = await client.synthesizeSpeech(request);
    return response.audioContent;
    
  } catch (error) {
    // Try fallback voice
    const fallback = FALLBACK_VOICE_MAP[languageCode] || FALLBACK_VOICE_MAP['en-IN'];
    console.warn(`[TTS] Primary voice failed for ${languageCode}, trying fallback: ${fallback.name}`);
    
    try {
      const client = getTTSClient();
      const fallbackRequest = {
        input: { text },
        voice: {
          languageCode: languageCode,
          name: fallback.name,
          ssmlGender: fallback.ssmlGender
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: 0.90,
          pitch: 0.5
        }
      };
      const [fallbackResponse] = await client.synthesizeSpeech(fallbackRequest);
      return fallbackResponse.audioContent;
    } catch (fallbackError) {
      console.error('[TTS] Fallback also failed:', fallbackError.message);
      throw fallbackError;
    }
  }
}

/**
 * Get all available voices for Indian languages
 */
export async function getAvailableVoices() {
  try {
    const client = getTTSClient();
    const [result] = await client.listVoices({});
    
    const indianVoices = result.voices.filter(v => 
      v.languageCodes.some(lc => lc.includes('-IN'))
    );
    
    return indianVoices.map(v => ({
      name: v.name,
      languageCodes: v.languageCodes,
      gender: v.ssmlGender,
      naturalSampleRateHertz: v.naturalSampleRateHertz
    }));
  } catch (error) {
    console.error('[TTS] Failed to list voices:', error.message);
    return Object.entries(VOICE_MAP).map(([lang, voice]) => ({
      name: voice.name,
      languageCodes: [lang],
      gender: voice.ssmlGender
    }));
  }
}

export default { synthesizeSpeech, getAvailableVoices, VOICE_MAP };
