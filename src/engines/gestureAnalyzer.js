// Measures hand motion over a rolling window to detect too little or too much gesturing.

import {
  GESTURE_WINDOW_FRAMES,
  GESTURE_TOO_STILL_THRESHOLD,
  GESTURE_TOO_ACTIVE_THRESHOLD,
  GESTURE_CALIBRATION_SECONDS,
} from '../config/thresholds.js';

// Module-level state — reset by resetGestureState() on each session start
let prevLandmarks = null;
let motionWindow = [];
let calibrationSamples = [];
let calibrated = false;
let calibrationStartTime = null;
let stillThreshold = GESTURE_TOO_STILL_THRESHOLD;
let activeThreshold = GESTURE_TOO_ACTIVE_THRESHOLD;

function computeMotion(curr, prev) {
  if (!prev || !curr.length || !prev.length) return 0;

  let total = 0;
  let count = 0;
  const numHands = Math.min(curr.length, prev.length);

  for (let h = 0; h < numHands; h++) {
    for (let i = 0; i < curr[h].length; i++) {
      const dx = curr[h][i].x - prev[h][i].x;
      const dy = curr[h][i].y - prev[h][i].y;
      total += Math.sqrt(dx * dx + dy * dy);
      count++;
    }
  }

  return count > 0 ? total / count : 0;
}

export function analyzeGesture(handResult, timestamp) {
  const current = handResult?.landmarks || [];
  const motionValue = computeMotion(current, prevLandmarks);

  // Always save current landmarks for next frame delta
  if (current.length > 0) prevLandmarks = current;

  // Add to rolling motion window
  motionWindow.push(motionValue);
  if (motionWindow.length > GESTURE_WINDOW_FRAMES) motionWindow.shift();

  // Calibration phase: first GESTURE_CALIBRATION_SECONDS of motion data sets the baseline
  if (!calibrated) {
    if (calibrationStartTime === null) calibrationStartTime = timestamp;

    const elapsed = (timestamp - calibrationStartTime) / 1000;

    if (elapsed < GESTURE_CALIBRATION_SECONDS) {
      if (motionValue > 0) calibrationSamples.push(motionValue);
      return { ok: true, message: null, motionValue };
    }

    // Finalize calibration
    if (calibrationSamples.length > 0) {
      const mean = calibrationSamples.reduce((a, b) => a + b, 0) / calibrationSamples.length;
      if (mean > 0) {
        stillThreshold = mean * 0.5;
        activeThreshold = mean * 4;
      }
    }
    calibrated = true;
  }

  // Wait for the window to fill before making a judgement
  if (motionWindow.length < GESTURE_WINDOW_FRAMES) {
    return { ok: true, message: null, motionValue };
  }

  const rollingMean = motionWindow.reduce((a, b) => a + b, 0) / motionWindow.length;

  if (rollingMean < stillThreshold) {
    return { ok: false, message: 'Use more gestures', motionValue };
  }

  if (rollingMean > activeThreshold) {
    return { ok: false, message: 'Relax movement', motionValue };
  }

  return { ok: true, message: null, motionValue };
}

export function resetGestureState() {
  prevLandmarks = null;
  motionWindow = [];
  calibrationSamples = [];
  calibrated = false;
  calibrationStartTime = null;
  stillThreshold = GESTURE_TOO_STILL_THRESHOLD;
  activeThreshold = GESTURE_TOO_ACTIVE_THRESHOLD;
}
