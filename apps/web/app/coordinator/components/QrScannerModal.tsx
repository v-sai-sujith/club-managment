'use client';

import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, Loader2, QrCode, Search, X, AlertCircle } from 'lucide-react';
import { checkInByTicketCodeAction } from '../../actions/coordinator';
import { useToast } from '@repo/ui/toast';
import { useRouter } from 'next/navigation';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
}

interface ScanOutcome {
  ok: boolean;
  message: string;
  studentName?: string;
  usn?: string | null;
  eventTitle?: string;
  ticketCode?: string;
  alreadyCheckedIn?: boolean;
}

export function QrScannerModal({ open, onClose }: QrScannerModalProps) {
  const router = useRouter();
  const { success: showSuccess, error: showError } = useToast();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const busyRef = useRef<boolean>(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [processing, setProcessing] = useState(false);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setOutcome(null);
      setCameraError(null);
    }
    return () => {
      stopCamera();
    };
  }, [open]);

  const submitTicketCode = async (rawCode: string) => {
    if (!rawCode.trim() || busyRef.current) return;
    busyRef.current = true;
    setProcessing(true);
    setOutcome(null);

    const res = await checkInByTicketCodeAction(rawCode);
    setProcessing(false);

    if (res?.error) {
      setOutcome({ ok: false, message: res.error });
      showError(res.error);
    } else if (res?.success) {
      const msg = res.alreadyCheckedIn
        ? `${res.studentName} is already checked in for ${res.eventTitle}.`
        : `Checked in ${res.studentName} for ${res.eventTitle}!`;
      setOutcome({
        ok: true,
        message: msg,
        studentName: res.studentName,
        usn: res.usn,
        eventTitle: res.eventTitle,
        ticketCode: res.ticketCode,
        alreadyCheckedIn: res.alreadyCheckedIn,
      });
      showSuccess(msg);
      setManualCode('');
      router.refresh();
    }

    // Cooldown before next auto-scan
    setTimeout(() => {
      busyRef.current = false;
    }, 1500);
  };

  const scanFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && !busyRef.current) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (code && code.data) {
          void submitTicketCode(code.data);
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanFrame);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser context. Use manual ticket lookup below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError('Camera permission was denied or no camera device was found. Use manual check-in below.');
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden my-6">
        <div className="bg-sky-700 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5" />
            <div>
              <h3 className="text-base font-extrabold">QR Ticket Scanner &amp; Check-In</h3>
              <p className="text-xs text-sky-100">Scan student Digital Entry Pass or enter ticket code</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Camera Preview Area */}
          <div className="rounded-2xl border border-slate-200 bg-slate-950 overflow-hidden relative aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              muted
              playsInline
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {!cameraActive && (
              <div className="text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-800 text-sky-400 flex items-center justify-center mx-auto">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-xs text-slate-300 max-w-xs mx-auto">
                  Use your device camera to scan attendee QR passes automatically at the door.
                </p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Start Camera Scanner
                </button>
              </div>
            )}

            {cameraActive && (
              <>
                <div className="absolute inset-6 border-2 border-sky-400/70 rounded-2xl pointer-events-none" />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-semibold hover:bg-slate-900 transition"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  Stop Camera
                </button>
              </>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Manual Entry Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitTicketCode(manualCode);
            }}
            className="space-y-2"
          >
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Manual Ticket Code Check-In
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Enter pass ID e.g. CP-A1B2C3D4"
                  className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-600 text-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={processing || !manualCode.trim()}
                className="px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0"
              >
                {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify & Check In'}
              </button>
            </div>
          </form>

          {/* Last Scan Outcome */}
          {outcome && (
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 text-sm ${
                outcome.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {outcome.ok ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
              )}
              <div>
                <p className="font-bold">{outcome.ok ? 'Check-In Confirmed' : 'Check-In Failed'}</p>
                <p className="text-xs mt-0.5">{outcome.message}</p>
                {outcome.usn && (
                  <p className="text-xs font-mono mt-1 opacity-80">USN: {outcome.usn}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
