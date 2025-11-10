import React from 'react';
import { FaSignOutAlt } from 'react-icons/fa';

export default function DashboardHero({ user, onLogout }) {
  const getRoleDisplayName = (role) => {
    return role ? role.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') : 'User';
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl p-8 mb-8 flex flex-col md:flex-row justify-between items-center gap-6">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user.firstName || user.companyName}! 👋
          </h1>
          <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-semibold capitalize">
            {getRoleDisplayName(user.role)}
          </span>
        </div>
        <div className="text-gray-500 flex flex-wrap gap-x-4 gap-y-2 text-sm md:text-base font-medium">
          <span>{user.email}</span>
          {user.uniId && (
            <>
              <span className="hidden md:inline text-gray-300">|</span>
              <span>ID: {user.uniId}</span>
            </>
          )}
          {user.faculty && (
             <>
               <span className="hidden md:inline text-gray-300">|</span>
               <span>{user.faculty}</span>
             </>
          )}
        </div>
      </div>
      {/* Updated Logout Button */}
      <button
        onClick={onLogout}
        className="btn bg-red-500 hover:bg-red-600 text-white border-none flex flex-row items-center justify-center gap-3 px-4 h-10 min-h-[3rem] text-lg font-semibold flex-shrink-0 shadow-md hover:shadow-xl transition-all"
      >
        <FaSignOutAlt className="text-xl" />
        Logout
      </button>
    </div>
  );
}