import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, children, onClose, dangerous = false }: { title: string; children: ReactNode; onClose: () => void; dangerous?: boolean }) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    previous.current = document.activeElement as HTMLElement;
    panel.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !dangerous) onCloseRef.current();
      if (event.key === 'Tab' && panel.current) {
        const focusable = panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]');
        if (!focusable.length) return;
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous.current?.focus(); };
  }, [dangerous]);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !dangerous) onClose(); }}>
    <div ref={panel} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      <div className="modal-head"><h2 id={titleId}>{title}</h2>{!dangerous && <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>}</div>
      <div className="modal-body">{children}</div>
    </div>
  </div>;
}
