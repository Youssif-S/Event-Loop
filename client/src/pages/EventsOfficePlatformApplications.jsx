import React from 'react';
import AdminPlatformApplications from './AdminPlatformApplications';

// Events Office wrapper for Platform Booth Applications
// This allows event_office role to access the same application management features
export default function EventsOfficePlatformApplications() {
  // Render with explicit role context to ensure proper back navigation
  return <AdminPlatformApplications />;
}
