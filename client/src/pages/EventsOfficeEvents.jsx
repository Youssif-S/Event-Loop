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
  FaInbox,
  FaArchive,
  FaBoxOpen,
  FaExclamationTriangle
} from "react-icons/fa";
import { getJson, API } from "../utils/api";
import NotificationBell from '../components/NotificationBell';

const API_BASE = 'http://localhost:4000/api';

// --- VISUAL HELPERS ---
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
  const [modalAction, setModalAction] = useState(null);
  const [modalComments, setModalComments] = useState("");
  const [exportingEventId, setExportingEventId] = useState(null);
  
  // Role restriction editing
  const [editAccessEvent, setEditAccessEvent] = useState(null);
  const [editingRoles, setEditingRoles] = useState([]);
  const [isSavingRoles, setIsSavingRoles] = useState(false);

  useEffect(() => { loadEvents(); }, [showArchived]);
  useEffect(() => { applyFilters(); }, [events, searchTerm, typeFilter]);

  const applyFilters = () => {
    let filtered = [...events];
    if (searchTerm) {
      const search = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(e => 
        (e.title && e.title.toLowerCase().includes(search)) ||
        (e.description && e.description.toLowerCase().includes(search)) ||
        (e.location && e.location.toLowerCase().includes(search))
      );
    }
    if (typeFilter !== "all") {
      filtered = filtered.filter((event) => event.type === typeFilter);
    }
    setFilteredEvents(filtered);
  };

  const loadEvents = async () => {
    setIsLoading(true); setError("");
    try {
      const url = showArchived 
        ? "http://localhost:4000/api/events?includeArchived=true" 
        : "http://localhost:4000/api/events";
      const result = await getJson(url);
      if (result.status === 200) {
        const loadedEvents = result.body || [];
        const eventsToShow = showArchived ? loadedEvents.filter(e => e.isArchived === true) : loadedEvents;
        setEvents(eventsToShow);
      } else { setError("Failed to load events"); }
    } catch (err) { setError(err.message); } 
    finally { setIsLoading(false); }
  };

  const isEventPast = (event) => {
    const now = new Date();
    if (event.endAt) return new Date(event.endAt) <= now;
    return new Date(event.startAt) <= now;
  };
  const canEditEvent = (event) => !isEventPast(event);
  const canDeleteEvent = (event) => !event.attendees || event.attendees.length === 0;
  const canArchiveEvent = (event) => isEventPast(event) && !event.isArchived;

  // --- ACTIONS ---
  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Delete "${eventTitle}"?`)) return;
    setDeletingEventId(eventId);
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:4000/api/events/${eventId}`, {
        method: "DELETE", headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setSuccessMessage("Event deleted successfully!");
        setEvents((prev) => prev.filter((e) => e._id !== eventId));
        setTimeout(() => setSuccessMessage(""), 3000);
      } else { setError("Failed to delete event"); }
    } catch (err) { setError(err.message); } 
    finally { setDeletingEventId(null); }
  };

  const handleArchiveEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Archive "${eventTitle}"?`)) return;
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:4000/api/events/${eventId}/archive`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        setSuccessMessage("Event archived!");
        loadEvents();
        setTimeout(() => setSuccessMessage(""), 3000);
      } else { setError("Failed to archive"); }
    } catch (err) { setError(err.message); }
  };

  const handleUnarchiveEvent = async (eventId, eventTitle) => {
    if (!window.confirm(`Unarchive "${eventTitle}"?`)) return;
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:4000/api/events/${eventId}/unarchive`, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        setSuccessMessage("Event unarchived!");
        loadEvents();
        setTimeout(() => setSuccessMessage(""), 3000);
      } else { setError("Failed to unarchive"); }
    } catch (err) { setError(err.message); }
  };

  const handleExportAttendees = async (event) => {
    if (event.type === 'conference') return alert('Not available for conferences.');
    if (!event.attendees?.length) return alert('No attendees.');
    if (!window.confirm(`Export ${event.attendees.length} attendees?`)) return;
    setExportingEventId(event._id);
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`http://localhost:4000/api/events/${event._id}/export-attendees`, {
        method: 'GET', headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${event.title}_Attendees.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSuccessMessage("Export successful!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) { setError(err.message); }
    finally { setExportingEventId(null); }
  };

  // Workshop & Access Logic
  const handleAcceptWorkshop = async (id, title) => {
    if(!window.confirm(`Accept "${title}"?`)) return;
    const token = localStorage.getItem("token");
    try {
        const res = await fetch(`http://localhost:4000/api/events/workshops/${id}/accept`, {
            method: 'PATCH', headers: { Authorization: `Bearer ${token}` }
        });
        if(res.ok) { setSuccessMessage("Workshop accepted"); loadEvents(); }
    } catch(e) { setError(e.message); }
  };
  
  const handleWorkshopAction = async () => {
      const token = localStorage.getItem("token");
      const endpoint = modalAction === 'reject' ? 'reject' : 'request-edits';
      const body = modalAction === 'reject' ? { reason: modalComments } : { comments: modalComments };
      try {
          const res = await fetch(`http://localhost:4000/api/events/workshops/${selectedWorkshop._id}/${endpoint}`, {
              method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body)
          });
          if(res.ok) { setSuccessMessage(`Action successful`); closeWorkshopModal(); loadEvents(); }
      } catch(e) { setError(e.message); }
  };

  const openWorkshopModal = (w, a) => { setSelectedWorkshop(w); setModalAction(a); setModalComments(""); };
  const closeWorkshopModal = () => { setSelectedWorkshop(null); setModalAction(null); };
  
  const openEditAccessModal = (e) => { setEditAccessEvent(e); setEditingRoles(e.allowedRoles || []); };
  const closeEditAccessModal = () => { setEditAccessEvent(null); setEditingRoles([]); setIsSavingRoles(false); };
  const handleSaveRoleRestrictions = async () => {
      setIsSavingRoles(true);
      const token = localStorage.getItem("token");
      try {
          const res = await fetch(`${API_BASE}/events/${editAccessEvent._id}`, {
              method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ allowedRoles: editingRoles.length > 0 ? editingRoles : [] })
          });
          if(res.ok) { setSuccessMessage("Access updated"); closeEditAccessModal(); loadEvents(); }
      } catch(e) { setError(e.message); } finally { setIsSavingRoles(false); }
  };

  const formatDate = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute:"2-digit" });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="loading loading-spinner loading-lg text-primary"></div></div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col relative overflow-hidden">
      
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
              Manage Events
            </h1>
            <p className="text-lg text-gray-600 font-medium">
              Oversee and control all campus event activities
            </p>
          </div>
          <div className="flex gap-3">
             <NotificationBell />
             <button
               onClick={() => navigate('/events-office/dashboard')}
               className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
             >
               <FaArrowLeft /> Back
             </button>
          </div>
        </div>

        {/* Alerts */}
        {(error || successMessage) && (
          <div className={`p-4 rounded-xl mb-6 shadow-sm font-bold ${error ? 'bg-red-50 text-red-700 border-l-4 border-red-500' : 'bg-green-50 text-green-700 border-l-4 border-green-500'}`}>
            {error || successMessage}
          </div>
        )}

        {/* Filters */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 mb-10 border border-white/20 animate-slideInUp">
          <div className="flex items-center gap-2 mb-6 text-gray-800">
            <FaFilter className="text-primary" />
            <h2 className="text-xl font-bold">Search & Filters</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="relative group">
              <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" />
              <input
                type="text"
                placeholder="Search events..."
                className="w-full pl-12 pr-4 py-4 bg-white border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all text-gray-700 shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="relative group">
              <FaFilter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 z-10 pointer-events-none" />
              <select
                className="w-full pl-12 pr-4 py-4 bg-white border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all text-gray-700 shadow-sm appearance-none cursor-pointer"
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

          <div className="mt-4 flex justify-between items-center">
             <label className="label cursor-pointer gap-2 bg-white px-4 py-2 rounded-xl border border-gray-200 shadow-sm hover:border-primary transition-colors">
                <span className="font-bold text-gray-700 text-sm">
                   {showArchived ? "📦 Viewing Archive" : "📋 Viewing Active"}
                </span>
                <input
                   type="checkbox"
                   className="toggle toggle-primary toggle-sm"
                   checked={showArchived}
                   onChange={(e) => setShowArchived(e.target.checked)}
                />
             </label>
             <div className="text-sm font-semibold text-gray-500">
               Found {filteredEvents.length} events
             </div>
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div className="bg-white/60 backdrop-blur rounded-3xl shadow-xl p-12 text-center border border-white/40">
            <FaInbox className="mx-auto text-6xl text-gray-300 mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No Events Found</h3>
            <p className="text-gray-500 mb-6">{showArchived ? "Archive is empty." : "Try creating a new event."}</p>
            {!showArchived && (
               <button onClick={() => navigate("/events/create")} className="btn btn-primary rounded-xl px-8 shadow-lg">
                  Create New Event
               </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-fadeIn">
            {filteredEvents.map((event) => {
              const isPast = isEventPast(event);
              const deletable = canDeleteEvent(event);
              const isPendingWorkshop = event.type === "workshop" && event.pendingApproval === "Pending";
              const isRejectedWorkshop = event.type === "workshop" && event.pendingApproval === "Rejected";

              return (
                <div key={event._id} className={`group bg-white rounded-2xl shadow-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full ${isPendingWorkshop ? "ring-2 ring-yellow-400" : ""}`}>
                  
                  {/* Top Strip */}
                  <div className={`h-2 ${isRejectedWorkshop ? "bg-red-500" : isPendingWorkshop ? "bg-yellow-500" : getBannerColor(event.type)}`} />

                  <div className="p-6 flex-1 flex flex-col">
                    {/* Header */}
                    <div className="flex justify-between items-start mb-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getTypeStyle(event.type)}`}>
                        {event.type}
                      </span>
                      <div className="flex gap-1">
                         {isRejectedWorkshop && <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded font-bold">Rejected</span>}
                         {isPendingWorkshop && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded font-bold animate-pulse">Pending</span>}
                         {isPast && <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded font-bold flex items-center gap-1"><FaLock size={10}/> Past</span>}
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                      {event.title}
                    </h3>
                    
                    <div className="space-y-2 text-sm text-gray-500 mb-4 mt-auto">
                      <div className="flex items-center gap-2">
                        <FaMapMarkerAlt className="text-red-400" /> <span>{event.location || "TBA"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FaClock className="text-primary/70" /> <span>{formatDate(event.startAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FaUsers className="text-blue-500" /> <span>{event.attendees?.length || 0} Attendees</span>
                      </div>
                    </div>

                    {/* Access Controls */}
                    <div className="mb-4">
                       <button onClick={() => openEditAccessModal(event)} className="w-full btn btn-xs btn-outline border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-primary font-medium rounded-lg">
                          <FaLock size={10} className="mr-1"/> {event.allowedRoles && event.allowedRoles.length > 0 ? "Restricted Access" : "Open Access"}
                       </button>
                    </div>

                    {/* Actions */}
                    {isPendingWorkshop ? (
                       <div className="mt-auto space-y-2">
                          <div className="flex gap-2">
                             <button onClick={() => handleAcceptWorkshop(event._id, event.title)} className="btn btn-sm btn-success flex-1 text-white">Accept</button>
                             <button onClick={() => openWorkshopModal(event, "reject")} className="btn btn-sm btn-error flex-1 text-white">Reject</button>
                          </div>
                          <button onClick={() => openWorkshopModal(event, "request-edits")} className="btn btn-sm btn-warning w-full text-white">Request Edits</button>
                       </div>
                    ) : (
                       /* Standard Actions Footer - NOW FLEXBOX WITH LABELS */
                       <div className="pt-4 border-t border-gray-100 mt-auto flex flex-col gap-2">
                          
                          {/* Row 1: View & Action (Archive/Delete) */}
                          <div className="flex gap-2 w-full">
                            <button 
                              onClick={() => navigate(`/events/${event._id}`)} 
                              className="btn btn-sm flex-1 bg-gray-50 text-gray-600 hover:bg-gray-100 border-0"
                            >
                              View
                            </button>
                            
                            {canArchiveEvent(event) ? (
                               <button 
                                 onClick={() => handleArchiveEvent(event._id, event.title)} 
                                 className="btn btn-sm flex-1 bg-yellow-50 text-yellow-600 hover:bg-yellow-100 border-0 flex items-center justify-center gap-1"
                               >
                                  <FaArchive /> Archive
                               </button>
                            ) : event.isArchived ? (
                               <button 
                                 onClick={() => handleUnarchiveEvent(event._id, event.title)} 
                                 className="btn btn-sm flex-1 bg-blue-50 text-blue-600 hover:bg-blue-100 border-0 flex items-center justify-center gap-1"
                               >
                                  <FaBoxOpen /> Unarchive
                               </button>
                            ) : (
                               <button 
                                  onClick={() => handleDeleteEvent(event._id, event.title)} 
                                  disabled={!deletable || deletingEventId === event._id}
                                  className="btn btn-sm flex-1 bg-red-50 text-red-600 hover:bg-red-100 border-0 disabled:opacity-50 flex items-center justify-center gap-1"
                               >
                                  {deletingEventId === event._id ? <span className="loading loading-spinner loading-xs"></span> : <><FaTrash /> Delete</>}
                               </button>
                            )}
                          </div>

                          {/* Row 2: Secondary Actions (Apps, Export) */}
                          <div className="flex gap-2 w-full">
                            {event.type === 'bazaar' && (
                               <button 
                                 onClick={() => navigate(`/events-office/bazaar/${event._id}/applications`)} 
                                 className="btn btn-sm flex-1 btn-outline btn-info h-8 min-h-0 flex items-center justify-center gap-1"
                               >
                                  <FaClipboardList /> Apps
                               </button>
                            )}
                            
                            <button 
                               onClick={() => handleExportAttendees(event)}
                               className="btn btn-sm flex-1 bg-green-50 text-green-700 hover:bg-green-100 border-0 h-8 min-h-0 flex items-center justify-center gap-1"
                               disabled={event.type === 'conference' || !event.attendees?.length}
                            >
                               <FaFileExcel /> Export
                            </button>
                          </div>
                       </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* --- MODALS (Reused Logic, Styled) --- */}
        {selectedWorkshop && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 animate-scaleIn">
              <h3 className="text-2xl font-bold mb-4 text-gray-800">
                {modalAction === "reject" ? "❌ Reject Workshop" : "✎ Request Edits"}
              </h3>
              <div className="bg-gray-50 rounded-xl p-4 mb-4 border border-gray-100">
                <p className="text-sm text-gray-500 mb-1 font-bold uppercase">Workshop</p>
                <p className="font-bold text-gray-800 text-lg">{selectedWorkshop.title}</p>
              </div>
              <textarea
                value={modalComments}
                onChange={(e) => setModalComments(e.target.value)}
                placeholder={modalAction === "reject" ? "Reason for rejection..." : "Required edits..."}
                className="w-full border-2 border-gray-200 rounded-xl p-4 mb-6 h-32 resize-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none"
              />
              <div className="flex gap-3">
                <button onClick={closeWorkshopModal} className="btn flex-1 btn-ghost rounded-xl">Cancel</button>
                <button 
                   onClick={modalAction === "reject" ? handleRejectWorkshop : handleRequestEdits}
                   className={`btn flex-1 rounded-xl border-0 text-white ${modalAction === 'reject' ? 'bg-red-500 hover:bg-red-600' : 'bg-yellow-500 hover:bg-yellow-600'}`}
                >
                   Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Access Modal (Fixed Alignment) */}
        {editAccessEvent && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 animate-scaleIn max-h-[90vh] overflow-y-auto">
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <FaLock className="text-purple-600" /> Access Restrictions
              </h3>
              
              <div className="space-y-3 mb-8">
                {['student', 'professor', 'ta', 'staff', 'vendor'].map((role) => (
                  <label key={role} className="flex items-start gap-4 p-4 border-2 border-gray-100 rounded-2xl hover:border-purple-200 cursor-pointer transition-all bg-gray-50/50">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary checkbox-lg mt-1"
                      checked={editingRoles.includes(role)}
                      onChange={(e) => {
                        if (e.target.checked) setEditingRoles([...editingRoles, role]);
                        else setEditingRoles(editingRoles.filter(r => r !== role));
                      }}
                    />
                    <div>
                      <span className="font-bold text-gray-800 uppercase tracking-wide block">{role}</span>
                      <p className="text-xs text-gray-500 mt-1">Allow access to {role}s</p>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex gap-3">
                <button onClick={closeEditAccessModal} className="btn flex-1 btn-ghost rounded-xl h-12" disabled={isSavingRoles}>Cancel</button>
                <button onClick={handleSaveRoleRestrictions} className="btn flex-1 btn-primary rounded-xl h-12" disabled={isSavingRoles}>
                   {isSavingRoles ? <span className="loading loading-spinner"></span> : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}