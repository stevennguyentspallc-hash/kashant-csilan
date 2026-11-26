"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import type { ProductRotationFrame } from "@/types";

interface Props {
  frames: ProductRotationFrame[];
  alt: string;
  className?: string;
}

const PX_PER_FRAME = 7;

/** Minimum frames before we treat a product as rotation-enabled rather than falling back. */
export const MIN_ROTATION_FRAMES = 8;

/**
 * Drag/swipe 360° viewer. Pre-loads every frame on mount, then swaps a stacked
 * <img> by opacity as the pointer moves — no network request mid-drag.
 * Returns null when there aren't enough frames, so callers can render the
 * normal static image view instead (graceful fallback for the ~47 products
 * that don't have a turntable set yet).
 */
export default function RotationViewer({ frames, alt, className = "" }: Props) {
  const sorted = [...frames].sort((a, b) => a.frame_index - b.frame_index);
  const total = sorted.length;

  const [idx, setIdx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hintShown, setHintShown] = useState(true);
  const startX = useRef(0);
  const startIdx = useRef(0);

  useEffect(() => {
    sorted.forEach((f) => {
      const img = new window.Image();
      img.src = f.image_url;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (total < MIN_ROTATION_FRAMES) return null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    setHintShown(false);
    startX.current = e.clientX;
    startIdx.current = idx;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - startX.current;
    const steps = Math.round(dx / PX_PER_FRAME);
    let next = (startIdx.current - steps) % total;
    if (next < 0) next += total;
    setIdx(next);
  };

  const onPointerUp = () => setDragging(false);

  return (
    <div
      className={`relative select-none touch-none ${dragging ? "cursor-grabbing" : "cursor-grab"} ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {sorted.map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={f.frame_index}
          src={f.image_url}
          alt={alt}
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: i === idx ? 1 : 0 }}
        />
      ))}

      <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-wood-900/80 text-charcoal-900 text-[10px] tracking-widest uppercase px-2.5 py-1 rounded-full border border-wood-800 pointer-events-none">
        <RotateCw size={11} /> 360°
      </div>

      {hintShown && (
        <div className="absolute inset-x-0 bottom-4 flex justify-center pointer-events-none">
          <span className="bg-wood-900/80 text-charcoal-900 text-xs px-3.5 py-1.5 rounded-full border border-wood-800">
            Drag to rotate
          </span>
        </div>
      )}
    </div>
  );
}
