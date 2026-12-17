'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { TowerLevel, TowerSceneHandle } from './tower-scene';

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Khung vẽ tòa nhà 3D. Three.js chỉ tải khi khung này hiện (import động), máy không có WebGL thì hiện `fallback`.
 * `highlighted` đồng bộ với danh sách tầng bên ngoài; rê/bấm trên tòa gọi onHover/onSelect.
 */
export function Tower3D({
  levels,
  highlighted,
  offsetX = 0,
  onHover,
  onSelect,
  fallback,
  className,
  label,
}: {
  levels: TowerLevel[];
  highlighted: number | null;
  offsetX?: number;
  onHover: (id: number | null) => void;
  onSelect: (id: number) => void;
  fallback: ReactNode;
  className?: string;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<TowerSceneHandle | null>(null);
  const handlers = useRef({ onHover, onSelect });
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const levelKey = levels.map((l) => `${l.id}:${l.floorNumber}:${l.isRoof ? 1 : 0}`).join(',');

  useEffect(() => {
    handlers.current = { onHover, onSelect };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || levels.length === 0) return;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!hasWebGL()) throw new Error('no-webgl');
        return import('./tower-scene');
      })
      .then(({ createTowerScene }) => {
        if (cancelled) return;
        sceneRef.current = createTowerScene(canvas, {
          levels,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          offsetX,
          onHover: (id) => handlers.current.onHover(id),
          onSelect: (id) => handlers.current.onSelect(id),
        });
        setState('ready');
      })
      .catch(() => !cancelled && setState('failed'));
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // levels so theo levelKey; offsetX cập nhật bằng effect riêng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelKey]);

  useEffect(() => {
    sceneRef.current?.setHighlighted(highlighted);
  }, [highlighted, state]);

  useEffect(() => {
    sceneRef.current?.setOffsetX(offsetX);
  }, [offsetX, state]);

  if (state === 'failed') return <div className={className}>{fallback}</div>;
  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className={cn('block size-full transition-opacity duration-700', state === 'ready' ? 'opacity-100' : 'opacity-0', className)}
    />
  );
}
