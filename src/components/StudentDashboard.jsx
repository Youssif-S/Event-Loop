import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import './StudentDashboard.css'; // Add this import

const StudentDashboard = () => {
  useEffect(() => {
    console.log('StudentDashboard mounted');
  }, []);

  return (
    <div style={{ padding: 24, border: '2px dashed #f00' }}>
      <h2>Student Dashboard</h2>
      <div className="dashboard-action">
        <Link to="/dashboard/courts" className="btn btn-primary">
          View Available Courts
        </Link>
      </div>
      <div className="dashboard-action" style={{ marginTop: '1rem' }}>
        <Link to="/gym-schedule-viewer" className="btn btn-secondary">
          View Gym Schedule
        </Link>
      </div>
    </div>
  );
};

export default StudentDashboard;