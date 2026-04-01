// Determines whether the user is facing the camera using face landmark orientation.

import { FACE_TURN_THRESHOLD, NO_FACE_TIMEOUT_MS } from '../config/thresholds.js';

// FaceLandmarker uses a 478-point mesh. Key indices:
const NOSE_TIP = 1;
const LEFT_EYE_OUTER = 33;
const RIGHT_EYE_OUTER = 263;

export function analyzeAttention(faceResult, noFaceElapsedMs) {
  // No face in frame — use timeout to decide when to warn
  if (!faceResult?.faceLandmarks?.length) {
    if (noFaceElapsedMs > NO_FACE_TIMEOUT_MS) {
      return { ok: false, message: 'Look at camera' };
    }
    // Brief absence (looking down, blinking, etc.) — don't penalize yet
    return { ok: true, message: null };
  }

  const landmarks = faceResult.faceLandmarks[0];
  const noseTip = landmarks[NOSE_TIP];
  const leftEyeOuter = landmarks[LEFT_EYE_OUTER];
  const rightEyeOuter = landmarks[RIGHT_EYE_OUTER];

  // Estimate head orientation: when facing the camera the nose tip x should sit
  // roughly centered between the two outer eye corners. When the head turns, the
  // nose shifts toward one side. Normalize the offset by the eye span so it stays
  // consistent regardless of how far the user is from the camera.
  const eyeSpan = Math.abs(rightEyeOuter.x - leftEyeOuter.x);
  if (eyeSpan < 0.001) {
    // Face is edge-on or too small to measure — skip
    return { ok: true, message: null };
  }

  const eyeMidX = (leftEyeOuter.x + rightEyeOuter.x) / 2;
  const normalizedOffset = Math.abs(noseTip.x - eyeMidX) / eyeSpan;

  if (normalizedOffset > FACE_TURN_THRESHOLD) {
    return { ok: false, message: 'Look at camera' };
  }

  return { ok: true, message: null };
}
