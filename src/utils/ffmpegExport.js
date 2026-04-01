// Packages recorded session chunks and triggers a file download for the user.

// Single-threaded FFmpeg core — no SharedArrayBuffer or special headers required
const FFMPEG_CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Small delay before revoking so the browser has time to start the download
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function loadFFmpeg(onProgress) {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const { fetchFile, toBlobURL } = await import('@ffmpeg/util');

  const ffmpeg = new FFmpeg();

  ffmpeg.on('progress', ({ progress }) => {
    // FFmpeg reports 0–1, convert to 10–90 so UI can show loading bookends
    onProgress?.(10 + Math.round(progress * 80));
  });

  onProgress?.(5);
  await ffmpeg.load({
    coreURL: await toBlobURL(`${FFMPEG_CORE_BASE}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${FFMPEG_CORE_BASE}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  onProgress?.(10);

  return { ffmpeg, fetchFile };
}

// Quick export — stream copy into MP4, no re-encoding, nearly instant
async function exportFast(inputBlob, onProgress) {
  const { ffmpeg, fetchFile } = await loadFFmpeg(onProgress);

  await ffmpeg.writeFile('input.webm', await fetchFile(inputBlob));
  await ffmpeg.exec(['-i', 'input.webm', '-c', 'copy', 'output.mp4']);

  const data = await ffmpeg.readFile('output.mp4');
  const outputBlob = new Blob([data.buffer], { type: 'video/mp4' });

  await ffmpeg.deleteFile('input.webm');
  await ffmpeg.deleteFile('output.mp4');

  onProgress?.(100);
  downloadBlob(outputBlob, `talk-to-me-${Date.now()}.mp4`);
}

// Compressed export — re-encodes with H.264 + AAC, significantly smaller file.
// Takes longer (30–60s for a 5-min session in single-threaded WASM).
// CRF 26: good quality with ~50–70% size reduction vs the raw WebM.
async function exportCompressed(inputBlob, onProgress) {
  const { ffmpeg, fetchFile } = await loadFFmpeg(onProgress);

  await ffmpeg.writeFile('input.webm', await fetchFile(inputBlob));
  await ffmpeg.exec([
    '-i', 'input.webm',
    '-c:v', 'libx264',
    '-crf', '26',
    '-preset', 'fast',
    '-c:a', 'aac',
    '-b:a', '128k',
    'output.mp4',
  ]);

  const data = await ffmpeg.readFile('output.mp4');
  const outputBlob = new Blob([data.buffer], { type: 'video/mp4' });

  await ffmpeg.deleteFile('input.webm');
  await ffmpeg.deleteFile('output.mp4');

  onProgress?.(100);
  downloadBlob(outputBlob, `talk-to-me-${Date.now()}.mp4`);
}

// Quick export — repackages into MP4, instant, no quality loss
export async function exportRecording(chunks, onProgress) {
  if (!chunks || chunks.length === 0) return;

  const inputBlob = new Blob(chunks, { type: 'video/webm' });

  try {
    await exportFast(inputBlob, onProgress);
  } catch (err) {
    console.warn('[ffmpegExport] FFmpeg failed, falling back to raw WebM:', err);
    onProgress?.(100);
    downloadBlob(inputBlob, `talk-to-me-${Date.now()}.webm`);
  }
}

// Compressed export — re-encodes to H.264, smaller file, takes longer
export async function exportRecordingCompressed(chunks, onProgress) {
  if (!chunks || chunks.length === 0) return;

  const inputBlob = new Blob(chunks, { type: 'video/webm' });

  try {
    await exportCompressed(inputBlob, onProgress);
  } catch (err) {
    console.warn('[ffmpegExport] Compressed export failed, falling back to raw WebM:', err);
    onProgress?.(100);
    downloadBlob(inputBlob, `talk-to-me-${Date.now()}.webm`);
  }
}
