import React, { useEffect } from 'react';

let scrollLockCount = 0;

const lockBodyScroll = () => {
  scrollLockCount += 1;
  if (scrollLockCount !== 1) return;

  const scrollY = window.scrollY;
  document.body.dataset.modalScrollY = String(scrollY);
  document.body.style.overflow = 'hidden';
  document.body.style.position = 'fixed';
  document.body.style.top = `-${scrollY}px`;
  document.body.style.left = '0';
  document.body.style.right = '0';
  document.body.style.width = '100%';
};

const unlockBodyScroll = () => {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount !== 0) return;

  const y = Number(document.body.dataset.modalScrollY || '0');
  document.body.style.overflow = '';
  document.body.style.position = '';
  document.body.style.top = '';
  document.body.style.left = '';
  document.body.style.right = '';
  document.body.style.width = '';
  delete document.body.dataset.modalScrollY;
  window.scrollTo(0, y);
};

interface ModalOverlayProps {
  children: React.ReactNode;
  /** Called when the dimmed backdrop is clicked (or Escape, when enabled). */
  onClose?: () => void;
  /** When false, backdrop / Escape will not dismiss. Default: true if onClose is set. */
  closeOnBackdrop?: boolean;
  className?: string;
}

/**
 * Full-viewport modal backdrop: locks page scroll while mounted and
 * optionally closes when the user clicks outside the panel.
 */
export const ModalOverlay: React.FC<ModalOverlayProps> = ({
  children,
  onClose,
  closeOnBackdrop,
  className = '',
}) => {
  const allowBackdropClose = closeOnBackdrop ?? Boolean(onClose);

  useEffect(() => {
    lockBodyScroll();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && allowBackdropClose && onClose) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unlockBodyScroll();
    };
  }, [allowBackdropClose, onClose]);

  return (
    <div
      className={`modal-overlay ${className}`.trim()}
      role="presentation"
      onMouseDown={(e) => {
        if (!allowBackdropClose || !onClose) return;
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
};
