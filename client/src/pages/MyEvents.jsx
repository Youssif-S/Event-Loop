import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function MyEvents() {
  const navigate = useNavigate();
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">My Registrations</h1>
          <p className="text-gray-600">View and manage your registered events</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="text-blue-600 hover:underline bg-transparent p-0 border-none shadow-none outline-none focus:outline-none active:outline-none appearance-none cursor-pointer"
        >
          ← Back to Dashboard
        </button>
      </div>

      <div className="py-12 text-gray-500">My Events Page</div>
    </div>
  );
}