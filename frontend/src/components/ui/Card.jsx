import React, { createContext, useContext } from 'react';
import './Card.css';

// Context for compound components
const CardContext = createContext({});

/**
 * Card Component - Professional card with multiple variants
 * 
 * @param {string} variant - default | elevated | outlined | interactive
 * @param {string} padding - sm | md | lg | none
 * @param {string} accentColor - gold | success | danger | warning | info | primary
 * @param {boolean} animated - Enable entrance animation (default: true)
 * @param {string} className - Additional CSS classes
 * @param {React.ReactNode} children - Card content
 */
const Card = ({ 
  variant = 'default', 
  padding = 'md', 
  accentColor,
  animated = true,
  className = '',
  children,
  ...props 
}) => {
  const cardClasses = [
    'card',
    `card--${variant}`,
    `card--padding-${padding}`,
    accentColor && `card--accent-${accentColor}`,
    animated && 'animate animate-fade-in-up',
    className
  ].filter(Boolean).join(' ');

  return (
    <CardContext.Provider value={{ padding }}>
      <div className={cardClasses} {...props}>
        {children}
      </div>
    </CardContext.Provider>
  );
};

/**
 * Card.Header - Optional header section with title/subtitle support
 */
const CardHeader = ({ 
  title,
  subtitle,
  action,
  className = '',
  children,
  ...props 
}) => {
  const headerClasses = ['card__header', className].filter(Boolean).join(' ');

  return (
    <div className={headerClasses} {...props}>
      {(title || subtitle) ? (
        <div className="card__header-content">
          {title && <h3 className="card__title">{title}</h3>}
          {subtitle && <p className="card__subtitle">{subtitle}</p>}
        </div>
      ) : children}
      {action && <div className="card__header-action">{action}</div>}
    </div>
  );
};

/**
 * Card.Body - Main content area
 */
const CardBody = ({ 
  className = '',
  children,
  ...props 
}) => {
  const bodyClasses = ['card__body', className].filter(Boolean).join(' ');

  return (
    <div className={bodyClasses} {...props}>
      {children}
    </div>
  );
};

/**
 * Card.Footer - Optional footer for actions
 */
const CardFooter = ({ 
  align = 'right',
  separator = true,
  className = '',
  children,
  ...props 
}) => {
  const footerClasses = [
    'card__footer',
    `card__footer--align-${align}`,
    separator && 'card__footer--separator',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={footerClasses} {...props}>
      {children}
    </div>
  );
};

// Attach sub-components to Card
Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;

// Display names for debugging
Card.displayName = 'Card';
CardHeader.displayName = 'Card.Header';
CardBody.displayName = 'Card.Body';
CardFooter.displayName = 'Card.Footer';

export default Card;
