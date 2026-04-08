// frontend/src/components/common/Message.jsx
import React, { useEffect } from 'react';
import './Message.css';

const Message = ({ type, message, onClose }) => {
  useEffect(() => {
    // Disparaît automatiquement après 3 secondes
    const timer = setTimeout(() => {
      onClose();
    }, 3000);
    
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`message message-${type}`}>
      <span>{message}</span>
      <button className="message-close" onClick={onClose}>×</button>
    </div>
  );
};

export default Message;