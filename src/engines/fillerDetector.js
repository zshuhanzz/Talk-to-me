// Counts filler words in the transcript and flags usage as ok or heavy.

import { FILLER_RATIO_THRESHOLD, FILLER_MIN_WORDS } from '../config/thresholds.js';
import { SINGLE_FILLERS, PHRASE_FILLERS } from '../config/fillerWords.js';

// Module-level state — reset by resetFillerState() on each session start
let totalFillerCount = 0;
let totalWordCount = 0;

export function updateFillers(newSegment) {
  if (!newSegment || !newSegment.trim()) {
    return { fillerCount: totalFillerCount, totalWords: totalWordCount, ratio: 0, status: 'ok' };
  }

  const lower = newSegment.toLowerCase();
  const words = lower.split(/\s+/).filter(w => w.length > 0);

  totalWordCount += words.length;

  // Check each word against the single-word filler list
  for (const raw of words) {
    const clean = raw.replace(/[^a-z]/g, '');
    if (SINGLE_FILLERS.includes(clean)) {
      totalFillerCount++;
    }
  }

  // Check for multi-word filler phrases in the full segment text
  const cleanedText = lower.replace(/[^a-z\s]/g, '');
  for (const phrase of PHRASE_FILLERS) {
    let searchFrom = 0;
    while (true) {
      const idx = cleanedText.indexOf(phrase, searchFrom);
      if (idx === -1) break;
      totalFillerCount++;
      searchFrom = idx + phrase.length;
    }
  }

  // Don't report a ratio until there's enough speech to be meaningful
  if (totalWordCount < FILLER_MIN_WORDS) {
    return { fillerCount: totalFillerCount, totalWords: totalWordCount, ratio: 0, status: 'ok' };
  }

  const ratio = totalFillerCount / totalWordCount;
  const status = ratio > FILLER_RATIO_THRESHOLD ? 'heavy' : 'ok';

  return { fillerCount: totalFillerCount, totalWords: totalWordCount, ratio, status };
}

export function resetFillerState() {
  totalFillerCount = 0;
  totalWordCount = 0;
}
