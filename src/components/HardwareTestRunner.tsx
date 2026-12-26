import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Flashlight,
  Fingerprint,
  Mic,
  Play,
  RotateCcw,
  Square,
  Smartphone,
  Volume2,
  X,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { HardwareTestDefinition, TestStatus } from '../types/inspection';

interface HardwareTestRunnerProps {
  test: HardwareTestDefinition;
  currentStatus?: TestStatus;
  onComplete: (status: TestStatus, detail: string) => void;
  onClose: () => void;
}

const GRID_COLS = 5;
const GRID_ROWS = 8;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;

const SCREEN_COLORS = [
  { name: 'Red', hex: '#ef4444' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Black', hex: '#09090b' },
  { name: 'Neutral Grey', hex: '#808080' },
];

export function HardwareTestRunner({
  test,
  currentStatus,
  onComplete,
  onClose,
}: HardwareTestRunnerProps) {
  // Touch grid state
  const [touchedCells, setTouchedCells] = useState<Set<number>>(new Set());
  const isPointerDownRef = useRef(false);

  // Multi-touch state
  const [activeTouches, setActiveTouches] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [maxTouches, setMaxTouches] = useState(0);

  // Screen colour / dead pixel state
  const [colorIdx, setColorIdx] = useState(0);
  const [fullscreenColor, setFullscreenColor] = useState(false);

  // Brightness preview state
  const [brightnessPct, setBrightnessPct] = useState(80);

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedUrl, setCapturedUrl] = useState('');

  // Audio / Mic state
  const [isPlayingTone, setIsPlayingTone] = useState(false);
  const [micState, setMicState] = useState<'idle' | 'recording' | 'ready' | 'error'>('idle');
  const [micError, setMicError] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [recordSecs, setRecordSecs] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  // Other hardware state
  const [vibrateMsg, setVibrateMsg] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [torchMsg, setTorchMsg] = useState('');
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorError, setSensorError] = useState('');
  const [accel, setAccel] = useState<{ x: number; y: number; z: number } | null>(null);
  const [gyro, setGyro] = useState<{ alpha: number; beta: number; gamma: number } | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [bioResult, setBioResult] = useState<string>('');
  const [note, setNote] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
    setTorchOn(false);
  }, []);

  const stopMic = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      stopMic();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [stopCamera, stopMic, audioUrl]);

  // Sensor listeners
  useEffect(() => {
    if (!sensorActive) return;

    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (a && (a.x !== null || a.y !== null || a.z !== null)) {
        setAccel({ x: a.x ?? 0, y: a.y ?? 0, z: a.z ?? 0 });
      }
      const r = e.rotationRate;
      if (r && (r.alpha !== null || r.beta !== null || r.gamma !== null)) {
        setGyro({ alpha: r.alpha ?? 0, beta: r.beta ?? 0, gamma: r.gamma ?? 0 });
      }
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.alpha === 'number') {
        setHeading(Math.round(e.alpha));
      }
    };

    window.addEventListener('devicemotion', onMotion);
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('devicemotion', onMotion);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [sensorActive]);

  const startCamera = async (facing: 'environment' | 'user') => {
    setCameraError('');
    stopCamera();
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is not supported in this browser environment.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Could not access the camera. Allow camera permission in your browser, or test on the native Android app.'
      );
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setCapturedUrl(canvas.toDataURL('image/jpeg', 0.85));
  };

  const playTestTone = (mode: 'speaker' | 'earpiece') => {
    setIsPlayingTone(true);
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = mode === 'speaker' ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 440];
      const gainLevel = mode === 'speaker' ? 0.25 : 0.06;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = mode === 'speaker' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.28);
        gain.gain.setValueAtTime(0.001, now + i * 0.28);
        gain.gain.exponentialRampToValueAtTime(gainLevel, now + i * 0.28 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.28 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.28);
        osc.stop(now + i * 0.28 + 0.26);
      });

      window.setTimeout(() => {
        ctx.close().catch(() => {});
        setIsPlayingTone(false);
      }, notes.length * 290 + 150);
    } catch {
      setIsPlayingTone(false);
    }
  };

  const startMicRecording = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicState('error');
      setMicError('Audio recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
        setMicState('ready');
        stream.getTracks().forEach((t) => t.stop());
      };

      rec.start();
      setMicState('recording');
      setRecordSecs(3);

      let left = 3;
      const timer = window.setInterval(() => {
        left -= 1;
        setRecordSecs(Math.max(0, left));
        if (left <= 0) {
          window.clearInterval(timer);
          if (rec.state !== 'inactive') rec.stop();
        }
      }, 1000);
    } catch {
      setMicState('error');
      setMicError('Microphone permission was denied or unavailable on this device.');
    }
  };

  const triggerVibration = () => {
    if (typeof navigator.vibrate === 'function') {
      const ok = navigator.vibrate([120, 70, 180]);
      setVibrateMsg(
        ok
          ? 'Vibration command sent to the device motor. Confirm if you felt the pulse.'
          : 'Vibration API exists, but this device or browser blocked vibration.'
      );
    } else {
      setVibrateMsg(
        'Vibration control is not supported by this browser (common on desktop or iOS Safari). Use the native Android app.'
      );
    }
  };

  const toggleTorch = async () => {
    setTorchMsg('');
    if (torchOn) {
      stopCamera();
      setTorchMsg('Flashlight test stopped.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: 'environment' } },
      });
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
      if (!capabilities?.torch) {
        stopCamera();
        setTorchMsg(
          'This camera/browser does not expose direct torch control. Test the flashlight from Android quick settings and confirm below.'
        );
        return;
      }
      await track.applyConstraints({
        advanced: [{ torch: true } as MediaTrackConstraintSet],
      });
      setTorchOn(true);
      setTorchMsg('Rear torch turned on. Check that the LED lights up brightly.');
    } catch {
      setTorchMsg(
        'Direct torch control requires a rear camera with flash permission (supported in native Android via CameraManager). Verify manually if needed.'
      );
    }
  };

  const startMotionSensors = async () => {
    setSensorError('');
    try {
      const DME = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DME.requestPermission === 'function') {
        const res = await DME.requestPermission();
        if (res !== 'granted') {
          setSensorError('Motion sensor permission was declined.');
          return;
        }
      }
      setSensorActive(true);
    } catch {
      setSensorError('Could not start device motion sensors in this browser.');
    }
  };

  const checkFingerprint = async () => {
    try {
      if (typeof PublicKeyCredential !== 'undefined' && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        setBioResult(
          available
            ? 'Platform biometric/lock authenticator reported as available by the browser. Native Android BiometricManager is required to verify the fingerprint sensor specifically.'
            : 'No platform biometric authenticator reported by this browser.'
        );
      } else {
        setBioResult('Biometric availability check is not exposed by this browser. Use native Android BiometricManager.');
      }
    } catch {
      setBioResult('Unable to query biometric hardware from this browser context.');
    }
  };

  const handleTouchCell = (idx: number) => {
    setTouchedCells((prev) => {
      if (prev.has(idx)) return prev;
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  };

  const handleTouchPad = (e: React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const list: Array<{ id: number; x: number; y: number }> = [];
    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      list.push({
        id: t.identifier,
        x: Math.round(t.clientX - rect.left),
        y: Math.round(t.clientY - rect.top),
      });
    }
    setActiveTouches(list);
    setMaxTouches((prev) => Math.max(prev, list.length));
  };

  const gridComplete = touchedCells.size === TOTAL_CELLS;

  if (fullscreenColor) {
    const current = SCREEN_COLORS[colorIdx];
    const isLight = current.name === 'White';
    return (
      <div
        role="dialog"
        aria-label="Full screen colour inspection"
        onClick={() => setColorIdx((i) => (i + 1) % SCREEN_COLORS.length)}
        style={{ backgroundColor: current.hex }}
        className="fixed inset-0 z-50 flex flex-col justify-between p-6 select-none cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-sm font-semibold ${
              isLight ? 'text-[#303b4b]' : 'text-white'
            }`}
          >
            {current.name} ({colorIdx + 1}/{SCREEN_COLORS.length}) · Tap anywhere to change colour
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenColor(false);
            }}
            className="min-h-[44px] rounded-xl bg-black/70 px-4 py-2 text-sm font-medium text-white"
          >
            Done Viewing
          </button>
        </div>
        <p className={`text-center text-sm ${isLight ? 'text-[#303b4b]/80' : 'text-white/80'}`}>
          Inspect carefully for dead pixels, bright spots, burn-in, or uneven tint.
        </p>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-runner-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full sm:max-w-xl flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#18202b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e6e8f0] dark:border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#5b6778] dark:text-slate-400">
              {test.category}
              {currentStatus ? ` · Current: ${currentStatus}` : ''}
            </p>
            <h3
              id="test-runner-title"
              className="mt-0.5 text-lg font-bold text-[#303b4b] dark:text-white"
            >
              {test.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close test"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5b6778] hover:bg-[#f7f7fa] dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <p className="text-sm leading-relaxed text-[#5b6778] dark:text-slate-300">
            {test.instruction}
          </p>

          {/* Interactive areas */}
          {test.interactiveType === 'touch-grid' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-[#5b6778] dark:text-slate-400">
                <span className="tabular-nums">
                  Touched squares: {touchedCells.size} / {TOTAL_CELLS}
                </span>
                <button
                  type="button"
                  onClick={() => setTouchedCells(new Set())}
                  className="inline-flex items-center gap-1 text-[#ec4385] hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset grid
                </button>
              </div>
              <div
                onPointerDown={() => {
                  isPointerDownRef.current = true;
                }}
                onPointerUp={() => {
                  isPointerDownRef.current = false;
                }}
                onPointerLeave={() => {
                  isPointerDownRef.current = false;
                }}
                onTouchMove={(e) => {
                  const touch = e.touches[0];
                  const el = document.elementFromPoint(touch.clientX, touch.clientY);
                  const idxAttr = el?.getAttribute('data-cell');
                  if (idxAttr !== null && idxAttr !== undefined) handleTouchCell(Number(idxAttr));
                }}
                className="grid grid-cols-5 gap-1.5 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-2 touch-none select-none"
              >
                {Array.from({ length: TOTAL_CELLS }).map((_, idx) => {
                  const hit = touchedCells.has(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      data-cell={idx}
                      onPointerDown={() => handleTouchCell(idx)}
                      onPointerEnter={() => {
                        if (isPointerDownRef.current) handleTouchCell(idx);
                      }}
                      aria-label={`Grid square ${idx + 1} ${hit ? 'tested' : 'untested'}`}
                      className={`h-11 rounded-lg transition-colors duration-100 ${
                        hit
                          ? 'bg-[#ec4385] text-white'
                          : 'bg-white dark:bg-[#1f2937] border border-[#e6e8f0] dark:border-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
              {gridComplete && (
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  Every grid square responded. You can mark this test as Passed.
                </p>
              )}
            </div>
          )}

          {test.interactiveType === 'multi-touch' && (
            <div className="space-y-3">
              <div
                onTouchStart={handleTouchPad}
                onTouchMove={handleTouchPad}
                onTouchEnd={handleTouchPad}
                className="relative h-56 w-full rounded-2xl border border-dashed border-[#ec4385]/50 bg-[#fdf1f6] dark:bg-[#ec4385]/10 flex flex-col items-center justify-center touch-none select-none overflow-hidden"
              >
                <Smartphone className="h-8 w-8 text-[#ec4385]/70 mb-2" />
                <p className="text-sm font-semibold text-[#303b4b] dark:text-white">
                  Touch here with 2 or more fingers
                </p>
                <p className="mt-1 text-xs text-[#5b6778] dark:text-slate-300 tabular-nums">
                  Active fingers: {activeTouches.length} · Highest detected: {maxTouches}
                </p>
                {activeTouches.map((pt) => (
                  <div
                    key={pt.id}
                    style={{ left: pt.x - 22, top: pt.y - 22 }}
                    className="pointer-events-none absolute h-11 w-11 rounded-full bg-[#ec4385]/70 border-2 border-white"
                  />
                ))}
              </div>
              <p className="text-xs text-[#5b6778] dark:text-slate-400">
                Note: Mouse clicks on desktop only register 1 pointer. Multi-touch requires a touchscreen device.
              </p>
            </div>
          )}

          {(test.interactiveType === 'screen-color' || test.interactiveType === 'dead-pixel') && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {SCREEN_COLORS.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColorIdx(idx)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium flex items-center gap-2 transition-colors ${
                      idx === colorIdx
                        ? 'border-[#ec4385] bg-[#fdf1f6] dark:bg-[#ec4385]/15 text-[#303b4b] dark:text-white'
                        : 'border-[#e6e8f0] dark:border-slate-700 text-[#5b6778] dark:text-slate-300'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: c.hex }}
                      className="h-4 w-4 rounded-sm border border-black/15 shrink-0"
                    />
                    {c.name}
                  </button>
                ))}
              </div>
              <div
                style={{ backgroundColor: SCREEN_COLORS[colorIdx].hex }}
                className="h-36 w-full rounded-2xl border border-[#e6e8f0] dark:border-slate-700"
              />
              <button
                type="button"
                onClick={() => setFullscreenColor(true)}
                className="w-full min-h-[46px] rounded-xl bg-[#303b4b] dark:bg-white text-white dark:text-[#303b4b] text-sm font-semibold hover:opacity-95 transition-opacity"
              >
                Open Full-Screen Colour Check
              </button>
            </div>
          )}

          {test.interactiveType === 'brightness' && (
            <div className="space-y-4">
              <div
                style={{ opacity: Math.max(0.15, brightnessPct / 100) }}
                className="rounded-2xl border border-[#e6e8f0] bg-white p-6 text-center text-[#303b4b]"
              >
                <p className="text-lg font-bold">Brightness Legibility Sample</p>
                <p className="mt-1 text-sm">Check text contrast and screen uniformity across levels.</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#5b6778] dark:text-slate-400">
                  <span>Preview level</span>
                  <span className="tabular-nums font-medium">{brightnessPct}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={brightnessPct}
                  onChange={(e) => setBrightnessPct(Number(e.target.value))}
                  aria-label="Brightness preview level"
                  className="w-full accent-[#ec4385]"
                />
              </div>
              <p className="text-xs text-[#5b6778] dark:text-slate-400">
                Web browsers cannot change your phone&apos;s hardware backlight. Slide the real Android brightness bar down and up, then confirm below.
              </p>
            </div>
          )}

          {(test.interactiveType === 'camera-rear' ||
            test.interactiveType === 'camera-front' ||
            test.interactiveType === 'camera-capture') && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    startCamera(test.interactiveType === 'camera-front' ? 'user' : 'environment')
                  }
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#ec4385] px-4 py-2 text-sm font-semibold text-white hover:bg-[#d13071] transition-colors"
                >
                  <Camera className="h-4 w-4" />
                  {cameraActive ? 'Restart Preview' : 'Start Camera Preview'}
                </button>
                {cameraActive && test.interactiveType === 'camera-capture' && (
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="min-h-[44px] rounded-xl bg-[#303b4b] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Capture Test Photo
                  </button>
                )}
                {cameraActive && (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 px-4 py-2 text-sm font-medium text-[#303b4b] dark:text-slate-200"
                  >
                    Stop
                  </button>
                )}
              </div>

              {cameraError && (
                <p className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
                  {cameraError}
                </p>
              )}

              <div className="overflow-hidden rounded-2xl bg-[#10161e] aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && (
                  <p className="px-6 text-center text-xs text-slate-400">
                    Camera preview is inactive. Tap Start Camera Preview to request access.
                  </p>
                )}
              </div>
              <canvas ref={canvasRef} className="hidden" />
              {capturedUrl && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#5b6778] dark:text-slate-400">
                    Captured sample photo
                  </p>
                  <img
                    src={capturedUrl}
                    alt="Captured test frame"
                    className="w-full rounded-2xl border border-[#e6e8f0] dark:border-slate-700"
                  />
                </div>
              )}
            </div>
          )}

          {(test.interactiveType === 'speaker' || test.interactiveType === 'earpiece') && (
            <div className="space-y-3 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-5 text-center">
              <Volume2 className="mx-auto h-8 w-8 text-[#ec4385]" />
              <p className="text-sm font-medium text-[#303b4b] dark:text-white">
                {test.interactiveType === 'speaker'
                  ? 'Plays a 4-note test chime through your main speaker.'
                  : 'Plays a soft voice-frequency tone to check low-volume clarity.'}
              </p>
              <button
                type="button"
                disabled={isPlayingTone}
                onClick={() => playTestTone(test.interactiveType === 'speaker' ? 'speaker' : 'earpiece')}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-[#ec4385] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d13071] disabled:opacity-60 transition-colors"
              >
                <Play className="h-4 w-4" />
                {isPlayingTone ? 'Playing Test Tone…' : 'Play Test Sound'}
              </button>
              {test.interactiveType === 'earpiece' && (
                <p className="text-xs text-[#5b6778] dark:text-slate-400">
                  Browser audio cannot force Android&apos;s top earpiece route. Use the native Kotlin build or place a test call to confirm the earpiece.
                </p>
              )}
            </div>
          )}

          {test.interactiveType === 'microphone' && (
            <div className="space-y-3 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={micState === 'recording'}
                  onClick={startMicRecording}
                  className="min-h-[46px] inline-flex items-center gap-2 rounded-xl bg-[#ec4385] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d13071] disabled:opacity-60"
                >
                  {micState === 'recording' ? (
                    <>
                      <Square className="h-4 w-4" />
                      Recording ({recordSecs}s)…
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      Record 3-Second Sample
                    </>
                  )}
                </button>
              </div>
              {micError && (
                <p className="text-xs text-amber-700 dark:text-amber-300">{micError}</p>
              )}
              {micState === 'ready' && audioUrl && (
                <div className="space-y-1.5 pt-2">
                  <p className="text-xs font-medium text-[#5b6778] dark:text-slate-400">
                    Playback your recorded voice sample:
                  </p>
                  <audio controls src={audioUrl} className="w-full" />
                </div>
              )}
            </div>
          )}

          {test.interactiveType === 'vibration' && (
            <div className="space-y-3 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-5 text-center">
              <button
                type="button"
                onClick={triggerVibration}
                className="min-h-[46px] rounded-xl bg-[#ec4385] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d13071]"
              >
                Trigger Vibration Pulse
              </button>
              {vibrateMsg && (
                <p className="text-xs text-[#5b6778] dark:text-slate-300">{vibrateMsg}</p>
              )}
            </div>
          )}

          {test.interactiveType === 'flashlight' && (
            <div className="space-y-3 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-5 text-center">
              <Flashlight className="mx-auto h-7 w-7 text-[#ec4385]" />
              <button
                type="button"
                onClick={toggleTorch}
                className="min-h-[46px] rounded-xl bg-[#ec4385] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d13071]"
              >
                {torchOn ? 'Turn Off Flashlight' : 'Test Rear Flashlight'}
              </button>
              {torchMsg && (
                <p className="text-xs text-[#5b6778] dark:text-slate-300">{torchMsg}</p>
              )}
            </div>
          )}

          {test.interactiveType === 'proximity' && (
            <div className="rounded-2xl bg-[#f4f1fa] dark:bg-slate-900 p-4 text-sm text-[#303b4b] dark:text-slate-200 leading-relaxed">
              Web browsers do not expose Android&apos;s hardware proximity sensor for privacy reasons. On the native Android app, SensorManager reads the proximity sensor directly. You can also test it quickly by placing a normal call and covering the top edge near the earpiece.
            </div>
          )}

          {(test.interactiveType === 'accelerometer' ||
            test.interactiveType === 'gyroscope' ||
            test.interactiveType === 'compass') && (
            <div className="space-y-3 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-5">
              {test.interactiveType === 'compass' && (
                <div className="flex items-center justify-center py-2">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b]">
                    <Compass
                      className="h-9 w-9 text-[#ec4385] transition-transform duration-150"
                      style={{ transform: `rotate(${heading ?? 0}deg)` }}
                    />
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={startMotionSensors}
                className="min-h-[44px] rounded-xl bg-[#ec4385] px-4 py-2 text-sm font-semibold text-white hover:bg-[#d13071]"
              >
                {sensorActive ? 'Listening for Sensor Data…' : 'Start Sensor Reading'}
              </button>
              {sensorError && (
                <p className="text-xs text-amber-700 dark:text-amber-300">{sensorError}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums text-[#303b4b] dark:text-slate-200">
                {test.interactiveType === 'accelerometer' && (
                  <div className="rounded-xl bg-white dark:bg-[#18202b] p-3 border border-[#e6e8f0] dark:border-slate-800">
                    {accel
                      ? `X: ${accel.x.toFixed(2)}  Y: ${accel.y.toFixed(2)}  Z: ${accel.z.toFixed(2)}`
                      : sensorActive
                      ? 'Waiting for device movement (not exposed on desktop).'
                      : 'Not started'}
                  </div>
                )}
                {test.interactiveType === 'gyroscope' && (
                  <div className="rounded-xl bg-white dark:bg-[#18202b] p-3 border border-[#e6e8f0] dark:border-slate-800">
                    {gyro
                      ? `α: ${gyro.alpha.toFixed(1)}  β: ${gyro.beta.toFixed(1)}  γ: ${gyro.gamma.toFixed(1)}`
                      : sensorActive
                      ? 'Waiting for rotation data (not exposed on desktop).'
                      : 'Not started'}
                  </div>
                )}
                {test.interactiveType === 'compass' && (
                  <div className="rounded-xl bg-white dark:bg-[#18202b] p-3 border border-[#e6e8f0] dark:border-slate-800">
                    {heading !== null
                      ? `Heading: ${heading}°`
                      : sensorActive
                      ? 'Waiting for compass orientation.'
                      : 'Not started'}
                  </div>
                )}
              </div>
            </div>
          )}

          {test.interactiveType === 'fingerprint' && (
            <div className="space-y-3 rounded-2xl bg-[#f7f7fa] dark:bg-slate-900 p-5 text-center">
              <Fingerprint className="mx-auto h-8 w-8 text-[#ec4385]" />
              <button
                type="button"
                onClick={checkFingerprint}
                className="min-h-[44px] rounded-xl bg-[#ec4385] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d13071]"
              >
                Check Biometric Hardware Support
              </button>
              {bioResult && (
                <p className="text-xs leading-relaxed text-[#5b6778] dark:text-slate-300">{bioResult}</p>
              )}
            </div>
          )}

          {/* Optional inspector note */}
          <div>
            <label
              htmlFor="test-note"
              className="block text-xs font-medium text-[#5b6778] dark:text-slate-400 mb-1.5"
            >
              Optional note
            </label>
            <input
              id="test-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Slight dust under glass, quiet speaker, works smoothly…"
              className="w-full min-h-[44px] rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#111822] px-3.5 text-sm text-[#303b4b] dark:text-white placeholder:text-slate-400 focus:border-[#ec4385] focus:outline-none"
            />
          </div>
        </div>

        {/* Manual result recording footer — never auto-passes unverified hardware */}
        <div className="border-t border-[#e6e8f0] dark:border-slate-800 bg-[#f7f7fa] dark:bg-[#131a24] px-5 py-4">
          <p className="text-xs font-medium text-[#5b6778] dark:text-slate-400 mb-2.5">
            Record what you actually observed:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              disabled={test.interactiveType === 'touch-grid' && !gridComplete}
              onClick={() =>
                onComplete(
                  'Passed',
                  note.trim() ||
                    (test.interactiveType === 'touch-grid'
                      ? `All ${TOTAL_CELLS} grid squares responded.`
                      : 'Confirmed working by user during inspection.')
                )
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Passed
            </button>
            <button
              type="button"
              onClick={() =>
                onComplete('Warning', note.trim() || 'Partial issue or minor concern noted by user.')
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition-colors"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Warning
            </button>
            <button
              type="button"
              onClick={() =>
                onComplete('Failed', note.trim() || 'Component did not work properly during test.')
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
            >
              <XCircle className="h-4 w-4 shrink-0" />
              Failed
            </button>
            <button
              type="button"
              onClick={() =>
                onComplete('Not Tested', note.trim() || 'Skipped or unavailable on this device.')
              }
              className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#e6e8f0] dark:border-slate-700 bg-white dark:bg-[#18202b] px-3 py-2 text-xs font-semibold text-[#303b4b] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
