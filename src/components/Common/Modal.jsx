import { useEffect, useId, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

const SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
};

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  size = "lg",
  closeOnBackdrop = true,
  closeOnEsc = true,
  showCloseButton = true,
  className = "",
  titleId,
  ariaLabel,
  footer,
}) => {
  const generatedId = useId();
  const resolvedTitleId = titleId || `modal-title-${generatedId}`;
  const panelRef = useRef(null);
  const previousActiveElementRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the dialog when opened
    const focusTimer = requestAnimationFrame(() => {
      if (panelRef.current) {
        panelRef.current.focus();
      }
    });

    return () => {
      cancelAnimationFrame(focusTimer);
      document.body.style.overflow = previousOverflow;
      const prev = previousActiveElementRef.current;
      previousActiveElementRef.current = null;
      if (prev && typeof prev.focus === "function") {
        prev.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !closeOnEsc) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeOnEsc, onClose]);

  if (!isOpen) return null;

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.lg;

  const handleBackdropClick = (e) => {
    if (closeOnBackdrop && e.target === e.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? resolvedTitleId : undefined}
        aria-label={!title ? ariaLabel : undefined}
        tabIndex={-1}
        className={`bg-white rounded-[18px] border border-brand-200 w-full ${sizeClass} max-h-[90vh] overflow-y-auto shadow-2xl focus:outline-none ${className}`}
      >
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-brand-200/60 sticky top-0 bg-white z-10">
            {title ? (
              <h2 id={resolvedTitleId} className="text-lg font-bold text-gray-900">
                {title}
              </h2>
            ) : (
              <span />
            )}
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 text-gray-500 hover:bg-brand-100 hover:text-brand-900 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {children}
        {/* Optional action row: pass <Button>s; they sit right-aligned in a tinted footer */}
        {footer && (
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-200/60 bg-brand-50 px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
