// Packages recorded session chunks and triggers a file download for the user.

export async function exportRecording(chunks, onProgress) {
  // placeholder — will lazy-load @ffmpeg/ffmpeg and process chunks
  const blob = new Blob(chunks, { type: 'video/webm' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `talk-to-me-session-${Date.now()}.webm`;
  a.click();
  URL.revokeObjectURL(url);
}
