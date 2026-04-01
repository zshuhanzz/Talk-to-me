// Tracks the sustained "all good" streak and signals when to show the thumbs-up image.

import { useState, useEffect, useRef } from 'react';
import {
  THUMBS_UP_STREAK_SECONDS,
  THUMBS_UP_INTERVAL_SECONDS,
  THUMBS_UP_DISPLAY_MS,
} from '../config/thresholds.js';

export function useThumbsUp(allGood) {
  const [showThumbsUp, setShowThumbsUp] = useState(false);
  const streakRef = useRef(0);
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    // When allGood goes false, reset the streak immediately and stop the interval
    if (!allGood) {
      streakRef.current = 0;
      return;
    }

    // While allGood is true, tick the streak counter every second
    const interval = setInterval(() => {
      streakRef.current += 1;

      if (streakRef.current >= THUMBS_UP_STREAK_SECONDS) {
        const now = Date.now();
        const timeSinceLast = now - lastTriggerRef.current;

        // Show thumbs-up every THUMBS_UP_INTERVAL_SECONDS once the streak threshold is met
        if (timeSinceLast >= THUMBS_UP_INTERVAL_SECONDS * 1000) {
          lastTriggerRef.current = now;
          setShowThumbsUp(true);
          setTimeout(() => setShowThumbsUp(false), THUMBS_UP_DISPLAY_MS);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [allGood]);

  return { showThumbsUp };
}
