import { FaSignOutAlt } from 'react-icons/fa';

export default function DashboardHeader({ user, roleTitle, onLogout }) {
  return (
    <div className="bg-white rounded-3xl shadow-xl p-8 mb-8">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Welcome back, {user.firstName || user.companyName}! 👋
          </h1>
          <div className="flex items-center gap-3">
            <span className="px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-semibold">
              {roleTitle}
            </span>
            <span className="text-gray-600">{user.email}</span>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all duration-300 hover:shadow-lg"
        >
          <FaSignOutAlt />
          Logout
        </button>
      </div>
    </div>
  );
}