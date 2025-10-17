import React from 'react';
import AdminBazaarApplications from './AdminBazaarApplications';

// Events Office wrapper for Bazaar Applications
// This allows event_office role to access the same application management features
export default function EventsOfficeBazaarApplications() {
  return <AdminBazaarApplications />;
}
