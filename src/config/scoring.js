// Mode-specific weights for the overall confidence score.
// Each weight is a decimal that sums to 1.0 per mode.
export const WEIGHTS = {
  presentation: {
    posture:   0.25,
    attention: 0.25,
    gesture:   0.25,
    pace:      0.15,
    filler:    0.10,
  },
  interview: {
    posture:   0.20,
    attention: 0.30,
    gesture:   0.10,
    pace:      0.25,
    filler:    0.15,
  },
};

// Human-readable labels for each category, used in the summary screen.
export const CATEGORY_LABELS = {
  posture:   'Posture',
  attention: 'Eye Contact',
  gesture:   'Gestures',
  pace:      'Speaking Pace',
  filler:    'Filler Words',
};

// Mode-specific label overrides for the summary screen.
export const MODE_LABELS = {
  presentation: {
    title: 'Presentation Mode',
    scoreTitle: 'Presenter Confidence Score',
    description: 'Practice your speech, pitch, or class presentation.',
  },
  interview: {
    title: 'Interview Mode',
    scoreTitle: 'Interview Confidence Score',
    description: 'Practice answering interview questions with confidence.',
  },
};

// Gesture balance target: midpoint of the too-still and too-active thresholds.
// Used in gestureScore formula: clamp(100 - |mean - target| / target * 100, 0, 100)
export const GESTURE_TARGET_MEAN = 0.0225;

// Filler score denominator: heavy threshold used to scale the score.
// fillerScore = clamp(100 - (ratio / FILLER_SCORE_DENOMINATOR) * 50, 0, 100)
export const FILLER_SCORE_DENOMINATOR = 0.08;
