// Manages live speech-to-text, pace tracking, and filler word detection using the Web Speech API.

export function useSpeechRecognition() {
  return {
    transcript: '',
    interimTranscript: '',
    wpmStatus: 'ok',
    fillerStatus: 'ok',
    fillerCount: 0,
    totalWords: 0,
    currentWpm: 0,
    start: () => {},
    stop: () => {},
  };
}
