import { createContext, useContext, useState, useRef, useCallback } from 'react';

// ─── Initial state shape ──────────────────────────────────────────────────────
// This is the single shared store that bridges the live session and summary screen.
// All live analysis state lives in SessionScreen's local state/refs — only
// session-level data that needs to survive screen navigation lives here.

const defaultState = {
  // Mode selected on the landing screen: 'presentation' | 'interview' | null
  mode: null,

  // Per-frame analysis log accumulated during the session.
  // Each entry: { timestamp, postureOk, attentionOk, gestureOk }
  frameLog: [],

  // Speaking pace samples accumulated via useSpeechRecognition.
  // Each entry: { timestamp, wpm }
  paceLog: [],

  // Filler word totals at session end.
  fillerData: {
    fillerCount: 0,
    totalWords: 0,
  },

  // Raw MediaRecorder chunks accumulated during the session.
  // Cleared if user clicks Discard on the summary screen.
  recordingChunks: [],

  // Total bytes in recordingChunks (tracked separately to avoid re-counting)
  recordingBytes: 0,

  // Session timing
  sessionStartTime: null,  // Date.now() when session started
  sessionDuration: 0,      // seconds, set on session stop

  // Whether recording was stopped because it hit the memory limit
  recordingTruncated: false,
};

// ─── Context creation ─────────────────────────────────────────────────────────
const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [state, setState] = useState(defaultState);

  // Use a ref for the frame log so the session screen can push frames
  // without triggering re-renders on every frame (performance critical).
  // The ref is flushed into state when the session ends.
  const frameLogRef = useRef([]);
  const paceLogRef = useRef([]);
  const fillerDataRef = useRef({ fillerCount: 0, totalWords: 0 });

  // ── Setters ────────────────────────────────────────────────────────────────

  const setMode = useCallback((mode) => {
    setState(prev => ({ ...prev, mode }));
  }, []);

  const setSessionStartTime = useCallback((time) => {
    setState(prev => ({ ...prev, sessionStartTime: time }));
    // Reset all logs for a fresh session
    frameLogRef.current = [];
    paceLogRef.current = [];
    fillerDataRef.current = { fillerCount: 0, totalWords: 0 };
  }, []);

  // Called every animation frame from useMediaPipe — writes to ref only (no re-render)
  const pushFrameLog = useCallback((entry) => {
    frameLogRef.current.push(entry);
  }, []);

  // Called from useSpeechRecognition when a new WPM sample is available
  const pushPaceLog = useCallback((entry) => {
    paceLogRef.current.push(entry);
  }, []);

  // Called from useSpeechRecognition to update filler totals
  const updateFillerData = useCallback((fillerCount, totalWords) => {
    fillerDataRef.current = { fillerCount, totalWords };
  }, []);

  // Called from useMediaRecorder on each chunk
  const pushRecordingChunk = useCallback((chunk) => {
    setState(prev => {
      const newBytes = prev.recordingBytes + chunk.size;
      return {
        ...prev,
        recordingChunks: [...prev.recordingChunks, chunk],
        recordingBytes: newBytes,
      };
    });
  }, []);

  const setRecordingTruncated = useCallback((value) => {
    setState(prev => ({ ...prev, recordingTruncated: value }));
  }, []);

  // Called when the user clicks Stop — flushes all ref data into state
  // so the summary screen can read it.
  const finalizeSession = useCallback((durationSeconds) => {
    setState(prev => ({
      ...prev,
      frameLog: [...frameLogRef.current],
      paceLog: [...paceLogRef.current],
      fillerData: { ...fillerDataRef.current },
      sessionDuration: durationSeconds,
    }));
  }, []);

  // Called when the user clicks Discard on the summary screen
  const discardSession = useCallback(() => {
    frameLogRef.current = [];
    paceLogRef.current = [];
    fillerDataRef.current = { fillerCount: 0, totalWords: 0 };
    setState(defaultState);
  }, []);

  const value = {
    ...state,
    setMode,
    setSessionStartTime,
    pushFrameLog,
    pushPaceLog,
    updateFillerData,
    pushRecordingChunk,
    setRecordingTruncated,
    finalizeSession,
    discardSession,
  };

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
}

// ─── Hook for consuming the context ──────────────────────────────────────────
export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return ctx;
}
