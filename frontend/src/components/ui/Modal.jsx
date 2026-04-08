// frontend/src/components/ui/Modal.jsx
import React, { useEffect, useRef, useCallback, forwardRef, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import './Modal.css';

/**
 * Modal Component
 * Accessible modal dialog with focus trap, keyboard navigation, and animations.
 * 
 * @example
 * <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Confirm Action">
 *   <Modal.Body>
 *     <p>Are you sure you want to proceed?</p>
 *   </Modal.Body>
 *   <Modal.Footer>
 *     <Button variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
 *     <Button variant="primary">Confirm</Button>
 *   </Modal.Footer>
 * </Modal>
 */

// Context to share modal state with sub-components
const ModalContext = createContext({
  onClose: () => {},
  titleId: '',
  descriptionId: '',
});

// Focus trap hook
const useFocusTrap = (isOpen, modalRef) => {
  useEffect(() => {
    if (!isOpen || !modalRef.current) return;

    const modal = modalRef.current;
    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTabKey = (e) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    modal.addEventListener('keydown', handleTabKey);

    // Focus first focusable element
    const previouslyFocused = document.activeElement;
    firstElement?.focus();

    return () => {
      modal.removeEventListener('keydown', handleTabKey);
      // Restore focus to previously focused element
      previouslyFocused?.focus?.();
    };
  }, [isOpen, modalRef]);
};

// Scroll lock hook
const useScrollLock = (isOpen) => {
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    
    // Get scrollbar width
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isOpen]);
};

// Size mapping
const sizeClasses = {
  sm: 'erp-modal__dialog--sm',
  md: 'erp-modal__dialog--md',
  lg: 'erp-modal__dialog--lg',
  xl: 'erp-modal__dialog--xl',
  full: 'erp-modal__dialog--full',
};

// Main Modal component
const Modal = forwardRef(({
  children,
  isOpen = false,
  onClose,
  title = '',
  size = 'md',
  closeOnOverlay = true,
  closeOnEscape = true,
  showCloseButton = true,
  className = '',
  centered = true,
  ...props
}, ref) => {
  const modalRef = useRef(null);
  const dialogRef = useRef(null);
  const [isClosing, setIsClosing] = React.useState(false);
  
  // Generate unique IDs for accessibility
  const titleId = React.useId();
  const descriptionId = React.useId();

  // Use hooks
  useFocusTrap(isOpen && !isClosing, modalRef);
  useScrollLock(isOpen);

  // Handle close with animation
  const handleClose = useCallback(() => {
    if (!onClose) return;
    setIsClosing(true);
    
    // Wait for animation to complete
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 150);
  }, [onClose]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, closeOnEscape, handleClose]);

  // Handle overlay click
  const handleOverlayClick = (e) => {
    if (closeOnOverlay && e.target === modalRef.current) {
      handleClose();
    }
  };

  // Don't render if not open
  if (!isOpen && !isClosing) return null;

  const dialogClasses = [
    'erp-modal__dialog',
    sizeClasses[size] || sizeClasses.md,
    centered && 'erp-modal__dialog--centered',
    isClosing && 'erp-modal__dialog--closing',
    className,
  ].filter(Boolean).join(' ');

  const modalContent = (
    <div
      ref={modalRef}
      className={`erp-modal__overlay ${isClosing ? 'erp-modal__overlay--closing' : ''}`}
      onClick={handleOverlayClick}
      aria-hidden={!isOpen}
    >
      <div
        ref={(node) => {
          dialogRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        className={dialogClasses}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={descriptionId}
        {...props}
      >
        <ModalContext.Provider value={{ onClose: handleClose, titleId, descriptionId }}>
          {title && (
            <Header showCloseButton={showCloseButton}>
              {title}
            </Header>
          )}
          {!title && showCloseButton && (
            <button
              type="button"
              className="erp-modal__close-btn erp-modal__close-btn--floating"
              onClick={handleClose}
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
          )}
          {children}
        </ModalContext.Provider>
      </div>
    </div>
  );

  // Use portal to render modal at document body
  return createPortal(modalContent, document.body);
});

Modal.displayName = 'Modal';

// Modal Header
const Header = forwardRef(({
  children,
  className = '',
  showCloseButton = true,
  ...props
}, ref) => {
  const { onClose, titleId } = useContext(ModalContext);

  return (
    <div className={`erp-modal__header ${className}`.trim()} ref={ref} {...props}>
      <h2 id={titleId} className="erp-modal__title">
        {children}
      </h2>
      {showCloseButton && (
        <button
          type="button"
          className="erp-modal__close-btn"
          onClick={onClose}
          aria-label="Close modal"
        >
          <X size={20} />
        </button>
      )}
    </div>
  );
});

Header.displayName = 'Modal.Header';

// Modal Body
const Body = forwardRef(({
  children,
  className = '',
  ...props
}, ref) => {
  const { descriptionId } = useContext(ModalContext);

  return (
    <div
      id={descriptionId}
      className={`erp-modal__body ${className}`.trim()}
      ref={ref}
      {...props}
    >
      {children}
    </div>
  );
});

Body.displayName = 'Modal.Body';

// Modal Footer
const Footer = forwardRef(({
  children,
  className = '',
  align = 'right',
  ...props
}, ref) => {
  const footerClasses = [
    'erp-modal__footer',
    `erp-modal__footer--align-${align}`,
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={footerClasses} ref={ref} {...props}>
      {children}
    </div>
  );
});

Footer.displayName = 'Modal.Footer';

// Attach sub-components
Modal.Header = Header;
Modal.Body = Body;
Modal.Footer = Footer;

export default Modal;
