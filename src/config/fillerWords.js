// Single-word fillers — checked against individual tokens
export const SINGLE_FILLERS = [
  'um',
  'uh',
  'like',
  'basically',
  'literally',
  'actually',
  'right',
  'anyway',
  'honestly',
  'clearly',
  'obviously',
  'so',
  'well',
];

// Two-word filler phrases — checked against adjacent token pairs
export const PHRASE_FILLERS = [
  'you know',
  'kind of',
  'sort of',
  'i mean',
  'you see',
];

// All fillers combined as a flat array of strings for quick iteration
export const ALL_FILLERS = [...SINGLE_FILLERS, ...PHRASE_FILLERS];
