import React, { useState, useRef, useEffect } from 'react';
import { FaCalendarPlus, FaGoogle, FaApple, FaDownload, FaMicrosoft } from 'react-icons/fa';
import {
  downloadICSFile,
  generateGoogleCalendarUrl,
  generateOutlookCalendarUrl,
  openCalendarUrl
} from '../utils/calendarUtils';

/**
 * AddToCalendarButton Component
 * 
 * A dropdown button that allows users to add events to their calendar
 * Supports: Google Calendar, Outlook, Apple Calendar (.ics), and generic .ics download
 * 
 * @param {Object} props
 * @param {Object} props.event - Event object with id, title, description, location, startAt, endAt
 * @param {string} props.className - Additional CSS classes for the button
 * @param {string} props.variant - Button variant: 'primary', 'secondary', 'outline' (default: 'primary')
 * @param {string} props.size - Button size: 'sm', 'md', 'lg' (default: 'md')
 */
const AddToCalendarButton = ({ 
  event, 
  className = '', 
  variant = 'primary',
  size = 'md'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdown on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  const handleGoogleCalendar = () => {
    const url = generateGoogleCalendarUrl(event);
    openCalendarUrl(url);
    setIsOpen(false);
  };

  const handleOutlookCalendar = () => {
    const url = generateOutlookCalendarUrl(event);
    openCalendarUrl(url);
    setIsOpen(false);
  };

  const handleAppleCalendar = () => {
    // Apple Calendar uses .ics files
    downloadICSFile(event);
    setIsOpen(false);
  };

  const handleDownloadICS = () => {
    downloadICSFile(event);
    setIsOpen(false);
  };

  // Variant styles
  const variantStyles = {
    primary: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200',
    outline: 'bg-transparent text-blue-600 border-2 border-blue-600 hover:bg-blue-50'
  };

  // Size styles
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2 text-base gap-2',
    lg: 'px-6 py-3 text-lg gap-2.5'
  };

  const calendarOptions = [
    {
      id: 'google',
      label: 'Google Calendar',
      icon: <FaGoogle className="text-red-500" />,
      handler: handleGoogleCalendar
    },
    {
      id: 'outlook',
      label: 'Outlook Calendar',
      icon: <FaMicrosoft className="text-blue-600" />,
      handler: handleOutlookCalendar
    },
    {
      id: 'apple',
      label: 'Apple Calendar',
      icon: <FaApple className="text-gray-800" />,
      handler: handleAppleCalendar
    },
    {
      id: 'download',
      label: 'Download .ics',
      icon: <FaDownload className="text-green-600" />,
      handler: handleDownloadICS
    }
  ];

  if (!event || !event.startAt) {
    return null;
  }

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          inline-flex items-center justify-center font-semibold rounded-xl
          transition-all duration-200 ease-in-out
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${className}
        `}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <FaCalendarPlus className={size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base'} />
        <span>Add to Calendar</span>
        <svg 
          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div 
          className="absolute z-50 mt-2 w-56 origin-top-right right-0 bg-white rounded-xl shadow-xl border border-gray-100 py-2 animate-fadeIn"
          role="menu"
          aria-orientation="vertical"
        >
          {calendarOptions.map((option) => (
            <button
              key={option.id}
              onClick={option.handler}
              className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-50 transition-colors duration-150"
              role="menuitem"
            >
              <span className="text-xl">{option.icon}</span>
              <span className="font-medium">{option.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Animation styles */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.15s ease-out;
        }
      `}</style>
    </div>
  );
};

export default AddToCalendarButton;
