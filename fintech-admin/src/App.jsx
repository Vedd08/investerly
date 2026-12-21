import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import TestimonialsManager from './pages/TestimonialsManager';
import UsersManager from './pages/UsersManager';
import api from './utils/api';

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => {}) // not logged in
      .finally(() => setChecking(false));
  }, []);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
    } catch (error) {
      console.error('Logout failed:', error.message);
      alert('Failed to log out. Please try again.');
    }
  };

  if (checking) return null;

  // This only decides what to show; the backend enforces access on every request
  if (user?.role !== 'admin') return <Login onLogin={setUser} />;

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout onLogout={handleLogout} />}>
          {/* Default route is now the Testimonials manager */}
          <Route index element={<TestimonialsManager />} />
          <Route path="users" element={<UsersManager />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
