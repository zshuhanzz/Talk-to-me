// Loads all three MediaPipe landmarkers and runs per-frame body analysis during a session.

import { useState, useEffect, useRef } from 'react';
import { analyzePosture } from '../engines/postureAnalyzer.js';
import { analyzeAttention } from '../engines/attentionAnalyzer.js';
import { analyzeGesture, resetGestureState } from '../engines/gestureAnalyzer.js';

// CDN paths for MediaPipe WASM and model files
const WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

// How often to push React state updates (ms) — keeps re-renders manageable
const STATE_UPDATE_INTERVAL = 200;

export function useMediaPipe(videoRef, active, onFrame) {
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [analyzerOutputs, setAnalyzerOutputs] = useState({
    postureResult: { ok: true, message: null },
    attentionResult: { ok: true, message: null },
    gestureResult: { ok: true, message: null, motionValue: 0 },
  });

  const poseLandmarkerRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const handLandmarkerRef = useRef(null);
  const rafIdRef = useRef(null);
  const lastFaceSeenTimeRef = useRef(performance.now());
  const lastPoseResultRef = useRef(null);
  const lastFaceResultRef = useRef(null);
  const frameCountRef = useRef(0);
  const lastStateUpdateRef = useRef(0);

  // Keep onFrame stable without making it a dep of the detection loop
  const onFrameRef = useRef(onFrame);
  useEffect(() => { onFrameRef.current = onFrame; }, [onFrame]);

  // Load all three landmarkers once on mount
  useEffect(() => {
    let cancelled = false;

    async function loadModels() {
      try {
        const { PoseLandmarker, FaceLandmarker, HandLandmarker, FilesetResolver } =
          await import('@mediapipe/tasks-vision');

        const vision = await FilesetResolver.forVisionTasks(WASM_PATH);

        const [pose, face, hand] = await Promise.all([
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numPoses: 1,
          }),
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numFaces: 1,
            outputFaceBlendshapes: false,
            outputFacialTransformationMatrixes: false,
          }),
          HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: HAND_MODEL, delegate: 'GPU' },
            runningMode: 'VIDEO',
            numHands: 2,
          }),
        ]);

        if (cancelled) {
          pose.close();
          face.close();
          hand.close();
          return;
        }

        poseLandmarkerRef.current = pose;
        faceLandmarkerRef.current = face;
        handLandmarkerRef.current = hand;
        setReady(true);
      } catch (err) {
        if (!cancelled) {
          console.error('[useMediaPipe] Failed to load models:', err);
          setLoadError(err.message || 'Failed to load MediaPipe');
        }
      }
    }

    loadModels();

    return () => {
      cancelled = true;
      poseLandmarkerRef.current?.close();
      faceLandmarkerRef.current?.close();
      handLandmarkerRef.current?.close();
    };
  }, []);

  // Detection loop — starts when ready and active, stops on cleanup
  useEffect(() => {
    if (!ready || !active) return;

    resetGestureState();
    frameCountRef.current = 0;
    lastFaceSeenTimeRef.current = performance.now();

    function processFrame() {
      const video = videoRef.current;

      // Wait until the video element has data
      if (!video || video.readyState < 2) {
        rafIdRef.current = requestAnimationFrame(processFrame);
        return;
      }

      const timestamp = performance.now();
      frameCountRef.current += 1;

      // Run pose and face on every other frame to reduce CPU load.
      // Hand landmarker runs every frame for accurate motion delta.
      const runHeavy = frameCountRef.current % 2 === 0 || frameCountRef.current === 1;

      if (runHeavy) {
        lastPoseResultRef.current = poseLandmarkerRef.current.detectForVideo(video, timestamp);
        lastFaceResultRef.current = faceLandmarkerRef.current.detectForVideo(video, timestamp);

        // Track when a face was last seen (used for no-face timeout)
        if (lastFaceResultRef.current?.faceLandmarks?.length > 0) {
          lastFaceSeenTimeRef.current = timestamp;
        }
      }

      const handResult = handLandmarkerRef.current.detectForVideo(video, timestamp);

      const noFaceElapsedMs = timestamp - lastFaceSeenTimeRef.current;

      // Run analyzers against the latest available results
      const postureResult = analyzePosture(lastPoseResultRef.current);
      const attentionResult = analyzeAttention(lastFaceResultRef.current, noFaceElapsedMs);
      const gestureResult = analyzeGesture(handResult, timestamp);

      // Call the parent callback every frame (used for frame log + coaching engine)
      onFrameRef.current?.({ timestamp, postureResult, attentionResult, gestureResult });

      // Throttle React state updates so we don't re-render at 30fps
      if (timestamp - lastStateUpdateRef.current > STATE_UPDATE_INTERVAL) {
        lastStateUpdateRef.current = timestamp;
        setAnalyzerOutputs({ postureResult, attentionResult, gestureResult });
      }

      rafIdRef.current = requestAnimationFrame(processFrame);
    }

    rafIdRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, [ready, active, videoRef]);

  return { ready, loadError, analyzerOutputs };
}
