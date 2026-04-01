// Live camera feed with a canvas overlay used during an active session.

import { useEffect, forwardRef } from 'react';

// The parent passes a ref which gets attached to the <video> element.
// useMediaPipe reads frames directly from that video element.
const CameraFeed = forwardRef(function CameraFeed({ stream, mirrored = true }, videoRef) {
  useEffect(() => {
    const video = videoRef.current;
    if (video && stream) {
      video.srcObject = stream;
    }
  }, [stream, videoRef]);

  return (
    <div className="relative w-full h-full bg-black rounded-xl overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ transform: mirrored ? 'scaleX(-1)' : 'none' }}
        className="w-full h-full object-cover"
      />
      {/* Canvas sits on top of the video — reserved for optional debug overlays */}
      <canvas className="absolute inset-0 w-full h-full pointer-events-none" />
    </div>
  );
});

export default CameraFeed;
