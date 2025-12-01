import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaStore, FaBuilding, FaGift, 
  FaClock, FaCheckCircle, FaTimesCircle, FaTrash, 
  FaCreditCard, FaMapMarkerAlt, FaUsers, FaCalendarAlt
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorApplications() {
  const navigate = useNavigate();
  
  const [bazaarApplications, setBazaarApplications] = useState({ pending: [], approved: [], rejected: [] });
  const [platformApplications, setPlatformApplications] = useState({ pending: [], approved: [], rejected: [] });
  const [loyaltyApplications, setLoyaltyApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('bazaar');

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');

    try {
      const token = getToken();
      
      const [bazaarResponse, platformResponse, loyaltyResponse] = await Promise.all([
        fetch(`${API_BASE}/bazaars/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/platform-booth/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/loyalty-program/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (bazaarResponse.status === 401 || platformResponse.status === 401 || loyaltyResponse.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (bazaarResponse.ok) {
        const bazaarData = await bazaarResponse.json().catch(() => ({}));
        setBazaarApplications(bazaarData && typeof bazaarData === 'object' ? bazaarData : { pending: [], approved: [], rejected: [] });
      }

      if (platformResponse.ok) {
        const platformData = await platformResponse.json().catch(() => ({}));
        if (Array.isArray(platformData)) {
          setPlatformApplications({ pending: platformData, approved: [], rejected: [] });
        } else if (platformData && typeof platformData === 'object') {
          setPlatformApplications({
            pending: platformData.pending || [],
            approved: platformData.approved || [],
            rejected: platformData.rejected || []
          });
        } else {
          setPlatformApplications({ pending: [], approved: [], rejected: [] });
        }
      }

      if (loyaltyResponse.ok) {
        const loyaltyData = await loyaltyResponse.json();
        setLoyaltyApplications(loyaltyData.applications || []);
      }
    } catch (err) {
      console.error('[VendorApplications] fetch error', err);
      setError(err.message || 'Failed to fetch applications');
    } finally {
      setLoading(false);
    }
  };

  const cancelApplication = async (type, applicationId) => {
    if (!window.confirm('Are you sure you want to cancel this application?')) return;

    try {
      const token = getToken();
      const endpoint = type === 'bazaar' 
        ? `${API_BASE}/bazaars/applications/${applicationId}`
        : `${API_BASE}/platform-booth/applications/${applicationId}`;

      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchApplications();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to cancel application');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const ApplicationCard = ({ title, subTitle, status, children, footer, type }) => (
    <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      <div className={`p-6 ${
        status === 'approved' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
        status === 'rejected' ? 'bg-gradient-to-r from-red-500 to-rose-600' :
        'bg-gradient-to-r from-yellow-400 to-orange-500'
      } text-white`}>
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                {type === 'bazaar' ? <><FaStore /> Bazaar</> : type === 'platform' ? <><FaBuilding /> Platform</> : <><FaGift /> Loyalty</>}
              </span>
            </div>
            <h3 className="text-xl font-bold leading-tight">{title}</h3>
            {subTitle && <p className="text-white/80 text-sm mt-1">{subTitle}</p>}
          </div>
          <div className="bg-white text-gray-800 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1 shadow-sm">
            {status === 'approved' ? <FaCheckCircle className="text-green-500" /> : status === 'rejected' ? <FaTimesCircle className="text-red-500" /> : <FaClock className="text-yellow-500" />}
            {status}
          </div>
        </div>
      </div>
      
      <div className="p-6">
        {children}
        
        {footer && <div className="mt-6 pt-4 border-t border-gray-100">{footer}</div>}
      </div>
    </div>
  );

  const renderBazaarApplications = (applications, status) => {
    if (applications.length === 0) return <div className="text-center py-12 text-gray-400 italic bg-white/50 rounded-3xl border border-white/50">No {status} applications</div>;

    return applications.map((app) => (
      <ApplicationCard
        key={app._id}
        type="bazaar"
        title={app.bazaarId?.title || 'Bazaar Application'}
        subTitle={app.bazaarId?.description}
        status={app.status}
        footer={
          <>
            {app.status === 'pending' && (
              <button
                onClick={() => cancelApplication('bazaar', app._id)}
                className="btn btn-error btn-outline btn-sm w-full"
              >
                <FaTrash className="mr-2" /> Cancel Application
              </button>
            )}
            <div className="text-xs text-gray-400 mt-2 text-center">Applied: {new Date(app.appliedAt).toLocaleDateString()}</div>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Date</p>
            <p className="font-semibold text-gray-800 flex items-center gap-2"><FaCalendarAlt className="text-emerald-500" /> {app.bazaarId?.startAt ? new Date(app.bazaarId.startAt).toLocaleDateString() : 'TBA'}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Location</p>
            <p className="font-semibold text-gray-800 flex items-center gap-2"><FaMapMarkerAlt className="text-red-500" /> {app.bazaarId?.location || 'TBA'}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Booth</p>
            <p className="font-semibold text-gray-800">{app.boothSize}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Attendees</p>
            <p className="font-semibold text-gray-800 flex items-center gap-2"><FaUsers className="text-teal-500" /> {app.attendees?.length || 0}</p>
          </div>
        </div>

        {app.status === 'approved' && (
          <div className={`p-4 rounded-xl mb-4 ${app.paymentStatus === 'paid' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <div className="flex items-center gap-3">
              {app.paymentStatus === 'paid' ? (
                <FaCheckCircle className="text-green-500 text-xl" />
              ) : (
                <FaCreditCard className="text-red-500 text-xl" />
              )}
              <div className="flex-1">
                <h4 className={`font-bold ${app.paymentStatus === 'paid' ? 'text-green-800' : 'text-red-800'}`}>
                  {app.paymentStatus === 'paid' ? 'Payment Confirmed' : 'Payment Required'}
                </h4>
                {app.paymentStatus !== 'paid' && (
                  <p className="text-xs text-red-600 mt-1">Amount: {app.paymentAmount} EGP</p>
                )}
              </div>
              {app.paymentStatus !== 'paid' && (
                <button 
                  onClick={() => navigate('/vendor/payments')}
                  className="btn btn-sm btn-error text-white"
                >
                  Pay Now
                </button>
              )}
            </div>
          </div>
        )}

        {app.status === 'rejected' && app.rejectionReason && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
            <p className="text-xs font-bold text-red-500 uppercase mb-1">Reason for Rejection</p>
            <p className="text-sm text-red-700">{app.rejectionReason}</p>
          </div>
        )}
      </ApplicationCard>
    ));
  };

  const renderPlatformApplications = (applications, status) => {
    if (!Array.isArray(applications) || applications.length === 0) return <div className="text-center py-12 text-gray-400 italic bg-white/50 rounded-3xl border border-white/50">No {status} applications</div>;

    return applications.map((app) => (
      <ApplicationCard
        key={app._id}
        type="platform"
        title="Platform Booth"
        subTitle="Campus Setup Request"
        status={app.status}
        footer={
          <>
            {app.status === 'pending' && (
              <button
                onClick={() => cancelApplication('platform', app._id)}
                className="btn btn-error btn-outline btn-sm w-full"
              >
                <FaTrash className="mr-2" /> Cancel Application
              </button>
            )}
            <div className="text-xs text-gray-400 mt-2 text-center">Applied: {new Date(app.appliedAt).toLocaleDateString()}</div>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Duration</p>
            <p className="font-semibold text-gray-800">{app.duration ? `${app.duration} week${app.duration > 1 ? 's' : ''}` : 'N/A'}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Location</p>
            <p className="font-semibold text-gray-800 flex items-center gap-2"><FaMapMarkerAlt className="text-red-500" /> {typeof app.location === 'string' ? app.location : (app.location?.area || 'TBA')}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Booth</p>
            <p className="font-semibold text-gray-800">{app.boothSize}</p>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl">
            <p className="text-xs font-bold text-gray-500 uppercase mb-1">Attendees</p>
            <p className="font-semibold text-gray-800 flex items-center gap-2"><FaUsers className="text-teal-500" /> {Array.isArray(app.attendees) ? app.attendees.length : 0}</p>
          </div>
        </div>

        {app.status === 'approved' && (
          <div className={`p-4 rounded-xl mb-4 ${app.paymentStatus === 'paid' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            <div className="flex items-center gap-3">
              {app.paymentStatus === 'paid' ? (
                <FaCheckCircle className="text-green-500 text-xl" />
              ) : (
                <FaCreditCard className="text-red-500 text-xl" />
              )}
              <div className="flex-1">
                <h4 className={`font-bold ${app.paymentStatus === 'paid' ? 'text-green-800' : 'text-red-800'}`}>
                  {app.paymentStatus === 'paid' ? 'Payment Confirmed' : 'Payment Required'}
                </h4>
                {app.paymentStatus !== 'paid' && (
                  <p className="text-xs text-red-600 mt-1">Amount: {app.paymentAmount} EGP</p>
                )}
              </div>
              {app.paymentStatus !== 'paid' && (
                <button 
                  onClick={() => navigate('/vendor/payments')}
                  className="btn btn-sm btn-error text-white"
                >
                  Pay Now
                </button>
              )}
            </div>
          </div>
        )}

        {app.status === 'rejected' && app.rejectionReason && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
            <p className="text-xs font-bold text-red-500 uppercase mb-1">Reason for Rejection</p>
            <p className="text-sm text-red-700">{app.rejectionReason}</p>
          </div>
        )}
      </ApplicationCard>
    ));
  };

  const renderLoyaltyApplications = (applications, status) => {
    const filtered = applications.filter(app => app.status === status);
    
    if (filtered.length === 0) return <div className="text-center py-12 text-gray-400 italic bg-white/50 rounded-3xl border border-white/50">No {status} applications</div>;

    return filtered.map((app) => (
      <ApplicationCard
        key={app._id}
        type="loyalty"
        title="GUC Loyalty Program"
        subTitle={`Submitted: ${new Date(app.createdAt).toLocaleDateString()}`}
        status={app.status}
      >
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-center">
            <p className="text-xs font-bold text-emerald-400 uppercase mb-1">Discount</p>
            <p className="text-3xl font-black text-emerald-600">{app.discountRate}%</p>
          </div>
          <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 text-center">
            <p className="text-xs font-bold text-orange-400 uppercase mb-1">Code</p>
            <p className="text-xl font-mono font-bold text-orange-600">{app.promoCode}</p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 mb-4 text-sm text-gray-600 italic border border-gray-100">
          "{app.termsAndConditions}"
        </div>

        {app.status === 'rejected' && app.rejectionReason && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
            <p className="text-xs font-bold text-red-500 uppercase mb-1">Reason for Rejection</p>
            <p className="text-sm text-red-700">{app.rejectionReason}</p>
          </div>
        )}
      </ApplicationCard>
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 flex flex-col relative overflow-hidden">
      
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600 pb-2">
              My Applications
            </h1>
            <p className="text-lg text-gray-600 font-medium">
              Track the status of your bazaar, booth, and loyalty submissions
            </p>
          </div>
          <button 
            onClick={() => navigate('/vendor/dashboard')} 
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

        {/* Tabs */}
        <div className="flex justify-center mb-8 animate-slideInUp">
           <div className="bg-white/50 backdrop-blur p-1.5 rounded-2xl border border-white/60 shadow-sm inline-flex flex-wrap justify-center gap-1">
              {[
                { id: 'bazaar', label: 'Bazaar Applications', count: bazaarApplications.pending.length + bazaarApplications.approved.length + bazaarApplications.rejected.length, icon: FaStore },
                { id: 'platform', label: 'Platform Booths', count: platformApplications.pending.length + platformApplications.approved.length + platformApplications.rejected.length, icon: FaBuilding },
                { id: 'loyalty', label: 'Loyalty Programs', count: loyaltyApplications.length, icon: FaGift }
              ].map(tab => (
                <button 
                   key={tab.id}
                   onClick={() => setActiveTab(tab.id)}
                   className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 text-sm md:text-base ${
                     activeTab === tab.id 
                     ? 'bg-white text-teal-600 shadow-md scale-105' 
                     : 'text-gray-500 hover:text-teal-500 hover:bg-white/50'
                   }`}
                >
                   <tab.icon /> {tab.label} <span className="bg-teal-100 text-teal-600 px-2 py-0.5 rounded-full text-xs ml-1">{tab.count}</span>
                </button>
              ))}
           </div>
        </div>

        {/* Content */}
        <div className="animate-fadeIn">
          {activeTab === 'bazaar' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {renderBazaarApplications(bazaarApplications.pending, 'pending')}
                {renderBazaarApplications(bazaarApplications.approved, 'approved')}
                {renderBazaarApplications(bazaarApplications.rejected, 'rejected')}
              </div>
            </div>
          )}

          {activeTab === 'platform' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {renderPlatformApplications(platformApplications.pending, 'pending')}
              {renderPlatformApplications(platformApplications.approved, 'approved')}
              {renderPlatformApplications(platformApplications.rejected, 'rejected')}
            </div>
          )}

          {activeTab === 'loyalty' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {renderLoyaltyApplications(loyaltyApplications, 'pending')}
              {renderLoyaltyApplications(loyaltyApplications.filter(a => a.status === 'approved'), 'approved')}
              {renderLoyaltyApplications(loyaltyApplications.filter(a => a.status === 'rejected'), 'rejected')}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}