import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function ActionCard({ title, description, icon: Icon, color, path, badge }) {
  const navigate = useNavigate();

  // Map simple color names to tailwind gradient classes for the icon bubble
  const colorVariants = {
    blue: 'from-blue-500 to-blue-600',
    purple: 'from-purple-500 to-purple-600',
    green: 'from-green-500 to-green-600',
    teal: 'from-teal-500 to-teal-600',
    orange: 'from-orange-500 to-orange-600',
    red: 'from-red-500 to-red-600',
    yellow: 'from-yellow-500 to-yellow-600',
    pink: 'from-pink-500 to-pink-600',
    indigo: 'from-indigo-500 to-indigo-600',
    amber: 'from-amber-500 to-amber-600',
    violet: 'from-violet-500 to-violet-600',
    gray: 'from-gray-500 to-gray-600',
    cyan: 'from-cyan-500 to-cyan-600',
    emerald: 'from-emerald-500 to-emerald-600',
  };

  const gradientClass = colorVariants[color] || colorVariants.blue;

  return (
    <div
      onClick={() => navigate(path)}
      className="bg-white rounded-2xl shadow-md hover:shadow-xl p-6 transform hover:-translate-y-1 transition-all duration-300 cursor-pointer group h-full"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`bg-gradient-to-br ${gradientClass} rounded-2xl p-4 group-hover:scale-110 transition-transform`}>
          <Icon className="text-2xl text-white" />
        </div>
        {badge > 0 && (
           <span className="badge badge-error font-semibold">{badge} Action{badge > 1 ? 's' : ''}</span>
        )}
      </div>
      <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-primary transition-colors">{title}</h3>
      <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
    </div>
  );
}