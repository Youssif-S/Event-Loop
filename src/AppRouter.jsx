import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import StudentDashboard from './components/StudentDashboard';
import CourtListing from './components/CourtListing'; // Add this import

const AppRouter = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<StudentDashboard />} />
        <Route path="/dashboard/courts" element={<CourtListing />} />
      </Routes>
    </Router>
  );
};

export default AppRouter;