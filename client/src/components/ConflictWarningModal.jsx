import React from 'react';
import { FaExclamationTriangle, FaCalendarAlt, FaMapMarkerAlt, FaClock, FaTimes } from 'react-icons/fa';

/**
 * ConflictWarningModal Component
 * 
 * Displays a warning when a user tries to register for an event that
 * conflicts with their existing registrations.
 * 
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the modal is visible
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onConfirm - Callback when user confirms registration anyway
 * @param {Array} props.conflictingEvents - Array of conflicting event objects
 * @param {Object} props.targetEvent - The event user is trying to register for
 * @param {boolean} props.isLoading - Whether registration is in progress
 */
const ConflictWarningModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  conflictingEvents = [], 
  targetEvent,
  isLoading = false 
}) => {
  if (!isOpen) return null;

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatTimeRange = (startAt, endAt) => {
    const start = new Date(startAt);
    const end = endAt ? new Date(endAt) : null;
    
    const startStr = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    
    if (end) {
      const endStr = end.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      return `${startStr} - ${endStr}`;
    }
    return startStr;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full transform transition-all">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <FaTimes size={20} />
          </button>

          {/* Header */}
          <div className="bg-amber-50 rounded-t-2xl px-6 py-5 border-b border-amber-100">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-100 rounded-full">
                <FaExclamationTriangle className="text-amber-600 text-2xl" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Schedule Conflict Detected</h2>
                <p className="text-sm text-amber-700">
                  This event overlaps with {conflictingEvents.length} event{conflictingEvents.length > 1 ? 's' : ''} you're registered for
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            {/* Target Event */}
            {targetEvent && (
              <div className="mb-4">
                <p className="text-sm text-gray-500 mb-2">You're trying to register for:</p>
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                  <h3 className="font-semibold text-blue-900">{targetEvent.title}</h3>
                  <div className="flex items-center gap-2 text-sm text-blue-700 mt-1">
                    <FaClock className="text-blue-500" />
                    <span>{formatDateTime(targetEvent.startAt)}</span>
                    {targetEvent.endAt && targetEvent.endAt !== targetEvent.startAt && (
                      <span className="ml-1">- {formatDateTime(targetEvent.endAt)}</span>
                    )}
                  </div>
                  {targetEvent.location && (
                    <div className="flex items-center gap-2 text-sm text-blue-700 mt-1">
                      <FaMapMarkerAlt className="text-blue-500" />
                      <span>{targetEvent.location}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Conflicting Events */}
            <div>
              <p className="text-sm text-gray-500 mb-2">
                Conflicts with your registered event{conflictingEvents.length > 1 ? 's' : ''}:
              </p>
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {conflictingEvents.map((event, index) => (
                  <div 
                    key={event._id || index}
                    className="bg-red-50 border border-red-100 rounded-xl p-4"
                  >
                    <h4 className="font-semibold text-red-900">{event.title}</h4>
                    <div className="flex items-center gap-2 text-sm text-red-700 mt-1">
                      <FaCalendarAlt className="text-red-500" />
                      <span>{formatDateTime(event.startAt)}</span>
                      {event.endAt && event.endAt !== event.startAt && (
                        <span className="ml-1">- {formatDateTime(event.endAt)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-red-700 mt-1">
                      <FaClock className="text-red-500" />
                      <span>{formatTimeRange(event.startAt, event.endAt)}</span>
                    </div>
                    {event.location && (
                      <div className="flex items-center gap-2 text-sm text-red-700 mt-1">
                        <FaMapMarkerAlt className="text-red-500" />
                        <span>{event.location}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Warning message */}
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">
                <strong>Note:</strong> You can still register, but you may need to choose which event to attend or leave one early.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-gray-50 rounded-b-2xl flex gap-3 justify-end">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="px-5 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className="px-5 py-2.5 text-white bg-amber-600 rounded-xl hover:bg-amber-700 font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Registering...
                </>
              ) : (
                'Register Anyway'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConflictWarningModal;
