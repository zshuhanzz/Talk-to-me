// Calculates rolling words-per-minute and flags speaking pace as too slow, too fast, or ok.

import {
  WPM_SLOW_THRESHOLD,
  WPM_FAST_THRESHOLD,
  WPM_ROLLING_WINDOW_SECONDS,
  WPM_MIN_SPEAKING_SECONDS,
} from '../config/thresholds.js';

// Module-level state — reset by resetPaceState() on each session start
let wordEvents = []; // array of { wordCount, timestamp }
let sessionStartTime = null;

export function updatePace(newWords, timestamp) {
  if (!newWords || !newWords.trim()) {
    return { wpm: 0, status: 'ok' };
  }

  const words = newWords.trim().split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) {
    return { wpm: 0, status: 'ok' };
  }

  // Record when speaking first began
  if (sessionStartTime === null) sessionStartTime = timestamp;

  // Push this batch of new words into the event log
  wordEvents.push({ wordCount: words.length, timestamp });

  // Drop events that fell outside the rolling window
  const windowStart = timestamp - WPM_ROLLING_WINDOW_SECONDS * 1000;
  wordEvents = wordEvents.filter(e => e.timestamp >= windowStart);

  // Don't judge pace in the first few seconds — not enough data yet
  const totalElapsedSeconds = (timestamp - sessionStartTime) / 1000;
  if (totalElapsedSeconds < WPM_MIN_SPEAKING_SECONDS) {
    return { wpm: 0, status: 'ok' };
  }

  // Need at least two events to measure a time span
  if (wordEvents.length < 2) {
    return { wpm: 0, status: 'ok' };
  }

  const spanMs = wordEvents[wordEvents.length - 1].timestamp - wordEvents[0].timestamp;
  if (spanMs < 1000) {
    return { wpm: 0, status: 'ok' };
  }

  const totalWords = wordEvents.reduce((sum, e) => sum + e.wordCount, 0);
  const spanMinutes = spanMs / 60000;
  const wpm = Math.round(totalWords / spanMinutes);

  let status = 'ok';
  if (wpm < WPM_SLOW_THRESHOLD) status = 'slow';
  else if (wpm > WPM_FAST_THRESHOLD) status = 'fast';

  return { wpm, status };
}

export function resetPaceState() {
  wordEvents = [];
  sessionStartTime = null;
}
