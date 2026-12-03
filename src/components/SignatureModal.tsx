import React, { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool, Sparkles, X } from 'lucide-react';

interface SignatureModalProps {
  isOpen: boolean;
  signerName: string;
  savedSignatureUrl?: string;
  targetCount: number;
  targetHoursSum: number;
  onClose: () => void;
  onConfirm: (signatureDataUrl: string, saveForReuse: boolean) => void;
}

export const SignatureModal: React.FC<SignatureModalProps> = ({
  isOpen,
  signerName,
  savedSignatureUrl,
  targetCount,
  targetHoursSum,
  onClose,
  onConfirm,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [useSaved, setUseSaved] = useState(Boolean(savedSignatureUrl));
  const [saveForReuse, setSaveForReuse] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setUseSaved(Boolean(savedSignatureUrl));
    setHasStroke(false);
  }, [isOpen, savedSignatureUrl]);

  useEffect(() => {
    if (!isOpen || useSaved) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const width = 460;
    const height = 170;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    setHasStroke(false);
  }, [isOpen, useSaved]);

  if (!isOpen) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 460 / rect.width;
    const scaleY = 170 / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    isDrawingRef.current = true;
    setHasStroke(true);
    setError('');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 460, 170);
    setHasStroke(false);
  };

  const handleConfirm = () => {
    if (useSaved && savedSignatureUrl) {
      onConfirm(savedSignatureUrl, false);
      return;
    }
    if (!hasStroke) {
      setError('กรุณาเซ็นชื่อในกรอบด้านล่างก่อนยืนยันการอนุมัติ');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onConfirm(dataUrl, saveForReuse);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <PenTool className="w-5 h-5 text-teal-600" />
            <h3 className="text-base font-bold text-slate-900">
              ลงลายมือชื่อผู้ควบคุมงาน (Signature Pad)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900">
            <div>
              ผู้ลงนาม: <strong>{signerName}</strong>
            </div>
            <div>
              อนุมัติ <strong>{targetCount}</strong> รายการ ({targetHoursSum.toFixed(2).replace(/\.?0+$/, '')} ชม.)
            </div>
          </div>

          {savedSignatureUrl && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setUseSaved(true)}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition cursor-pointer ${
                  useSaved
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 inline mr-1 text-teal-600" />
                ใช้ลายเซ็นที่บันทึกไว้
              </button>
              <button
                type="button"
                onClick={() => setUseSaved(false)}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition cursor-pointer ${
                  !useSaved
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenTool className="w-3.5 h-3.5 inline mr-1" />
                เซ็นชื่อใหม่
              </button>
            </div>
          )}

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {useSaved && savedSignatureUrl ? (
            <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 bg-slate-50 flex flex-col items-center justify-center">
              <img
                src={savedSignatureUrl}
                alt="ลายเซ็นที่บันทึกไว้"
                className="h-24 object-contain"
              />
              <span className="text-xs text-slate-500 mt-2">ลายเซ็นดิจิทัลที่บันทึกไว้</span>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-slate-600">
                  ลากเมาส์หรือใช้นิ้ว/ปากกาเซ็นชื่อในกรอบด้านล่าง
                </span>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  ล้างลายเซ็น
                </button>
              </div>
              <div className="border-2 border-dashed border-slate-300 rounded-2xl overflow-hidden bg-white touch-none">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="w-full h-[170px] block cursor-crosshair"
                />
              </div>
              <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveForReuse}
                  onChange={(e) => setSaveForReuse(e.target.checked)}
                  className="rounded border-slate-300"
                />
                บันทึกลายเซ็นนี้ไว้ใช้สำหรับอนุมัติรายการถัดไป
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Check className="w-4 h-4" />
              ยืนยันการลงนามและอนุมัติ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
