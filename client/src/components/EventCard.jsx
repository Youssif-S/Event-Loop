import React from 'react';
import { 
  FaCalendarAlt, FaMapMarkerAlt, FaClock, FaStar, FaHeart, FaRegHeart, FaUser
} from 'react-icons/fa';

export default function EventCard({ event, isFavorite, onToggleFavorite, onClick }) {
  const formatDate = (date) => new Date(date).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric"
  });

  const formatTime = (date) => new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit"
  });

  const getTypeStyle = (type) => {
    const styles = {
      bazaar: "bg-orange-100 text-orange-800",
      conference: "bg-purple-100 text-purple-800",
      trip: "bg-green-100 text-green-800",
      workshop: "bg-blue-100 text-blue-800",
      booth: "bg-teal-100 text-teal-800",
    };
    return styles[type] || "bg-gray-100 text-gray-800";
  };

  const getBannerColor = (type) => {
    const colors = {
      bazaar: "bg-orange-500",
      conference: "bg-purple-500",
      trip: "bg-green-500",
      workshop: "bg-blue-500",
      booth: "bg-teal-500",
    };
    return colors[type] || "bg-gray-500";
  };

  return (
    <div 
      onClick={onClick}
      className="group bg-white rounded-2xl shadow-md hover:shadow-xl transform hover:-translate-y-1 border border-gray-200 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col h-full"
    >
      {/* Top Banner (Color bar based on type) */}
      <div className={`h-2 ${getBannerColor(event.type)}`} />
      
      <div className="p-6 flex-1 flex flex-col">
        {/* Header: Type Badge & Favorite */}
        <div className="flex justify-between items-start mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getTypeStyle(event.type)}`}>
            {event.type}
          </span>
          <button
            onClick={(e) => onToggleFavorite(event._id, e)}
            className="text-gray-400 hover:text-red-500 transition-colors p-1"
          >
            {isFavorite ? <FaHeart className="text-red-500 text-xl" /> : <FaRegHeart className="text-xl" />}
          </button>
        </div>

        {/* Title & Description */}
        <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-primary transition-colors">
          {event.title}
        </h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-grow">
          {event.description || 'No description provided.'}
        </p>

        {/* Info Rows */}
        <div className="space-y-2 text-sm text-gray-500 mt-auto">
          <div className="flex items-center gap-2">
            <FaCalendarAlt className="text-primary opacity-75" />
            <span className="font-medium text-gray-700">
              {formatDate(event.startAt)} • {formatTime(event.startAt)}
              {event.endAt && event.endAt !== event.startAt && (
                <> - {formatDate(event.endAt)} • {formatTime(event.endAt)}</>
              )}
            </span>
          </div>
          
          {event.location && (
            <div className="flex items-center gap-2">
              <FaMapMarkerAlt className="text-red-400" />
              <span>{event.location}</span>
            </div>
          )}

          {event.createdBy && (
            <div className="flex items-center gap-2">
              <FaUser className="text-gray-400" />
              <span>{event.createdBy.firstName} {event.createdBy.lastName}</span>
            </div>
          )}

          {/* Rating & Capacity Footer */}
          <div className="flex items-center justify-between pt-4 mt-2 border-t border-gray-100">
            <div className="flex items-center gap-1 text-amber-500">
              <FaStar />
              <span className="font-semibold text-gray-700">
                {event.averageRating?.toFixed(1) || 'New'}
              </span>
              {event.ratings?.length > 0 && (
                <span className="text-gray-400 text-xs">({event.ratings.length})</span>
              )}
            </div>

            {event.capacity && (
              <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded-lg">
                {event.attendees?.length || 0} / {event.capacity} spots
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}