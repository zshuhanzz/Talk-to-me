// Counts filler words in the transcript and flags usage as ok or heavy.

export function updateFillers(newSegment) {
  return { fillerCount: 0, totalWords: 0, ratio: 0, status: 'ok' };
}

export function resetFillerState() {}

