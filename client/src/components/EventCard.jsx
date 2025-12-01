import React from 'react';
import {
  FaCalendarAlt, FaMapMarkerAlt, FaStar, FaHeart, FaRegHeart, FaUser
} from 'react-icons/fa';

export default function EventCard({ event, isFavorite, onToggleFavorite, onClick }) {
  const formatDate = (date) => new Date(date).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric"
  });

  const formatTime = (date) => new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit"
  });

  const getBadgeClass = (type) => {
    const classes = {
      bazaar: "badge-warning",
      conference: "badge-primary",
      trip: "badge-success",
      workshop: "badge-info",
      booth: "badge-accent",
    };
    return classes[type] || "badge-ghost";
  };

  return (
    <div
      onClick={onClick}
      className="card bg-base-100 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer hover:-translate-y-2 h-full border border-base-200 rounded-[2rem] overflow-hidden group"
    >
      <div className="card-body p-6">
        <div className="flex justify-between items-start mb-3">
          <div className={`badge ${getBadgeClass(event.type)} badge-outline font-bold uppercase tracking-wider px-3 py-3`}>
            {event.type}
          </div>
          <button
            onClick={(e) => onToggleFavorite(event._id, e)}
            className="btn btn-ghost btn-circle btn-sm text-error hover:bg-error/10 transition-colors"
          >
            {isFavorite ? <FaHeart className="text-xl" /> : <FaRegHeart className="text-xl" />}
          </button>
        </div>

        <h3 className="card-title text-xl font-bold mb-2 group-hover:text-primary transition-colors line-clamp-2">
          {event.title}
        </h3>

        <p className="text-base-content/70 text-sm line-clamp-2 mb-4 flex-grow leading-relaxed">
          {event.description || 'No description provided.'}
        </p>

        <div className="space-y-3 text-sm text-base-content/60 mt-auto">
          <div className="flex items-center gap-3 p-2 bg-base-200/50 rounded-xl">
            <FaCalendarAlt className="text-primary text-lg" />
            <span className="font-medium">{formatDate(event.startAt)} • {formatTime(event.startAt)}</span>
          </div>

          {event.location && (
            <div className="flex items-center gap-3 px-2">
              <FaMapMarkerAlt className="text-error text-lg" />
              <span className="font-medium">{event.location}</span>
            </div>
          )}

          <div className="divider my-2"></div>

          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5 bg-warning/10 px-3 py-1 rounded-full">
              <FaStar className="text-warning" />
              <span className="font-bold text-base-content">{event.averageRating?.toFixed(1) || 'New'}</span>
              <span className="text-xs text-base-content/50">
                ({event.ratings?.length || 0})
              </span>
            </div>

            {event.capacity && (
              <div className="badge badge-ghost text-xs font-medium py-3">
                {event.attendees?.length || 0} / {event.capacity}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}