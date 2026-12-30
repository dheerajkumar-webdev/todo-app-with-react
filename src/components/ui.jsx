import { useEffect, useRef } from 'react';
import { FiX, FiInbox } from 'react-icons/fi';

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    ref.current.querySelector('input,textarea,select,button:not(.icon)')?.focus();
    return () => before?.focus();
  }, []);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="row between"><h2>{title}</h2><button className="icon" onClick={onClose} aria-label="Close"><FiX /></button></div>
        {children}
      </div>
    </div>
  );
}
export const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>;
export const Empty = ({ title, hint }) => <div className="empty"><FiInbox /><strong>{title}</strong><span>{hint}</span></div>;
export const Bar = ({ value, color }) => <div className="bar" role="progressbar" aria-valuenow={value}><i style={{ width: `${value}%`, background: color || 'var(--accent)' }} /></div>;
export const Loader = ({ text = 'Loading your workspace' }) => <div className="center"><div className="spinner" /><p>{text}</p></div>;
