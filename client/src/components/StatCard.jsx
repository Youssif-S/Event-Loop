import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function StatCard({ label, value, icon: Icon, color, link }) {
  const navigate = useNavigate();
  
  // Simple color mapping for borders/text
  const colors = {
    blue: 'border-blue-500 text-blue-600 bg-blue-50',
    green: 'border-green-500 text-green-600 bg-green-50',
    yellow: 'border-yellow-500 text-yellow-600 bg-yellow-50',
    orange: 'border-orange-500 text-orange-600 bg-orange-50',
    red: 'border-red-500 text-red-600 bg-red-50',
    teal: 'border-teal-500 text-teal-600 bg-teal-50',
  };

  const theme = colors[color] || colors.blue;

  return (
    <div 
      onClick={() => link && navigate(link)}
      className={`bg-white rounded-2xl shadow-md p-6 border-l-4 ${color ? `border-${color}-500` : 'border-blue-500'} ${link ? 'cursor-pointer hover:shadow-lg transition-shadow' : ''} flex items-center justify-between`}
    >
      <div>
        <p className="text-gray-500 text-sm font-medium mb-1 uppercase tracking-wider">{label}</p>
        <p className={`text-3xl font-bold ${color ? `text-${color}-600` : 'text-gray-800'}`}>{value}</p>
      </div>
      <div className={`rounded-full p-3 ${theme.split(' ').pop()}`}>
        <Icon className={`text-2xl ${theme.split(' ')[1]}`} />
      </div>
    </div>
  );
}