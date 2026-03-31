// ─── Posture ─────────────────────────────────────────────────────────────────
// MediaPipe landmark coordinates are normalized 0–1 relative to frame size.
// Left shoulder = 11, Right shoulder = 12, Nose = 0
export const SHOULDER_TILT_THRESHOLD = 0.05;    // max y-diff between shoulders before "uneven"
export const NOSE_ABOVE_SHOULDER_MARGIN = 0.05; // nose must be at least this far above shoulder midpoint
export const LANDMARK_VISIBILITY_MIN = 0.5;     // skip frame if landmark confidence is below this

// ─── Attention ────────────────────────────────────────────────────────────────
// Face orientation estimated by comparing nose tip x to eye midpoint x
export const FACE_TURN_THRESHOLD = 0.04;        // normalized offset; beyond this = not facing camera

// ─── Gesture ─────────────────────────────────────────────────────────────────
// Hand motion measured as average inter-frame landmark displacement (normalized)
export const GESTURE_WINDOW_FRAMES = 60;          // rolling window size (~2 seconds at 30fps)
export const GESTURE_TOO_STILL_THRESHOLD = 0.005; // below this = "use more gestures"
export const GESTURE_TOO_ACTIVE_THRESHOLD = 0.04; // above this = "relax movement"
export const GESTURE_CALIBRATION_SECONDS = 3;     // first N seconds used to auto-calibrate thresholds

// ─── Speaking Pace ───────────────────────────────────────────────────────────
export const WPM_SLOW_THRESHOLD = 80;           // below this WPM = too slow
export const WPM_FAST_THRESHOLD = 200;          // above this WPM = too fast
export const WPM_ROLLING_WINDOW_SECONDS = 60;  // how far back to calculate WPM
export const WPM_MIN_SPEAKING_SECONDS = 10;    // ignore WPM before this much speech (avoid noisy early readings)

// ─── Filler Words ─────────────────────────────────────────────────────────────
export const FILLER_RATIO_THRESHOLD = 0.08;   // 8% of words = "heavy" filler usage
export const FILLER_MIN_WORDS = 20;           // don't penalize until at least 20 words spoken

// ─── Thumbs-up Reinforcement ─────────────────────────────────────────────────
export const THUMBS_UP_STREAK_SECONDS = 15;   // must sustain "all good" for 15s before first thumbs-up
export const THUMBS_UP_INTERVAL_SECONDS = 3;  // then appears every 3s while still good
export const THUMBS_UP_DISPLAY_MS = 1300;     // animation duration in ms

// ─── No-face Timeout ─────────────────────────────────────────────────────────
export const NO_FACE_TIMEOUT_MS = 2000;       // if no face detected for 2s, trigger attention warning

// ─── Recording Guard ─────────────────────────────────────────────────────────
export const MAX_RECORDING_BYTES = 200 * 1024 * 1024; // 200MB soft limit on chunk accumulation
