// hooks/useNotification.js
import { useState } from 'react';

export const useNotification = () => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState('info');

  const showNotification = (msg, sev = 'info') => {
    setMessage(msg);
    setSeverity(sev);
    setOpen(true);
  };

  const closeNotification = () => setOpen(false);

  return { open, message, severity, showNotification, closeNotification };
};