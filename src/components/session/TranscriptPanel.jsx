// Scrolling live transcript that glows red for bad pace and yellow for filler words.

import { useEffect, useRef } from 'react';

// Red takes priority over yellow.
// wpmStatus: 'ok' | 'slow' | 'fast'
// fillerStatus: 'ok' | 'heavy'
function getGlowClass(wpmStatus, fillerStatus) {
  if (wpmStatus === 'slow' || wpmStatus === 'fast') {
    return 'shadow-[0_0_18px_4px_rgba(239,68,68,0.7)] border-red-500';
  }
  if (fillerStatus === 'heavy') {
    return 'shadow-[0_0_18px_4px_rgba(234,179,8,0.65)] border-yellow-400';
  }
  return 'border-white/10';
}

export default function TranscriptPanel({ transcript, interimTranscript, wpmStatus, fillerStatus }) {
  const bottomRef = useRef(null);

  // Auto-scroll to the latest text as it comes in
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, interimTranscript]);

  const glowClass = getGlowClass(wpmStatus, fillerStatus);

  return (
    <div
      className={`
        relative w-full max-h-36 overflow-y-auto rounded-xl border bg-black/60
        backdrop-blur-sm px-4 py-3 transition-all duration-300
        ${glowClass}
      `}
    >
      {/* Transcript text */}
      <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap break-words">
        {transcript || ''}
        {/* Interim text shown slightly dimmer so user knows it is not final */}
        {interimTranscript && (
          <span className="text-white/45 italic"> {interimTranscript}</span>
        )}
      </p>

      {/* Empty state */}
      {!transcript && !interimTranscript && (
        <p className="text-white/30 text-sm italic">Listening for speech…</p>
      )}

      {/* Invisible anchor for auto-scroll */}
      <div ref={bottomRef} />
    </div>
  );
}
