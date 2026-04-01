// Manages live speech-to-text, pace tracking, and filler word detection using the Web Speech API.

import { useState, useRef, useCallback, useEffect } from 'react';
import { updatePace, resetPaceState } from '../engines/paceAnalyzer.js';
import { updateFillers, resetFillerState } from '../engines/fillerDetector.js';

// Chrome uses the prefixed version, Firefox/Safari use the standard one
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export function useSpeechRecognition() {
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [wpmStatus, setWpmStatus] = useState('ok');
  const [fillerStatus, setFillerStatus] = useState('ok');
  const [fillerCount, setFillerCount] = useState(0);
  const [totalWords, setTotalWords] = useState(0);
  const [currentWpm, setCurrentWpm] = useState(0);

  const recognitionRef = useRef(null);
  const shouldBeRunningRef = useRef(false);
  // Accumulate final transcript in a ref so the onresult handler always
  // sees the latest value without needing it as a state dependency
  const finalTranscriptRef = useRef('');

  const createRecognition = useCallback(() => {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;

        if (result.isFinal) {
          finalTranscriptRef.current += text + ' ';
          setTranscript(finalTranscriptRef.current.trim());

          // Only feed final segments into the engines — interim results
          // aren't stable enough to score and would double-count words
          const timestamp = performance.now();
          const paceResult = updatePace(text, timestamp);
          const fillerResult = updateFillers(text);

          setWpmStatus(paceResult.status);
          setCurrentWpm(paceResult.wpm);
          setFillerStatus(fillerResult.status);
          setFillerCount(fillerResult.fillerCount);
          setTotalWords(fillerResult.totalWords);
        } else {
          interim += text;
        }
      }

      setInterimTranscript(interim);
    };

    recognition.onerror = (event) => {
      // 'no-speech' fires naturally during silence with continuous mode — not a real error
      if (event.error !== 'no-speech') {
        console.warn('[useSpeechRecognition] Error:', event.error);
      }
    };

    recognition.onend = () => {
      // Chrome often stops recognition unexpectedly even with continuous: true.
      // If we're still supposed to be running, restart after a short delay.
      if (shouldBeRunningRef.current) {
        setTimeout(() => {
          if (shouldBeRunningRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch {
              // Already started — safe to ignore
            }
          }
        }, 300);
      }
    };

    return recognition;
  }, []);

  const start = useCallback(() => {
    if (!SpeechRecognition) {
      console.warn('[useSpeechRecognition] Web Speech API is not supported in this browser.');
      return;
    }

    // Reset everything for a clean session
    finalTranscriptRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setWpmStatus('ok');
    setFillerStatus('ok');
    setFillerCount(0);
    setTotalWords(0);
    setCurrentWpm(0);
    resetPaceState();
    resetFillerState();

    shouldBeRunningRef.current = true;
    const recognition = createRecognition();
    recognitionRef.current = recognition;
    recognition.start();
  }, [createRecognition]);

  const stop = useCallback(() => {
    shouldBeRunningRef.current = false;
    recognitionRef.current?.stop();
    setInterimTranscript('');
  }, []);

  // Stop recognition if the component using this hook unmounts mid-session
  useEffect(() => {
    return () => {
      shouldBeRunningRef.current = false;
      recognitionRef.current?.stop();
    };
  }, []);

  return {
    transcript,
    interimTranscript,
    wpmStatus,
    fillerStatus,
    fillerCount,
    totalWords,
    currentWpm,
    start,
    stop,
    supported: !!SpeechRecognition,
  };
}
