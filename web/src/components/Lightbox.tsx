import { useEffect, useRef, useState, type MouseEvent } from "react";
import { IconClose, IconZoomIn, IconZoomOut } from "./icons";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

/** Visor a pantalla completa con zoom para comprobantes y fotos adjuntas (Muro,
 * Reclamos, Facturas) — transversal a toda la web. Sin librería nueva: zoom con
 * rueda/pellizco y paneo con arrastre armado a mano con CSS transform, para no
 * salirse de "sin librería de componentes" (ver CLAUDE.md). Lo controla el padre con
 * `src` (null = cerrado), igual criterio que un modal condicional ya usado en el resto
 * de la web. */
export function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; startOffset: { x: number; y: number } } | null>(null);
  const pinchRef = useRef<{ startDist: number; startScale: number } | null>(null);

  // Resetear zoom/paneo al cambiar de imagen ajustando el estado durante el render
  // (patrón recomendado por React para esto, con useState y no un ref: Lightbox.tsx
  // no puede leer refs durante el render) en vez de un useEffect, para no disparar un
  // segundo render en cascada sólo para volver todo a 1x.
  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }

  useEffect(() => {
    if (!src) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [src, onClose]);

  // Rueda/pellizco se escuchan como eventos nativos (no sintéticos de React) para
  // poder hacer preventDefault() y que no haga scroll/zoom la página de atrás mientras
  // el lightbox está abierto.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !src) return;

    function clampScale(next: number) {
      return Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
    }

    function distance(touches: TouchList) {
      return Math.hypot(
        touches[0].clientX - touches[1].clientX,
        touches[0].clientY - touches[1].clientY
      );
    }

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      setScale((prev) => clampScale(prev - e.deltaY * 0.0015 * prev));
    }

    function onTouchStart(e: TouchEvent) {
      if (e.touches.length === 2) {
        pinchRef.current = { startDist: distance(e.touches), startScale: scale };
      } else if (e.touches.length === 1 && scale > 1) {
        dragRef.current = { startX: e.touches[0].clientX, startY: e.touches[0].clientY, startOffset: offset };
      }
    }

    function onTouchMove(e: TouchEvent) {
      if (e.touches.length === 2 && pinchRef.current) {
        e.preventDefault();
        setScale(clampScale(pinchRef.current.startScale * (distance(e.touches) / pinchRef.current.startDist)));
      } else if (e.touches.length === 1 && dragRef.current) {
        e.preventDefault();
        const dx = e.touches[0].clientX - dragRef.current.startX;
        const dy = e.touches[0].clientY - dragRef.current.startY;
        setOffset({ x: dragRef.current.startOffset.x + dx, y: dragRef.current.startOffset.y + dy });
      }
    }

    function onTouchEnd() {
      dragRef.current = null;
      pinchRef.current = null;
    }

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [src, scale, offset]);

  if (!src) return null;

  function handleMouseDown(e: MouseEvent) {
    if (scale <= 1) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, startOffset: offset };
  }
  function handleMouseMove(e: MouseEvent) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({ x: dragRef.current.startOffset.x + dx, y: dragRef.current.startOffset.y + dy });
  }
  function handleMouseUp() {
    dragRef.current = null;
  }
  function toggleDoubleClickZoom(e: MouseEvent) {
    e.stopPropagation();
    setScale((prev) => (prev > 1 ? 1 : 2.5));
    setOffset({ x: 0, y: 0 });
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[60] bg-stone-950/90 flex items-center justify-center"
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
        onDoubleClick={toggleDoubleClickZoom}
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          cursor: scale > 1 ? "grab" : "zoom-in",
          maxWidth: "92vw",
          maxHeight: "88vh",
          touchAction: "none",
        }}
        className="rounded-lg select-none"
      />
      <div className="absolute top-4 right-4 flex gap-2">
        <button
          onClick={(e) => { e.stopPropagation(); setScale((s) => Math.max(MIN_SCALE, s - 0.5)); }}
          className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Alejar"
        >
          <IconZoomOut />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); setScale((s) => Math.min(MAX_SCALE, s + 0.5)); }}
          className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Acercar"
        >
          <IconZoomIn />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Cerrar"
        >
          <IconClose />
        </button>
      </div>
    </div>
  );
}
