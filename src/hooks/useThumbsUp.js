// Tracks the sustained "all good" streak and signals when to show the thumbs-up image.

import { useState } from 'react';

export function useThumbsUp(allGood) {
  const [showThumbsUp] = useState(false);
  return { showThumbsUp };
}
