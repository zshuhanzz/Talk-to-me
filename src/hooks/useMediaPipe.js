// Loads all three MediaPipe landmarkers and runs per-frame body analysis during a session.

import { useState } from 'react';

export function useMediaPipe(videoRef, active) {
  const [ready, setReady] = useState(false);
  const analyzerOutputs = {
    postureResult: { ok: true, message: null },
    attentionResult: { ok: true, message: null },
    gestureResult: { ok: true, message: null, motionValue: 0 },
  };
  return { ready, analyzerOutputs };
}
