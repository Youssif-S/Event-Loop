// components/DashboardCard.jsx
import { useNavigate } from 'react-router-dom';

// Pass in the unique data, but keep styling identical
export default function DashboardCard({ title, description, icon: Icon, gradientFrom, gradientTo, link, badgeCount }) {
  const navigate = useNavigate();

  return (
    <div 
      onClick={() => navigate(link)}
      className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
    >
      <div className="flex items-center justify-between mb-4">
        {/* Standardized Icon Container */}
        <div className={`bg-gradient-to-br ${gradientFrom} ${gradientTo} rounded-full p-4 group-hover:scale-110 transition-transform`}>
          <Icon className="text-3xl text-white" />
        </div>
        {/* Optional Badge for things like "Pending Approvals" */}
        {badgeCount > 0 && (
           <span className="badge badge-error badge-lg">{badgeCount}</span>
        )}
      </div>
      <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}