import { useState, useEffect } from 'react';
import api from '../services/api';

export const useAuth = () => {
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  const login = async (username, password) => {
    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('password', password);
      const res = await api.post('/token', formData);
      const newToken = res.data.access_token;
      localStorage.setItem('token', newToken);
      setToken(newToken);
      return { success: true };
    } catch (err) {
      return { success: false, error: 'Ошибка входа' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  return { token, login, logout };
};