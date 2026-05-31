import speech from '@google-cloud/speech';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

// GCP Speech-to-Text client
let speechClient;

function getSpeechClient() {
  if (!speechClient) {
    // Uses Application Default Credentials (gcloud auth application-default login)
    speechClient = new speech.SpeechClient({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID
    });
  }
  return speechClient;
}

// Language codes supported by GCP Speech-to-Text for Indian languages
export const SUPPORTED_LANGUAGES = [
  { code: 'hi-IN', name: 'हिंदी (Hindi)', flag: '🇮🇳', nativeName: 'हिंदी' },
  { code: 'bn-IN', name: 'বাংলা (Bengali)', flag: '🇮🇳', nativeName: 'বাংলা' },
  { code: 'te-IN', name: 'తెలుగు (Telugu)', flag: '🇮🇳', nativeName: 'తెలుగు' },
  { code: 'mr-IN', name: 'मराठी (Marathi)', flag: '🇮🇳', nativeName: 'मराठी' },
  { code: 'ta-IN', name: 'தமிழ் (Tamil)', flag: '🇮🇳', nativeName: 'தமிழ்' },
  { code: 'gu-IN', name: 'ગુજરાતી (Gujarati)', flag: '🇮🇳', nativeName: 'ગુજરાતી' },
  { code: 'ur-IN', name: 'اردو (Urdu)', flag: '🇮🇳', nativeName: 'اردو' },
  { code: 'kn-IN', name: 'ಕನ್ನಡ (Kannada)', flag: '🇮🇳', nativeName: 'ಕನ್ನಡ' },
  { code: 'ml-IN', name: 'മലയാളം (Malayalam)', flag: '🇮🇳', nativeName: 'മലയാളം' },
  { code: 'pa-IN', name: 'ਪੰਜਾਬੀ (Punjabi)', flag: '🇮🇳', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'or-IN', name: 'ଓଡ଼ିଆ (Odia)', flag: '🇮🇳', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'en-IN', name: 'English (India)', flag: '🇮🇳', nativeName: 'English' },
];

/**
 * Transcribe audio buffer using GCP Speech-to-Text
 * @param {Buffer} audioBuffer - Audio data as buffer
 * @param {string} languageCode - Primary language code (e.g., 'hi-IN')
 * @param {string} encoding - Audio encoding (WEBM_OPUS, LINEAR16, etc.)
 * @param {number} sampleRate - Sample rate in Hz
 */
export async function transcribeAudio(audioBuffer, languageCode = 'hi-IN', encoding = 'WEBM_OPUS', sampleRate = 48000) {
  try {
    const client = getSpeechClient();
    
    // Build alternative language codes for auto-detection
    const alternativeLanguageCodes = SUPPORTED_LANGUAGES
      .filter(l => l.code !== languageCode)
      .slice(0, 2)  // GCP supports up to 3 alternatives
      .map(l => l.code);

    const request = {
      audio: {
        content: audioBuffer.toString('base64')
      },
      config: {
        encoding: encoding,
        sampleRateHertz: sampleRate,
        languageCode: languageCode,
        alternativeLanguageCodes: alternativeLanguageCodes,
        enableAutomaticPunctuation: true,
        model: 'latest_long',
        useEnhanced: true,
        speechContexts: [
          {
            phrases: [
              // Medical context phrases in multiple languages
              'appointment', 'doctor', 'medicine', 'clinic', 'hospital', 'emergency',
              'appointment booking', 'cancel appointment', 'doctor available',
              // Hindi medical terms
              'डॉक्टर', 'अपॉइंटमेंट', 'दवाई', 'क्लिनिक', 'अस्पताल', 'इमरजेंसी',
              // Tamil
              'மருத்துவர்', 'சந்திப்பு',
              // Telugu
              'డాక్టర్', 'అపాయింట్మెంట్',
              // Marathi
              'डॉक्टर', 'भेट',
            ],
            boost: 15
          }
        ]
      }
    };

    const [response] = await client.recognize(request);
    
    if (!response.results || response.results.length === 0) {
      return { transcript: '', confidence: 0, detectedLanguage: languageCode };
    }

    const result = response.results[0];
    const alternative = result.alternatives[0];
    
    return {
      transcript: alternative.transcript || '',
      confidence: alternative.confidence || 0,
      detectedLanguage: result.languageCode || languageCode,
      words: alternative.words || []
    };
  } catch (error) {
    console.error('[STT] Transcription error:', error.message);
    
    // Return empty transcript on error - frontend will handle
    return { 
      transcript: '', 
      confidence: 0, 
      detectedLanguage: languageCode,
      error: error.message
    };
  }
}

/**
 * Create a streaming speech recognition session
 */
export function createStreamingRecognition(languageCode, onTranscript, onError) {
  try {
    const client = getSpeechClient();
    
    const request = {
      config: {
        encoding: 'WEBM_OPUS',
        sampleRateHertz: 48000,
        languageCode: languageCode,
        alternativeLanguageCodes: SUPPORTED_LANGUAGES
          .filter(l => l.code !== languageCode)
          .slice(0, 2)
          .map(l => l.code),
        enableAutomaticPunctuation: true,
        model: 'latest_long',
        useEnhanced: true,
      },
      interimResults: true,
    };

    const recognizeStream = client
      .streamingRecognize(request)
      .on('error', (err) => {
        console.error('[STT Stream] Error:', err.message);
        if (onError) onError(err);
      })
      .on('data', (data) => {
        if (data.results[0] && data.results[0].alternatives[0]) {
          const result = {
            transcript: data.results[0].alternatives[0].transcript,
            isFinal: data.results[0].isFinal,
            confidence: data.results[0].alternatives[0].confidence || 0,
            detectedLanguage: data.results[0].languageCode || languageCode
          };
          if (onTranscript) onTranscript(result);
        }
      });

    return recognizeStream;
  } catch (error) {
    console.error('[STT] Failed to create streaming session:', error.message);
    throw error;
  }
}

export default { transcribeAudio, createStreamingRecognition, SUPPORTED_LANGUAGES };
