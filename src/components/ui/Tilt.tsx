"use client";
import { useRef, useState } from "react";

interface TiltProps {
  children: React.ReactNode;
  className?: string;
  /** Max rotation in degrees. Keep small (6-10) — this should feel tactile, not gimmicky. */
  max?: number;
  /** Extra lift (px) and scale applied together with the tilt. */
  lift?: number;
  scale?: number;
}

/**
 * Wraps children in a card that tilts toward the cursor (perspective + rotateX/rotateY),
 * the 2D-photography equivalent of a 3D product render — no new assets required.
 * Respects prefers-reduced-motion by disabling the transform entirely.
 */
export default function Tilt({ children, className = "", max = 8, lift = 6, scale = 1.015 }: TiltProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const reduced = useRef(
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;   // 0..1
    const py = (e.clientY - rect.top) / rect.height;   // 0..1
    const rotateY = (px - 0.5) * (max * 2);
    const rotateX = (0.5 - py) * (max * 2);
    setStyle({
      transform: `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-${lift}px) scale(${scale})`,
      transition: "transform 60ms linear",
    });
  };

  const onLeave = () => {
    setStyle({
      transform: "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)",
      transition: "transform 400ms cubic-bezier(0.22, 1, 0.36, 1)",
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ transformStyle: "preserve-3d", willChange: "transform", ...style }}
      className={className}
    >
      {children}
    </div>
  );
}
