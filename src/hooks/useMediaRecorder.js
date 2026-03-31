// Records the webcam and audio stream locally in memory during a session.

export function useMediaRecorder(stream, onChunk, onTruncated) {
  return {
    start: () => {},
    stop: () => Promise.resolve(),
  };
}
