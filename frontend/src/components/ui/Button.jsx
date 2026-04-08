import React, { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import './Button.css';

/**
 * Button Component
 * A versatile button component supporting multiple variants, sizes, and states.
 * 
 * @param {Object} props
 * @param {'primary'|'secondary'|'ghost'|'danger'|'success'|'gold'} variant - Button style variant
 * @param {'sm'|'md'|'lg'} size - Button size
 * @param {boolean} fullWidth - Whether button should take full width
 * @param {boolean} loading - Shows loading spinner and disables button
 * @param {boolean} disabled - Disables the button
 * @param {React.ReactNode} leftIcon - Icon to display on the left
 * @param {React.ReactNode} rightIcon - Icon to display on the right
 * @param {string} href - If provided, renders as an anchor tag
 * @param {string} to - If provided, renders as a React Router Link
 * @param {'button'|'submit'|'reset'} type - Button type attribute
 * @param {React.ReactNode} children - Button content
 */
const Button = forwardRef(({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  href,
  to,
  type = 'button',
  className = '',
  children,
  ...props
}, ref) => {
  // Build class names
  const classNames = [
    'btn',
    `btn-${variant}`,
    `btn-${size}`,
    fullWidth && 'btn-full-width',
    loading && 'btn-loading',
    disabled && 'btn-disabled',
    className
  ].filter(Boolean).join(' ');

  // Determine if button should be disabled
  const isDisabled = disabled || loading;

  // Icon size based on button size
  const iconSize = {
    sm: 14,
    md: 16,
    lg: 18
  }[size];

  // Button content
  const content = (
    <>
      {loading && (
        <span className="btn-spinner" aria-hidden="true">
          <Loader2 size={iconSize} className="btn-spinner-icon" />
        </span>
      )}
      {leftIcon && !loading && (
        <span className="btn-icon btn-icon-left" aria-hidden="true">
          {React.cloneElement(leftIcon, { size: iconSize })}
        </span>
      )}
      <span className="btn-text">{children}</span>
      {rightIcon && (
        <span className="btn-icon btn-icon-right" aria-hidden="true">
          {React.cloneElement(rightIcon, { size: iconSize })}
        </span>
      )}
    </>
  );

  // Common props for all element types
  const commonProps = {
    className: classNames,
    ref,
    ...props
  };

  // Render as React Router Link
  if (to && !isDisabled) {
    return (
      <Link
        to={to}
        {...commonProps}
        role="button"
      >
        {content}
      </Link>
    );
  }

  // Render as anchor tag
  if (href && !isDisabled) {
    return (
      <a
        href={href}
        {...commonProps}
        role="button"
      >
        {content}
      </a>
    );
  }

  // Render as button
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-busy={loading}
      {...commonProps}
    >
      {content}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;
