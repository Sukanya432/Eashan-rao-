import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, SwitchCamera, Upload } from "lucide-react";

interface CameraCaptureProps {
  onCapture: (dataUrl: string, base64Data: string, mimeType: string) => void;
  captureButtonLabel?: string;
}

export function CameraCapture({
  onCapture,
  captureButtonLabel = "Capture Photo",
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopCamera();
      setErrorMsg(null);
      setPreviewDataUrl(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg(
          "Live camera access is unavailable in this browser. Use the photo picker below to take or choose a picture."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
      } catch {
        setErrorMsg(
          "Camera permission was declined or no camera was detected. You can still take or choose a photo using your device picker."
        );
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleSnap = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 960;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const base64Data = dataUrl.split(",")[1] || "";
    setPreviewDataUrl(dataUrl);
    stopCamera();
    onCapture(dataUrl, base64Data, "image/jpeg");
  };

  const handleDevicePicker = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64Data = dataUrl.split(",")[1] || "";
      setPreviewDataUrl(dataUrl);
      stopCamera();
      onCapture(dataUrl, base64Data, file.type || "image/jpeg");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const toggleFacing = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    if (cameraActive) {
      void startCamera(next);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 aspect-[4/3] flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {!cameraActive && previewDataUrl && (
          <img
            src={previewDataUrl}
            alt="Captured textbook or worksheet snapshot"
            className="w-full h-full object-contain bg-slate-950"
          />
        )}

        {!cameraActive && !previewDataUrl && (
          <div className="p-6 text-center max-w-sm space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-sky-400">
              <Camera className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-white">
                Point your camera at a textbook or worksheet
              </p>
              <p className="text-xs text-slate-400">
                Keep the question centered and well lit for the clearest reading.
              </p>
            </div>
            {errorMsg && (
              <p className="text-xs text-amber-300 bg-amber-950/60 border border-amber-800/70 rounded-lg px-3 py-2">
                {errorMsg}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {!cameraActive ? (
          <button
            type="button"
            onClick={() => void startCamera(facingMode)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            {previewDataUrl ? "Retake with Camera" : "Open Live Camera"}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleSnap}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              {captureButtonLabel}
            </button>
            <button
              type="button"
              onClick={toggleFacing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-700 bg-slate-800 text-slate-100 text-sm font-medium hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SwitchCamera className="w-4 h-4" />
              Flip Camera
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-700 bg-slate-800 text-slate-100 text-sm font-medium hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          </>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleDevicePicker}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg border border-slate-700 bg-slate-800 text-slate-100 text-sm font-medium hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {previewDataUrl ? (
            <>
              <RefreshCw className="w-4 h-4" />
              Choose Different Photo
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              Use Device Camera / Photo Picker
            </>
          )}
        </button>
      </div>
    </div>
  );
}
