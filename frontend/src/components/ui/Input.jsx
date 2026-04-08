// frontend/src/components/ui/Input.jsx
import React, { useState, forwardRef, useId } from 'react';
import { Eye, EyeOff, Search, X, Check, AlertCircle } from 'lucide-react';
import './Input.css';

/**
 * Input Component
 * Professional form input with multiple variants and features
 */
const Input = forwardRef(({
  type = 'text',
  label,
  error,
  helperText,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  size = 'md',
  fullWidth = false,
  disabled = false,
  required = false,
  className = '',
  id,
  ...props
}, ref) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordType = type === 'password';
  const inputType = isPasswordType && showPassword ? 'text' : type;

  const wrapperClasses = [
    'erp-input-wrapper',
    `erp-input-${size}`,
    fullWidth && 'erp-input-fullwidth',
    error && 'erp-input-error',
    className
  ].filter(Boolean).join(' ');

  const inputClasses = [
    'erp-input',
    LeftIcon && 'has-left-icon',
    (RightIcon || isPasswordType) && 'has-right-icon'
  ].filter(Boolean).join(' ');

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 20;

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={inputId} className="erp-input-label">
          {label}
          {required && <span className="erp-input-required" aria-hidden="true">*</span>}
        </label>
      )}
      
      <div className="erp-input-container">
        {LeftIcon && (
          <span className="erp-input-icon erp-input-icon-left" aria-hidden="true">
            <LeftIcon size={iconSize} />
          </span>
        )}
        
        <input
          ref={ref}
          id={inputId}
          type={inputType}
          className={inputClasses}
          disabled={disabled}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={
            error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
          }
          aria-required={required}
          {...props}
        />
        
        {isPasswordType && (
          <button
            type="button"
            className="erp-input-icon erp-input-icon-right erp-input-icon-clickable"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={iconSize} /> : <Eye size={iconSize} />}
          </button>
        )}
        
        {!isPasswordType && RightIcon && (
          <span className="erp-input-icon erp-input-icon-right" aria-hidden="true">
            <RightIcon size={iconSize} />
          </span>
        )}
      </div>
      
      {error && (
        <span id={`${inputId}-error`} className="erp-input-error-message" role="alert">
          <AlertCircle size={14} />
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${inputId}-helper`} className="erp-input-helper">
          {helperText}
        </span>
      )}
    </div>
  );
});

Input.displayName = 'Input';

/**
 * Textarea Component
 * Multi-line text input
 */
const Textarea = forwardRef(({
  label,
  error,
  helperText,
  size = 'md',
  fullWidth = false,
  disabled = false,
  required = false,
  className = '',
  rows = 4,
  id,
  ...props
}, ref) => {
  const generatedId = useId();
  const textareaId = id || generatedId;

  const wrapperClasses = [
    'erp-input-wrapper',
    `erp-input-${size}`,
    fullWidth && 'erp-input-fullwidth',
    error && 'erp-input-error',
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={textareaId} className="erp-input-label">
          {label}
          {required && <span className="erp-input-required" aria-hidden="true">*</span>}
        </label>
      )}
      
      <textarea
        ref={ref}
        id={textareaId}
        className="erp-textarea"
        disabled={disabled}
        rows={rows}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={
          error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined
        }
        aria-required={required}
        {...props}
      />
      
      {error && (
        <span id={`${textareaId}-error`} className="erp-input-error-message" role="alert">
          <AlertCircle size={14} />
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${textareaId}-helper`} className="erp-input-helper">
          {helperText}
        </span>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

/**
 * Select Component
 * Dropdown selection input
 */
const Select = forwardRef(({
  label,
  error,
  helperText,
  leftIcon: LeftIcon,
  size = 'md',
  fullWidth = false,
  disabled = false,
  required = false,
  className = '',
  placeholder,
  children,
  id,
  ...props
}, ref) => {
  const generatedId = useId();
  const selectId = id || generatedId;

  const wrapperClasses = [
    'erp-input-wrapper',
    `erp-input-${size}`,
    fullWidth && 'erp-input-fullwidth',
    error && 'erp-input-error',
    className
  ].filter(Boolean).join(' ');

  const selectClasses = [
    'erp-select',
    LeftIcon && 'has-left-icon'
  ].filter(Boolean).join(' ');

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 20;

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={selectId} className="erp-input-label">
          {label}
          {required && <span className="erp-input-required" aria-hidden="true">*</span>}
        </label>
      )}
      
      <div className="erp-input-container">
        {LeftIcon && (
          <span className="erp-input-icon erp-input-icon-left" aria-hidden="true">
            <LeftIcon size={iconSize} />
          </span>
        )}
        
        <select
          ref={ref}
          id={selectId}
          className={selectClasses}
          disabled={disabled}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={
            error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined
          }
          aria-required={required}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {children}
        </select>
      </div>
      
      {error && (
        <span id={`${selectId}-error`} className="erp-input-error-message" role="alert">
          <AlertCircle size={14} />
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${selectId}-helper`} className="erp-input-helper">
          {helperText}
        </span>
      )}
    </div>
  );
});

Select.displayName = 'Select';

/**
 * Checkbox Component
 * Single checkbox with label
 */
const Checkbox = forwardRef(({
  label,
  error,
  helperText,
  size = 'md',
  disabled = false,
  required = false,
  className = '',
  id,
  ...props
}, ref) => {
  const generatedId = useId();
  const checkboxId = id || generatedId;

  const wrapperClasses = [
    'erp-checkbox-wrapper',
    `erp-checkbox-${size}`,
    disabled && 'erp-checkbox-disabled',
    error && 'erp-checkbox-error',
    className
  ].filter(Boolean).join(' ');

  const iconSize = size === 'sm' ? 12 : size === 'lg' ? 16 : 14;

  return (
    <div>
      <label className={wrapperClasses}>
        <span className="erp-checkbox-container">
          <input
            ref={ref}
            type="checkbox"
            id={checkboxId}
            className="erp-checkbox"
            disabled={disabled}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={
              error ? `${checkboxId}-error` : helperText ? `${checkboxId}-helper` : undefined
            }
            aria-required={required}
            {...props}
          />
          <span className="erp-checkbox-visual" aria-hidden="true">
            <Check size={iconSize} className="erp-checkbox-icon" strokeWidth={3} />
          </span>
        </span>
        
        {label && (
          <span className="erp-checkbox-label">
            {label}
            {required && <span className="erp-input-required" aria-hidden="true"> *</span>}
          </span>
        )}
      </label>
      
      {error && (
        <span id={`${checkboxId}-error`} className="erp-input-error-message" role="alert">
          <AlertCircle size={14} />
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${checkboxId}-helper`} className="erp-input-helper">
          {helperText}
        </span>
      )}
    </div>
  );
});

Checkbox.displayName = 'Checkbox';

/**
 * SearchInput Component
 * Search input with icon and clear button
 */
const SearchInput = forwardRef(({
  label,
  error,
  helperText,
  size = 'md',
  fullWidth = false,
  disabled = false,
  className = '',
  onClear,
  value,
  id,
  ...props
}, ref) => {
  const generatedId = useId();
  const searchId = id || generatedId;

  const wrapperClasses = [
    'erp-input-wrapper',
    `erp-input-${size}`,
    fullWidth && 'erp-input-fullwidth',
    error && 'erp-input-error',
    className
  ].filter(Boolean).join(' ');

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 20;
  const hasValue = value && value.length > 0;

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={searchId} className="erp-input-label">
          {label}
        </label>
      )}
      
      <div className="erp-input-container erp-search-input">
        <span className="erp-input-icon erp-input-icon-left" aria-hidden="true">
          <Search size={iconSize} />
        </span>
        
        <input
          ref={ref}
          id={searchId}
          type="search"
          className="erp-input"
          disabled={disabled}
          value={value}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={
            error ? `${searchId}-error` : helperText ? `${searchId}-helper` : undefined
          }
          {...props}
        />
        
        {hasValue && onClear && (
          <button
            type="button"
            className="erp-search-clear"
            onClick={onClear}
            aria-label="Clear search"
            disabled={disabled}
          >
            <X size={iconSize - 4} />
          </button>
        )}
      </div>
      
      {error && (
        <span id={`${searchId}-error`} className="erp-input-error-message" role="alert">
          <AlertCircle size={14} />
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${searchId}-helper`} className="erp-input-helper">
          {helperText}
        </span>
      )}
    </div>
  );
});

SearchInput.displayName = 'SearchInput';

/**
 * InputGroup Component
 * Group inputs with addons
 */
const InputGroup = ({ children, className = '' }) => {
  return (
    <div className={`erp-input-group ${className}`.trim()}>
      {children}
    </div>
  );
};

/**
 * InputAddon Component
 * Text or icon addon for InputGroup
 */
const InputAddon = ({ children, className = '' }) => {
  return (
    <span className={`erp-input-group-addon ${className}`.trim()}>
      {children}
    </span>
  );
};

// Named exports
export {
  Input,
  Textarea,
  Select,
  Checkbox,
  SearchInput,
  InputGroup,
  InputAddon
};

// Default export
export default Input;
