import React, { createContext, useState, useEffect } from 'react';
import api from '../utils/api';

/* eslint-disable react-refresh/only-export-components */
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Ask the backend whether the session cookie is valid
    const checkLoggedIn = async () => {
      try {
        const res = await api.get('/auth/me');
        if (res.data.success) {
          setUser(res.data);
        }
      } catch (error) {
        // 401 simply means "not logged in"
        if (error.response?.status !== 401) {
          console.error('Error fetching user', error.message);
        }
      } finally {
        setLoading(false);
      }
    };

    checkLoggedIn();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      const data = res.data;

      if (data.success) {
        setUser(data);
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return { success: false, message: error.response.data.message || 'Login failed' };
      }
      return { success: false, message: 'Server connection failed. Is the backend running?' };
    }
  };

  const register = async (name, email, contactNumber, password) => {
    try {
      const res = await api.post('/auth/register', { name, email, contactNumber, password });
      const data = res.data;

      if (data.success) {
        setUser(data);
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      if (error.response && error.response.data) {
        return { success: false, message: error.response.data.message || 'Registration failed' };
      }
      return { success: false, message: 'Server connection failed. Is the backend running?' };
    }
  };

  const logout = async () => {
    const previousUser = user;
    setUser(null);
    try {
      // Only the backend can clear the HttpOnly cookie
      await api.post('/auth/logout');
    } catch (error) {
      // The session is still active, so do not pretend otherwise
      console.error('Logout failed', error.message);
      setUser(previousUser);
    }
  };

  // Children render straight away so public pages never wait for the backend;
  // protected pages check `loading` themselves.
  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
