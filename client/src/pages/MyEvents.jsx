import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCertificate, 
  FaArrowLeft, 
  FaCalendarAlt, 
  FaMapMarkerAlt, 
  FaInbox, 
  FaCheckCircle 
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// --- VISUAL HELPERS (Copied from EventCard logic to match style) ---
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

// --- INTERNAL CARD COMPONENT ---
// Replicates EventCard.jsx visuals but preserves MyEvents logic (Certificate vs Favorite)
const MyEventCard = ({ item, isPast, navigate, handleRequestCertificate, requestingCert }) => {
  const eventId = item._id || item.id;
  const eventEnd = item.endAt ? new Date(item.endAt) : new Date(item.startAt);
  const hasEnded = eventEnd < new Date();
  const isWorkshop = item.type === 'workshop';
  const canGetCertificate = isPast && isWorkshop && hasEnded;

  const formatDate = (date) => new Date(date).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric"
  });

  const formatTime = (date) => new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit"
  });

  return (
    <div 
      className="group bg-white rounded-2xl shadow-md hover:shadow-xl transform hover:-translate-y-1 border border-gray-200 transition-all duration-300 overflow-hidden flex flex-col h-full"
    >
      {/* Top Banner based on Type */}
      <div className={`h-2 ${getBannerColor(item.type)}`} />
      
      <div className="p-6 flex-1 flex flex-col">
        
        {/* Header: Type Badge & Status */}
        <div className="flex justify-between items-start mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${getTypeStyle(item.type)}`}>
            {item.type || 'Event'}
          </span>
          {canGetCertificate && (
             <span className="flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md border border-green-100">
                <FaCheckCircle size={10} /> Cert. Ready
             </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-primary transition-colors">
          {item.title}
        </h3>
        
        {/* Info Rows */}
        <div className="space-y-2 text-sm text-gray-500 mt-auto mb-6">
          <div className="flex items-center gap-2">
            <FaCalendarAlt className="text-primary opacity-75" />
            <span className="font-medium text-gray-700">
              {formatDate(item.startAt)} • {formatTime(item.startAt)}
            </span>
          </div>
          
          {item.location && (
            <div className="flex items-center gap-2">
              <FaMapMarkerAlt className="text-red-400" />
              <span>{item.location}</span>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="flex gap-3 pt-4 border-t border-gray-100 mt-auto">
          <button 
            className="btn btn-sm flex-grow bg-white border border-gray-200 text-gray-700 hover:border-primary hover:text-primary hover:bg-white shadow-sm h-10 rounded-xl font-semibold" 
            onClick={() => navigate(`/events/${eventId}`)}
          >
            View Details
          </button>
          
          {canGetCertificate && (
            <button
              className="btn btn-sm bg-green-600 hover:bg-green-700 text-white border-none h-10 rounded-xl shadow-md hover:shadow-lg flex items-center gap-2 px-4"
              onClick={() => handleRequestCertificate(eventId, item.title)}
              disabled={requestingCert[eventId]}
            >
              {requestingCert[eventId] ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                <FaCertificate />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default function MyEvents() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [requestingCert, setRequestingCert] = useState({});

  const token = localStorage.getItem('token') || sessionStorage.getItem('token');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
        if (userStr) {
          try { setEmail(JSON.parse(userStr)?.email || ''); } catch {}
        }
        const res = await fetch('http://localhost:4000/api/events/my-registrations', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.message || 'Failed to load your events');
        }
        const data = await res.json();
        setUpcoming(data.upcoming || []);
        setPast(data.past || []);
      } catch (e) {
        setError(e.message || 'Failed to load your events');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleRequestCertificate = async (eventId, eventTitle) => {
    const confirmed = window.confirm(
      `Request Certificate of Attendance for "${eventTitle}"?\n\n` +
      'The certificate will be sent to your email address.'
    );
    
    if (!confirmed) return;

    setRequestingCert(prev => ({ ...prev, [eventId]: true }));
    
    try {
      const res = await fetch(`${API_BASE}/events/${eventId}/request-certificate`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      
      if (res.ok) {
        alert(`✅ Certificate sent successfully!\n\nYour Certificate of Attendance has been sent to ${data.email}.\n\nPlease check your email inbox (and spam folder if needed).`);
      } else {
        alert(data.message || 'Failed to request certificate');
      }
    } catch (err) {
      alert('Error requesting certificate: ' + err.message);
    } finally {
      setRequestingCert(prev => ({ ...prev, [eventId]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-20">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4 animate-fadeIn">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
              My Registrations
            </h1>
            <p className="text-lg text-gray-600 font-medium">
              {email ? `Registered events for ${email}` : 'View and manage your registered events'}
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake text-red-700 font-medium">
             {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="loading loading-spinner loading-lg text-primary mb-4"></div>
            <p className="text-gray-500 font-medium">Loading your schedule...</p>
          </div>
        ) : (
          <div className="space-y-12 animate-slideInUp">
            
            {/* Upcoming Section */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                 <h2 className="text-2xl font-bold text-gray-900">Upcoming Events</h2>
                 <span className="px-3 py-1 bg-primary text-white rounded-full text-sm font-bold shadow-sm">
                    {upcoming.length}
                 </span>
              </div>
              
              {upcoming.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {upcoming.map((item) => (
                    <MyEventCard 
                      key={item._id || item.id} 
                      item={item} 
                      isPast={false} 
                      navigate={navigate} 
                      handleRequestCertificate={handleRequestCertificate} 
                      requestingCert={requestingCert} 
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white/60 backdrop-blur rounded-2xl p-8 text-center border border-white/50">
                   <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                      <FaInbox size={24} />
                   </div>
                   <p className="text-gray-500">No upcoming events registered.</p>
                   <button onClick={() => navigate('/events/browse')} className="btn btn-link text-primary no-underline hover:underline">
                      Browse Events
                   </button>
                </div>
              )}
            </section>

            {/* Past Section */}
            <section>
              <div className="flex items-center gap-3 mb-6 border-t border-gray-200 pt-8">
                 <h2 className="text-2xl font-bold text-gray-500">Past Events</h2>
                 <span className="px-3 py-1 bg-gray-200 text-gray-600 rounded-full text-sm font-bold">
                    {past.length}
                 </span>
              </div>
              
              {past.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 opacity-90 hover:opacity-100 transition-opacity">
                  {past.map((item) => (
                    <MyEventCard 
                      key={item._id || item.id} 
                      item={item} 
                      isPast={true} 
                      navigate={navigate} 
                      handleRequestCertificate={handleRequestCertificate} 
                      requestingCert={requestingCert} 
                    />
                  ))}
                </div>
              ) : (
                <div className="text-gray-400 text-center italic py-8">No past events found.</div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}