import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import PatientCall from './pages/PatientCall.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/call/:clinicId?" element={<PatientCall />} />
        <Route path="/admin/:clinicId?" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}
