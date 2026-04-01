// Combines all analyzer results into a single prioritized warning and an overall "all good" flag.

export function runCoachingEngine({
  postureResult,
  attentionResult,
  gestureResult,
  paceStatus,
  fillerStatus,
}) {
  // Priority order: most impactful issues shown first.
  // Only one warning is shown at a time — the highest priority one.

  if (!postureResult.ok) {
    return { warning: postureResult.message, allGood: false };
  }

  if (!attentionResult.ok) {
    return { warning: attentionResult.message, allGood: false };
  }

  if (fillerStatus === 'heavy') {
    return { warning: 'Too many filler words', allGood: false };
  }

  if (paceStatus === 'slow') {
    return { warning: 'Speak faster', allGood: false };
  }

  if (paceStatus === 'fast') {
    return { warning: 'Slow down', allGood: false };
  }

  if (!gestureResult.ok) {
    return { warning: gestureResult.message, allGood: false };
  }

  return { warning: null, allGood: true };
}
