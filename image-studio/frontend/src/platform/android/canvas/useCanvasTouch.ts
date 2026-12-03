import { useRef, type TouchEvent } from "react";

export type CanvasView = { x: number; y: number; scale: number };
type Point = { x: number; y: number };
export function fitCanvas(iw: number, ih: number, w: number, h: number): CanvasView {
  if (!(iw && ih && w && h)) return { x: 0, y: 0, scale: 1 };
  const pad = Math.max(18, Math.min(36, Math.floor(Math.min(w, h) * 0.07)));
  const scale = Math.min(Math.max(1, w-2*pad)/iw, Math.max(1, h-2*pad)/ih, 1);
  return { scale, x: (w-iw*scale)/2, y: (h-ih*scale)/2 };
}
export function scaleAt(view: CanvasView, from: Point, to: Point, scale: number): CanvasView {
  const ratio = scale/view.scale;
  return { scale, x: to.x-(from.x-view.x)*ratio, y: to.y-(from.y-view.y)*ratio };
}

// Capture on the DOM surface: Konva can skip touchmove while a one-finger drag is active.
export function useCanvasTouch(read: () => CanvasView, write: (v: CanvasView) => void,
  fit: number, stopDrag: () => void, panSingle = false) {
  const session = useRef<{ ids: number[]; from: Point; span: number; view: CanvasView } | null>(null);
  const blocked = useRef(false);
  const lastMulti = useRef(-Infinity);
  const points = (e: TouchEvent<HTMLElement>, ids: number[]) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ts = ids.map(id => Array.from(e.touches).find(t => t.identifier === id));
    if (!ts[0] || (ids.length === 2 && !ts[1]) || box.width <= 0 || box.height <= 0) return null;
    const a=ts[0], b=ts[1] ?? a;
    const sx=e.currentTarget.clientWidth/box.width, sy=e.currentTarget.clientHeight/box.height;
    return {center:{x:((a.clientX+b.clientX)/2-box.left)*sx,y:((a.clientY+b.clientY)/2-box.top)*sy},
      span:Math.hypot((a.clientX-b.clientX)*sx,(a.clientY-b.clientY)*sy)};
  };
  function cancel() {
    if (session.current) blocked.current = true;
    session.current = null;
  }
  function end(e: TouchEvent<HTMLElement>) {
    if (!blocked.current && !session.current) return;
    e.stopPropagation();
    if (e.type === "touchcancel" || !session.current || !points(e,session.current.ids)) cancel();
    if (!e.touches.length) { blocked.current=false; session.current=null; }
  }
  return { cancel, owns: () => !!session.current || blocked.current,
    afterMulti: () => performance.now()-lastMulti.current < 420,
    handlers: {
      onTouchStartCapture(e: TouchEvent<HTMLElement>) {
        if (e.touches.length===1) blocked.current=false;
        if (blocked.current || session.current?.ids.length===2) { e.stopPropagation(); return; }
        if (e.touches.length<2 && !panSingle) return;
        e.stopPropagation();
        const ids=Array.from(e.touches).slice(0,2).map(t=>t.identifier);
        const p=points(e,ids);
        if (!p) return;
        session.current={ids,from:p.center,span:p.span,view:{...read()}};
        if (ids.length===2) { lastMulti.current=performance.now(); stopDrag(); }
      },
      onTouchMoveCapture(e: TouchEvent<HTMLElement>) {
        const s=session.current;
        if (!s && !blocked.current) return;
        e.stopPropagation();
        if (!s) return;
        const p=points(e,s.ids); if (!p) { cancel(); return; }
        if (s.ids.length===2) {
          lastMulti.current=performance.now();
          if (p.span < 1) return;
          if (s.span < 1) { s.span=p.span;s.from=p.center;return; }
        }
        const scale=s.ids.length===1?s.view.scale:Math.max(Math.min(fit,0.05),Math.min(8,s.view.scale*p.span/s.span));
        write(scaleAt(s.view,s.from,p.center,scale));
      },
      onTouchEndCapture:end, onTouchCancelCapture:end,
    }};
}
