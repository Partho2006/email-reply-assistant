import { useCallback, useEffect, useRef, useState } from 'react';

interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

const Ctor: RecognitionCtor | undefined =
  (window as unknown as { SpeechRecognition?: RecognitionCtor }).SpeechRecognition ??
  (window as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition;

export function speechErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. Allow the microphone for this page and try again.';
    case 'audio-capture':
      return 'No microphone was found.';
    case 'network':
      return 'Chrome’s speech service could not be reached. Voice input needs an internet connection.';
    case 'language-not-supported':
      return 'That language is not supported for voice input.';
    default:
      return `Voice input stopped (${code}).`;
  }
}

/** Browser speech-to-text. Calls onDone with the full transcript when listening stops. */
export function useSpeech(lang: string, onDone: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef('');
  const interimRef = useRef('');
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const start = useCallback(() => {
    if (!Ctor) return;
    setErrorCode(null);
    finalRef.current = '';
    interimRef.current = '';
    setInterim('');

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let pending = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalRef.current += `${result[0].transcript} `;
        else pending += result[0].transcript;
      }
      interimRef.current = pending;
      setInterim(pending);
    };
    rec.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') setErrorCode(event.error);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
      recRef.current = null;
      const text = `${finalRef.current}${interimRef.current}`.replace(/\s+/g, ' ').trim();
      if (text) doneRef.current(text);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setErrorCode('audio-capture');
    }
  }, [lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported: Boolean(Ctor), listening, interim, errorCode, start, stop };
}
