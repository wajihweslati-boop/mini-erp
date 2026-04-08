import React from 'react';
import './Badge.css';

/**
 * Badge Component - Status indicators and labels
 * 
 * @param {string} variant - default | primary | success | warning | danger | info | gold
 * @param {string} size - sm | md
 * @param {boolean} solid - false = subtle style, true = solid background
 * @param {boolean} dot - Show status dot before text
 * @param {React.ReactNode} icon - Optional icon (lucide-react icon component)
 * @param {string} className - Additional CSS classes
 * @param {React.ReactNode} children - Badge text content
 */
const Badge = ({
  variant = 'default',
  size = 'md',
  solid = false,
  dot = false,
  icon: Icon,
  className = '',
  children,
  ...props
}) => {
  const badgeClasses = [
    'badge',
    `badge--${variant}`,
    `badge--${size}`,
    solid && 'badge--solid',
    dot && 'badge--with-dot',
    Icon && 'badge--with-icon',
    className
  ].filter(Boolean).join(' ');

  return (
    <span className={badgeClasses} {...props}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      {Icon && (
        <span className="badge__icon" aria-hidden="true">
          <Icon size={size === 'sm' ? 10 : 12} />
        </span>
      )}
      <span className="badge__text">{children}</span>
    </span>
  );
};

Badge.displayName = 'Badge';

export default Badge;
