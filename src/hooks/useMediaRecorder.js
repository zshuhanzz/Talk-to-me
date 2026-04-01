// Records the webcam and audio stream locally in memory during a session.

import { useRef, useCallback } from 'react';
import { MAX_RECORDING_BYTES } from '../config/thresholds.js';

// Try MIME types from most to least preferred
const MIME_TYPES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
];

function getSupportedMimeType() {
  for (const type of MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export function useMediaRecorder(stream, onChunk, onTruncated) {
  const recorderRef = useRef(null);
  const totalBytesRef = useRef(0);
  const truncatedRef = useRef(false);

  const start = useCallback(() => {
    if (!stream || stream.getTracks().length === 0) return;

    totalBytesRef.current = 0;
    truncatedRef.current = false;

    const mimeType = getSupportedMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});

    recorder.ondataavailable = (event) => {
      if (!event.data || event.data.size === 0) return;
      if (truncatedRef.current) return;

      totalBytesRef.current += event.data.size;

      // Soft memory limit — stop accumulating but let the session keep running
      if (totalBytesRef.current > MAX_RECORDING_BYTES) {
        truncatedRef.current = true;
        onTruncated?.();
        return;
      }

      onChunk?.(event.data);
    };

    // Collect a chunk every second so memory usage stays incremental
    recorder.start(1000);
    recorderRef.current = recorder;
  }, [stream, onChunk, onTruncated]);

  const stop = useCallback(() => {
    return new Promise((resolve) => {
      const recorder = recorderRef.current;

      if (!recorder || recorder.state === 'inactive') {
        resolve();
        return;
      }

      // onstop fires after the final ondataavailable, so the last chunk
      // is guaranteed to be in onChunk before the promise resolves
      recorder.onstop = () => resolve();
      recorder.stop();
    });
  }, []);

  return { start, stop };
}
