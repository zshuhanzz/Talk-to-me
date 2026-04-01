// Determines whether the user's posture is good or bad using pose landmarks.

import {
  SHOULDER_TILT_THRESHOLD,
  NOSE_ABOVE_SHOULDER_MARGIN,
  LANDMARK_VISIBILITY_MIN,
} from '../config/thresholds.js';

// MediaPipe Pose landmark indices
const NOSE = 0;
const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;

export function analyzePosture(poseResult) {
  if (!poseResult?.landmarks?.length) {
    // No person detected — don't penalize
    return { ok: true, message: null };
  }

  const landmarks = poseResult.landmarks[0];
  const nose = landmarks[NOSE];
  const leftShoulder = landmarks[LEFT_SHOULDER];
  const rightShoulder = landmarks[RIGHT_SHOULDER];

  // Skip if key landmarks aren't visible enough (e.g. person is turned away)
  if (
    leftShoulder.visibility < LANDMARK_VISIBILITY_MIN ||
    rightShoulder.visibility < LANDMARK_VISIBILITY_MIN
  ) {
    return { ok: true, message: null };
  }

  // Check shoulder level — uneven shoulders = slouching sideways
  const shoulderTilt = Math.abs(leftShoulder.y - rightShoulder.y);
  if (shoulderTilt > SHOULDER_TILT_THRESHOLD) {
    return { ok: false, message: 'Sit upright' };
  }

  // Check nose is above shoulder midpoint — in MediaPipe, y=0 is top, y=1 is bottom,
  // so "above" means a smaller y value. If nose.y >= shoulderMidY the head has dropped.
  const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
  if (nose.y > shoulderMidY - NOSE_ABOVE_SHOULDER_MARGIN) {
    return { ok: false, message: 'Sit upright' };
  }

  return { ok: true, message: null };
}
