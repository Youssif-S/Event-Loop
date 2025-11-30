import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaTrash,
  FaEdit,
  FaArrowLeft,
  FaUsers,
  FaMapMarkerAlt,
  FaClock,
  FaSearch,
  FaFilter,
  FaClipboardList,
  FaLock,
  FaFileExcel,
} from "react-icons/fa";
import { getJson, API } from "../utils/api";
import NotificationBell from '../components/NotificationBell';

const API_BASE = 'http://localhost:4000/api';

export default function EventsOfficeEvents() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState(null);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [modalAction, setModalAction] = useState(null); // 'reject' or 'request-edits'
  const [modalComments, setModalComments] = useState("");
  const [exportingEventId, setExportingEventId] = useState(null);
  
  // Role restriction editing
  const [editAccessEvent, setEditAccessEvent] = useState(null);
  const [editingRoles, setEditingRoles] = useState([]);
  const [isSavingRoles, setIsSavingRoles] = useState(false);

  useEffect(() => {
    loadEvents();
  }, [showArchived]);

  useEffect(() => {
    applyFilters();
  }, [events, searchTerm, typeFilter]);

  const applyFilters = () => {
    let filtered = [...events];

    // Apply search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(
        (event) =>
          (event.title && event.title.toLowerCase().includes(search)) ||
          (event.description &&
            event.description.toLowerCase().includes(search)) ||
          (event.location && event.location.toLowerCase().includes(search))
      );
    }

    // Apply type filter
    if (typeFilter !== "all") {
      filtered = filtered.filter((event) => event.type === typeFilter);
    }

    setFilteredEvents(filtered);
  };

  const loadEvents = async () => {
    setIsLoading(true);
    setError("");

    try {
      const url = showArchived 
        ? "http://localhost:4000/api/events?includeArchived=true" 
        : "http://localhost:4000/api/events";
      const result = await getJson(url);

      if (result.status === 200) {
        const loadedEvents = result.body || [];
        // If showing archived, filter to only archived events
        const eventsToShow = showArchived 
          ? loadedEvents.filter(e => e.isArchived === true)
          : loadedEvents;
        setEvents(eventsToShow);
      } else {
        setError("Failed to load events");
      }
    } catch (err) {
      setError(err.message || "An error occurred while loading events");
    } finally {
      setIsLoading(false);
    }
  };

  const isEventPast = (event) => {
    const now = new Date();
    if (event.endAt) {
      return new Date(event.endAt) <= now;
    }
    return new Date(event.startAt) <= now;
  };

  const canEditEvent = (event) => {
    return !isEventPast(event);
  };

  const canDeleteEvent = (event) => {
    return !event.attendees || event.attendees.length === 0;
  };

  const canArchiveEvent = (event) => {
    return isEventPast(event) && !event.isArchived;
  };

  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${eventTitle}"?\n\nNote: You can only delete events with no registered attendees.`
      )
    ) {
      return;
    }

    setDeletingEventId(eventId);
    setError("");
    setSuccessMessage("");

    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:4000/api/events/${eventId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (response.status === 200) {
        setSuccessMessage(`Event "${eventTitle}" deleted successfully!`);
        setEvents((prevEvents) => prevEvents.filter((e) => e._id !== eventId));
        setTimeout(() => setSuccessMessage(""), 3000);
      } else if (response.status === 400) {
        setError(
          data.message || "Cannot delete event with registered attendees"
        );
      } else if (response.status === 401 || response.status === 403) {
        setError("Unauthorized. Redirecting to login...");
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setError(data.message || "Failed to delete event");
      }
    } catch (err) {
      setError("Error deleting event: " + err.message);
    } finally {
      setDeletingEventId(null);
    }
  };

  const handleArchiveEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Archive "${eventTitle}"?\n\nArchived events will be hidden from the main event list.`)) {
      return;
    }

    setError("");
    setSuccessMessage("");

    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(`http://localhost:4000/api/events/${eventId}/archive`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(`Event "${eventTitle}" archived successfully!`);
        loadEvents(); // Reload to update the list
        setTimeout(() => setSuccessMessage(""), 3000);
      } else {
        setError(data.message || "Failed to archive event");
      }
    } catch (err) {
      setError("Error archiving event: " + err.message);
    }
  };

  const handleUnarchiveEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Unarchive "${eventTitle}"?`)) {
      return;
    }

    setError("");
    setSuccessMessage("");

    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(`http://localhost:4000/api/events/${eventId}/unarchive`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(`Event "${eventTitle}" unarchived successfully!`);
        loadEvents(); // Reload to update the list
        setTimeout(() => setSuccessMessage(""), 3000);
      } else {
        setError(data.message || "Failed to unarchive event");
      }
    } catch (err) {
      setError("Error unarchiving event: " + err.message);
    }
  };

  const handleExportAttendees = async (event) => {
    // Check if conference
    if (event.type === 'conference') {
      alert('Export is not available for conferences.');
      return;
    }
    
    // Check if there are attendees
    if (!event.attendees || event.attendees.length === 0) {
      alert('No registered attendees found for this event.');
      return;
    }

    const confirmed = window.confirm(
      `Export ${event.attendees.length} registered attendee${event.attendees.length > 1 ? 's' : ''} to Excel?\n\n` +
      `Event: ${event.title}`
    );
    
    if (!confirmed) return;

    setExportingEventId(event._id);
    setError("");
    
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:4000/api/events/${event._id}/export-attendees`,
        {
          method: 'GET',
          headers: { 
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({ message: 'Failed to export attendees' }));
        setError(data.message || 'Failed to export attendees');
        return;
      }

      // Get the blob from response
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename
      const sanitizedTitle = event.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
      const date = new Date().toISOString().split('T')[0];
      const filename = `${sanitizedTitle}_Attendees_${date}.xlsx`;
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      // Clean up the URL object
      window.URL.revokeObjectURL(url);
      
      setSuccessMessage(`✅ Exported ${event.attendees.length} attendees for "${event.title}"`);
      setTimeout(() => setSuccessMessage(""), 5000);
    } catch (err) {
      console.error('Export error:', err);
      setError('An error occurred while exporting attendees. Please try again.');
    } finally {
      setExportingEventId(null);
    }
  };

  const handleAcceptWorkshop = async (workshopId, workshopTitle) => {
    if (!window.confirm(`Accept and publish workshop "${workshopTitle}"?`)) {
      return;
    }

    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:4000/api/events/workshops/${workshopId}/accept`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        setSuccessMessage(
          `Workshop "${workshopTitle}" accepted and published!`
        );
        loadEvents();
        setTimeout(() => setSuccessMessage(""), 3000);
      } else {
        const data = await response.json();
        setError(data.message || "Failed to accept workshop");
      }
    } catch (err) {
      setError("Error accepting workshop: " + err.message);
    }
  };

  const handleRejectWorkshop = async () => {
    if (!modalComments.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }

    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:4000/api/events/workshops/${selectedWorkshop._id}/reject`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ reason: modalComments }),
        }
      );

      if (response.ok) {
        setSuccessMessage(`Workshop "${selectedWorkshop.title}" rejected`);
        closeWorkshopModal();
        loadEvents();
        setTimeout(() => setSuccessMessage(""), 3000);
      } else {
        const data = await response.json();
        setError(data.message || "Failed to reject workshop");
      }
    } catch (err) {
      setError("Error rejecting workshop: " + err.message);
    }
  };

  const handleRequestEdits = async () => {
    if (!modalComments.trim()) {
      alert("Please provide comments for the edit request");
      return;
    }

    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:4000/api/events/workshops/${selectedWorkshop._id}/request-edits`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ comments: modalComments }),
        }
      );

      if (response.ok) {
        setSuccessMessage(
          `Edit request sent for workshop "${selectedWorkshop.title}"`
        );
        closeWorkshopModal();
        loadEvents();
        setTimeout(() => setSuccessMessage(""), 3000);
      } else {
        const data = await response.json();
        setError(data.message || "Failed to request edits");
      }
    } catch (err) {
      setError("Error requesting edits: " + err.message);
    }
  };

  const openWorkshopModal = (workshop, action) => {
    setSelectedWorkshop(workshop);
    setModalAction(action);
    setModalComments("");
  };

  const closeWorkshopModal = () => {
    setSelectedWorkshop(null);
    setModalAction(null);
    setModalComments("");
  };

  // Role restriction editing functions
  const openEditAccessModal = (event) => {
    setEditAccessEvent(event);
    setEditingRoles(event.allowedRoles || []);
  };

  const closeEditAccessModal = () => {
    setEditAccessEvent(null);
    setEditingRoles([]);
    setIsSavingRoles(false);
  };

  const handleSaveRoleRestrictions = async () => {
    if (!editAccessEvent) return;
    
    setIsSavingRoles(true);
    setError(''); // Clear any previous errors
    
    try {
      const token = localStorage.getItem('token');
      
      console.log('Saving role restrictions for event:', editAccessEvent._id);
      console.log('New roles:', editingRoles);
      
      const response = await fetch(`${API_BASE}/events/${editAccessEvent._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          allowedRoles: editingRoles.length > 0 ? editingRoles : []
        })
      });

      console.log('Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Success! Updated event:', data);
        
        setSuccessMessage(
          editingRoles.length > 0 
            ? `Access updated: Event restricted to ${editingRoles.map(r => r.toUpperCase()).join(', ')}` 
            : 'Access updated: Event open to all users'
        );
        closeEditAccessModal();
        await loadEvents();
        setTimeout(() => setSuccessMessage(''), 5000);
      } else {
        const data = await response.json().catch(() => ({ message: 'Unknown error' }));
        console.error('Error response:', data);
        setError(data.message || 'Failed to update access restrictions');
        setTimeout(() => setError(''), 5000);
      }
    } catch (err) {
      console.error('Exception while saving:', err);
      setError('Error updating access: ' + err.message);
      setTimeout(() => setError(''), 5000);
    } finally {
      setIsSavingRoles(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getEventTypeBadge = (type) => {
    const badges = {
      bazaar: "bg-purple-100 text-purple-700",
      trip: "bg-blue-100 text-blue-700",
      conference: "bg-indigo-100 text-indigo-700",
      workshop: "bg-green-100 text-green-700",
      seminar: "bg-yellow-100 text-yellow-700",
      other: "bg-gray-100 text-gray-700",
    };
    return badges[type] || badges.other;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-green-50">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50">
      {/* Header - White background with GREEN text */}
      <div
        style={{
          background: "#ffffff",
          boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
          borderBottom: "3px solid #10b981",
          padding: "0",
        }}
      >
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div
                style={{
                  background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                  borderRadius: "16px",
                  padding: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaCalendarAlt style={{ fontSize: "40px", color: "#ffffff" }} />
              </div>
              <div>
                <h1
                  style={{
                    fontSize: "32px",
                    fontWeight: "700",
                    color: "#059669",
                    margin: "0",
                    lineHeight: "1.2",
                    letterSpacing: "-0.5px",
                  }}
                >
                  Manage Events
                </h1>
                <p
                  style={{
                    fontSize: "16px",
                    fontWeight: "500",
                    color: "#10b981",
                    margin: "4px 0 0 0",
                    lineHeight: "1.4",
                  }}
                >
                  View and manage all campus events
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <NotificationBell />
              <button
                onClick={() => navigate("/events-office/dashboard")}
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                  border: "none",
                  boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s ease",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = "scale(1.05)";
                  e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.4)";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                  e.currentTarget.style.boxShadow = "0 2px 8px rgba(16, 185, 129, 0.3)";
                }}
                title="Back to Dashboard"
              >
                <FaArrowLeft style={{ fontSize: "24px", color: "#ffffff" }} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Alert Messages */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success shadow-lg mb-6">
            <span>{successMessage}</span>
          </div>
        )}

        {/* Info Banner */}
        <div className="bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl shadow-lg p-6 text-white mb-6">
          <div className="flex items-start gap-4">
            <div className="text-3xl">ℹ️</div>
            <div>
              <h3 className="font-bold text-lg mb-2">
                Events Office Permissions
              </h3>
              <ul className="space-y-1 text-teal-50">
                <li>
                  ✓ You can edit events that{" "}
                  <strong>haven't started yet</strong>
                </li>
                <li>
                  ✓ You can delete events with{" "}
                  <strong>no registered attendees</strong>
                </li>
                <li>✓ Past events are locked and cannot be edited</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="form-control">
              <div className="input-group">
                <span className="bg-gray-100">
                  <FaSearch className="text-gray-500" />
                </span>
                <input
                  type="text"
                  placeholder="Search events..."
                  className="input input-bordered w-full"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Type Filter */}
            <div className="form-control">
              <div className="input-group">
                <span className="bg-gray-100">
                  <FaFilter className="text-gray-500" />
                </span>
                <select
                  className="select select-bordered w-full"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="all">All Types</option>
                  <option value="bazaar">Bazaar</option>
                  <option value="trip">Trip</option>
                  <option value="conference">Conference</option>
                  <option value="workshop">Workshop</option>
                  <option value="seminar">Seminar</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-between items-center text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <span>
                Showing {filteredEvents.length} of {events.length} events
              </span>
              
              {/* Archive Toggle */}
              <div className="form-control">
                <label className="label cursor-pointer gap-2">
                  <span className="label-text font-semibold">
                    {showArchived ? "📦 Archived Events" : "📋 Active Events"}
                  </span>
                  <input
                    type="checkbox"
                    className="toggle toggle-warning"
                    checked={showArchived}
                    onChange={(e) => setShowArchived(e.target.checked)}
                  />
                </label>
              </div>
            </div>
            
            <button
              onClick={() => {
                setSearchTerm("");
                setTypeFilter("all");
              }}
              className="btn btn-sm btn-ghost"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow">
            <FaCalendarAlt className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              {showArchived ? "No Archived Events" : "No Events Found"}
            </h3>
            <p className="text-gray-500 mb-6">
              {showArchived 
                ? "You haven't archived any events yet. Archive past events to keep your list organized."
                : (searchTerm || typeFilter !== "all"
                    ? "Try adjusting your filters"
                    : "Get started by creating a new event")}
            </p>
            {!showArchived && (
              <button
                onClick={() => navigate("/events/create")}
                className="btn btn-primary"
              >
                Create New Event
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              const isPast = isEventPast(event);
              const editable = canEditEvent(event) && event.type !== "workshop"; // Don't allow editing workshops
              const deletable = canDeleteEvent(event);
              const isPendingWorkshop =
                event.type === "workshop" &&
                event.pendingApproval === "Pending";
              const isRejectedWorkshop =
                event.type === "workshop" &&
                event.pendingApproval === "Rejected";

              return (
                <div
                  key={event._id}
                  className={`bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden flex flex-col ${
                    isPendingWorkshop ? "ring-4 ring-yellow-400" : ""
                  } ${isRejectedWorkshop ? "opacity-100" : ""}`}
                >
                  {/* Event Header */}
                  <div
                    className={`p-4 ${
                      isRejectedWorkshop
                        ? "bg-gradient-to-r from-red-700 to-red-400"
                        : isPast
                        ? "bg-gray-200"
                        : isPendingWorkshop
                        ? "bg-gradient-to-r from-orange-400 to-yellow-400"
                        : "bg-gradient-to-r from-teal-500 to-green-500"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${getEventTypeBadge(
                          event.type
                        )}`}
                      >
                        {event.type}
                      </span>
                      <div className="flex gap-2">
                        {event.allowedRoles && event.allowedRoles.length > 0 && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-700 flex items-center gap-1">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                            {event.allowedRoles.join(', ')}
                          </span>
                        )}
                        {isRejectedWorkshop && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-600 text-white">
                            ❌ Rejected
                          </span>
                        )}
                        {isPendingWorkshop && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-600 text-white animate-pulse">
                            ⚠️ Pending Approval
                          </span>
                        )}
                        {isPast && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-gray-400 text-white flex items-center gap-1">
                            <FaLock /> Past
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Event Body */}
                  <div className="p-6 flex flex-col justify-between h-full">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                        {event.title}
                      </h3>

                      {event.description && (
                        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                          {event.description}
                        </p>
                      )}

                      <div className="space-y-2 mb-4">
                        {event.location && (
                          <div className="flex items-center text-sm text-gray-500">
                            <FaMapMarkerAlt className="mr-2 text-teal-500" />
                            {event.location}
                          </div>
                        )}

                        <div className="flex items-center text-sm text-gray-500">
                          <FaClock className="mr-2 text-teal-500" />
                          {formatDate(event.startAt)}
                        </div>

                        {event.attendees && (
                          <div className="flex items-center text-sm text-gray-500">
                            <FaUsers className="mr-2 text-teal-500" />
                            {event.type === "trip" && event.capacity ? (
                              <span>
                                {event.attendees.length}/{event.capacity} spots
                                filled
                                {event.attendees.length >= event.capacity && (
                                  <span className="ml-2 badge badge-error badge-sm">
                                    FULL
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span>
                                {event.attendees.length}{" "}
                                {event.attendees.length === 1
                                  ? "attendee"
                                  : "attendees"}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Workshop-specific info */}
                      {event.type === "workshop" && event.createdBy && (
                        <div className="flex items-center text-sm text-gray-500">
                          <span className="mr-2">👨‍🏫</span>
                          Created by:{" "}
                          {typeof event.createdBy === "object"
                            ? `${event.createdBy.firstName || ""} ${
                                event.createdBy.lastName || ""
                              }`.trim() || event.createdBy.email
                            : "Professor"}
                        </div>
                      )}

                      {/* Role Restrictions Display */}
                      {event.allowedRoles && event.allowedRoles.length > 0 && (
                        <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                <span className="text-xs font-semibold text-purple-900 uppercase">Restricted Access</span>
                              </div>
                              <p className="text-xs text-purple-700">
                                Only visible to: <span className="font-semibold">{event.allowedRoles.map(r => r.toUpperCase()).join(', ')}</span>
                              </p>
                            </div>
                            <button
                              onClick={() => openEditAccessModal(event)}
                              className="btn btn-xs btn-outline btn-primary"
                              title="Edit access restrictions"
                            >
                              <FaEdit className="mr-1" /> Edit
                            </button>
                          </div>
                        </div>
                      )}
                      {!event.allowedRoles || event.allowedRoles.length === 0 ? (
                        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                                </svg>
                                <span className="text-xs font-semibold text-blue-900 uppercase">Open Access</span>
                              </div>
                              <p className="text-xs text-blue-700">
                                Visible to all users
                              </p>
                            </div>
                            <button
                              onClick={() => openEditAccessModal(event)}
                              className="btn btn-xs btn-outline btn-primary"
                              title="Add access restrictions"
                            >
                              <FaEdit className="mr-1" /> Restrict
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    {/* Actions - Different for Pending Workshops */}
                    <div className="mt-4">
                      {isRejectedWorkshop ? (
                        <div className="bg-red-50 border-2 border-red-400 rounded-lg p-4">
                          <p className="text-sm font-semibold text-red-800 mb-2">
                            ❌ Workshop Rejected
                          </p>
                          <p className="text-xs text-red-700 mb-3">
                            This workshop has been rejected. The professor has
                            been notified.
                          </p>
                          {event.editRequests &&
                            event.editRequests.length > 0 && (
                              <div className="bg-white rounded p-2 mb-3">
                                <p className="text-xs font-semibold text-gray-700">
                                  Rejection Reason:
                                </p>
                                <p className="text-xs text-gray-600 mt-1">
                                  {
                                    event.editRequests[
                                      event.editRequests.length - 1
                                    ].comments
                                  }
                                </p>
                              </div>
                            )}
                          <button
                            onClick={() =>
                              handleDeleteEvent(event._id, event.title)
                            }
                            disabled={deletingEventId === event._id}
                            className="btn btn-sm btn-outline btn-error w-full"
                          >
                            {deletingEventId === event._id ? (
                              <span className="loading loading-spinner loading-sm"></span>
                            ) : (
                              <>
                                <FaTrash className="mr-1" /> Delete Workshop
                              </>
                            )}
                          </button>
                        </div>
                      ) : isPendingWorkshop ? (
                        <div className="space-y-2">
                          <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-3 mb-3">
                            <p className="text-sm font-semibold text-yellow-800 mb-1">
                              🔔 Workshop Approval Required
                            </p>
                            <p className="text-xs text-yellow-700">
                              Review and approve/reject this workshop submission
                            </p>
                          </div>

                          {/* Check if event has passed */}
                          {isPast ? (
                            <div className="bg-red-50 border-2 border-red-400 rounded-lg p-3">
                              <p className="text-sm font-semibold text-red-800 mb-1">
                                ⚠️ Event Has Passed
                              </p>
                              <p className="text-xs text-red-700">
                                Cannot approve past events. Consider rejecting
                                or requesting edits for a new date.
                              </p>
                              <button
                                onClick={() =>
                                  openWorkshopModal(event, "reject")
                                }
                                className="btn btn-sm btn-error w-full mt-2"
                              >
                                ✗ Reject Workshop
                              </button>
                            </div>
                          ) : (
                            /* Show Accept/Reject side by side for future events */
                            <div className="space-y-2">
                              <div className="flex gap-2">
                                <button
                                  onClick={() =>
                                    handleAcceptWorkshop(event._id, event.title)
                                  }
                                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
                                >
                                  ✓ Accept
                                </button>
                                <button
                                  onClick={() =>
                                    openWorkshopModal(event, "reject")
                                  }
                                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition"
                                >
                                  ✗ Reject
                                </button>
                              </div>
                              <button
                                onClick={() =>
                                  openWorkshopModal(event, "request-edits")
                                }
                                className="w-full px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg transition"
                              >
                                ✎ Request Edits
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Regular event actions */
                        <div>
                          <div className="flex gap-2 mt-4">
                            {/* View Details Button */}
                            <button
                              onClick={() => navigate(`/events/${event._id}`)}
                              className="btn btn-sm btn-primary flex-1"
                            >
                              <FaCalendarAlt className="mr-1" /> View Details
                            </button>

                            <button
                              onClick={() =>
                                handleDeleteEvent(event._id, event.title)
                              }
                              disabled={
                                deletingEventId === event._id || !deletable
                              }
                              className={`btn btn-sm flex-1 ${
                                deletable
                                  ? "btn-outline btn-error"
                                  : "btn-disabled"
                              }`}
                              title={
                                deletable
                                  ? "Delete event"
                                  : "Cannot delete events with attendees"
                              }
                            >
                              {deletingEventId === event._id ? (
                                <span className="loading loading-spinner loading-sm"></span>
                              ) : (
                                <>
                                  <FaTrash className="mr-1" /> Delete
                                </>
                              )}
                            </button>
                          </div>

                          {/* Archive button for past events */}
                          {canArchiveEvent(event) && (
                            <button
                              onClick={() =>
                                handleArchiveEvent(event._id, event.title)
                              }
                              className="btn btn-sm btn-outline btn-warning w-full mt-2"
                            >
                              📦 Archive Event
                            </button>
                          )}
                          
                          {/* Unarchive button for archived events */}
                          {event.isArchived && (
                            <button
                              onClick={() =>
                                handleUnarchiveEvent(event._id, event.title)
                              }
                              className="btn btn-sm btn-outline btn-info w-full mt-2"
                            >
                              📤 Unarchive Event
                            </button>
                          )}

                          {/* Bazaar Applications Link */}
                          {event.type === "bazaar" && (
                            <button
                              onClick={() =>
                                navigate(
                                  `/events-office/bazaar/${event._id}/applications`
                                )
                              }
                              className="btn btn-sm btn-outline btn-info w-full mt-2"
                            >
                              <FaClipboardList className="mr-1" /> View
                              Applications
                            </button>
                          )}

                          {/* Warning messages */}
                          {!deletable &&
                            event.attendees &&
                            event.attendees.length > 0 && (
                              <p className="text-xs text-orange-600 mt-2 text-center">
                                ⚠️ Has {event.attendees.length} attendee(s) -
                                Cannot delete
                              </p>
                            )}
                          {isPast && event.type !== "workshop" && (
                            <p className="text-xs text-gray-500 mt-2 text-center">
                              🔒 Event has started - Cannot edit
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-gray-900">
              {events.length}
            </div>
            <div className="text-gray-600">Total Events</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-teal-600">
              {events.filter((e) => new Date(e.startAt) > new Date()).length}
            </div>
            <div className="text-gray-600">Upcoming Events</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl font-bold text-gray-600">
              {events.filter((e) => new Date(e.startAt) <= new Date()).length}
            </div>
            <div className="text-gray-600">Past Events</div>
          </div>
        </div>
        {/* Workshop Action Modal */}
        {selectedWorkshop && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <h3 className="text-2xl font-bold mb-4">
                {modalAction === "reject"
                  ? "❌ Reject Workshop"
                  : "✎ Request Edits"}
              </h3>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="text-sm text-gray-600 mb-1">Workshop:</p>
                <p className="font-semibold text-gray-900">
                  {selectedWorkshop.title}
                </p>
              </div>

              <textarea
                value={modalComments}
                onChange={(e) => setModalComments(e.target.value)}
                placeholder={
                  modalAction === "reject"
                    ? "Provide a clear reason for rejection..."
                    : "Specify what needs to be edited..."
                }
                className="w-full border-2 border-gray-300 rounded-lg p-3 mb-4 h-32 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />

              <div className="flex gap-3">
                <button
                  onClick={
                    modalAction === "reject"
                      ? handleRejectWorkshop
                      : handleRequestEdits
                  }
                  className={`flex-1 px-4 py-2 rounded-lg text-white font-semibold transition ${
                    modalAction === "reject"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-yellow-600 hover:bg-yellow-700"
                  }`}
                >
                  {modalAction === "reject"
                    ? "Confirm Rejection"
                    : "Send Edit Request"}
                </button>
                <button
                  onClick={closeWorkshopModal}
                  className="flex-1 px-4 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 font-semibold transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Access Modal */}
        {editAccessEvent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Edit Access Restrictions
              </h3>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="text-sm text-gray-600 mb-1">Event:</p>
                <p className="font-semibold text-gray-900">
                  {editAccessEvent.title}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Type: <span className="font-medium">{editAccessEvent.type}</span>
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Who can see and register for this event?
                </label>
                <div className="text-xs text-gray-600 mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
                  💡 <strong>Tip:</strong> Leave all unchecked for open access to everyone. 
                  Admin and Event Office always have access regardless of restrictions.
                </div>
                
                <div className="space-y-3">
                  {['student', 'professor', 'ta', 'staff', 'vendor'].map((role) => (
                    <label key={role} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-primary"
                        checked={editingRoles.includes(role)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEditingRoles([...editingRoles, role]);
                          } else {
                            setEditingRoles(editingRoles.filter(r => r !== role));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <span className="font-medium text-gray-900 uppercase text-sm">{role}</span>
                        <p className="text-xs text-gray-500">
                          {role === 'student' && 'University students'}
                          {role === 'professor' && 'Faculty members'}
                          {role === 'ta' && 'Teaching assistants'}
                          {role === 'staff' && 'University staff'}
                          {role === 'vendor' && 'External vendors'}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>

                {editingRoles.length > 0 && (
                  <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="text-sm font-semibold text-purple-900">Restricted Access</p>
                        <p className="text-xs text-purple-700 mt-1">
                          Only users with roles: <span className="font-bold">{editingRoles.map(r => r.toUpperCase()).join(', ')}</span> will be able to see and register for this event.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                
                {editingRoles.length === 0 && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                      </svg>
                      <div>
                        <p className="text-sm font-semibold text-blue-900">Open Access</p>
                        <p className="text-xs text-blue-700 mt-1">
                          All users will be able to see and register for this event.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleSaveRoleRestrictions}
                  disabled={isSavingRoles}
                  className="flex-1 px-4 py-3 bg-primary hover:bg-primary-focus text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingRoles ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="loading loading-spinner loading-sm"></span>
                      Saving...
                    </span>
                  ) : (
                    "Save Changes"
                  )}
                </button>
                <button
                  onClick={closeEditAccessModal}
                  disabled={isSavingRoles}
                  className="flex-1 px-4 py-3 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 font-semibold transition disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
