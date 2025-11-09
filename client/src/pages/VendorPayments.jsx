import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaDollarSign, FaClock, FaCheckCircle, FaTimesCircle, FaCreditCard } from 'react-icons/fa';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

export default function VendorPayments() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState({ unpaid: [], paid: [], expired: [] });
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      
      const [bazaarRes, platformRes] = await Promise.all([
        fetch(`${API_BASE}/bazaars/applications/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_BASE}/platform-booth/applications/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      let allApps = [];

      if (bazaarRes.ok) {
        const bazaarData = await bazaarRes.json();
        allApps = [...allApps, ...(bazaarData.approved || []).map(app => ({ ...app, type: 'bazaar' }))];
      }

      if (platformRes.ok) {
        const platformData = await platformRes.json();
        allApps = [...allApps, ...(platformData.approved || []).map(app => ({ ...app, type: 'platform' }))];
      }

      const now = new Date();
      const categorized = {
        unpaid: allApps.filter(app => 
          app.paymentStatus === 'unpaid' && 
          app.paymentDeadline && 
          new Date(app.paymentDeadline) > now
        ),
        paid: allApps.filter(app => app.paymentStatus === 'paid'),
        expired: allApps.filter(app => 
          app.paymentStatus === 'unpaid' &&
          app.paymentDeadline && 
          new Date(app.paymentDeadline) <= now
        )
      };

      setApplications(categorized);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (app) => {
    setPaying(app._id);
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const endpoint = app.type === 'bazaar' 
        ? `${API_BASE}/bazaar-applications/${app._id}/simulate-payment`
        : `${API_BASE}/platform-booth/applications/${app._id}/simulate-payment`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Payment successful! ✅');
        fetchApplications();
      } else {
        const data = await response.json();
        alert(data.message || 'Payment failed');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setPaying(null);
    }
  };

  const getTimeLeft = (deadline) => {
    if (!deadline) return 'N/A';
    const now = new Date();
    const end = new Date(deadline);
    const diff = end - now;
    
    if (diff <= 0) return 'Expired';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return `${days}d ${hours}h`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  const totalUnpaid = applications.unpaid.reduce((sum, app) => sum + (app.paymentAmount || 0), 0);
  const totalPaid = applications.paid.reduce((sum, app) => sum + (app.paymentAmount || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4">
            ← Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold text-gray-900 flex items-center gap-3">
            <FaDollarSign className="text-green-600" />
            Payment Center
          </h1>
          <p className="text-gray-600 mt-2">Manage your bazaar and booth payments</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-yellow-500">
            <p className="text-gray-600 text-sm font-medium mb-1">Pending Payments</p>
            <p className="text-4xl font-bold text-yellow-600">{applications.unpaid.length}</p>
            <p className="text-sm text-gray-500 mt-2">{totalUnpaid} EGP due</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-green-500">
            <p className="text-gray-600 text-sm font-medium mb-1">Paid</p>
            <p className="text-4xl font-bold text-green-600">{applications.paid.length}</p>
            <p className="text-sm text-gray-500 mt-2">{totalPaid} EGP paid</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6 border-l-4 border-red-500">
            <p className="text-gray-600 text-sm font-medium mb-1">Expired</p>
            <p className="text-4xl font-bold text-red-600">{applications.expired.length}</p>
            <p className="text-sm text-gray-500 mt-2">Missed deadline</p>
          </div>
        </div>

        {/* Unpaid - URGENT */}
        {applications.unpaid.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-red-700 mb-4 flex items-center gap-2">
              <FaClock className="animate-pulse" /> Urgent: Payment Required
            </h2>
            <div className="space-y-4">
              {applications.unpaid.map((app) => (
                <div key={app._id} className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar Event') : 'Platform Booth'}
                      </h3>
                      <div className="space-y-1 text-sm">
                        <p><strong>Type:</strong> {app.type === 'bazaar' ? `Bazaar (${app.boothSize})` : `Platform Booth (${app.boothSize} × ${app.duration}w)`}</p>
                        <p><strong>Amount:</strong> <span className="text-2xl font-bold text-red-600">{app.paymentAmount} EGP</span></p>
                        <p><strong>Deadline:</strong> {new Date(app.paymentDeadline).toLocaleString()}</p>
                        <p className="text-red-600 font-bold text-lg">⏰ Time Left: {getTimeLeft(app.paymentDeadline)}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-center">
                      <button
                        onClick={() => handlePayment(app)}
                        disabled={paying === app._id}
                        className="btn btn-error btn-lg w-full gap-2 shadow-xl hover:shadow-2xl"
                      >
                        {paying === app._id ? (
                          <span className="loading loading-spinner"></span>
                        ) : (
                          <><FaCreditCard /> Pay {app.paymentAmount} EGP Now</>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Paid */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-green-700 mb-4 flex items-center gap-2">
            <FaCheckCircle /> Completed Payments ({applications.paid.length})
          </h2>
          {applications.paid.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center text-gray-500">
              No completed payments yet
            </div>
          ) : (
            <div className="space-y-4">
              {applications.paid.map((app) => (
                <div key={app._id} className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar') : 'Platform Booth'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Paid {app.paymentAmount} EGP on {new Date(app.paidAt).toLocaleDateString()}
                      </p>
                    </div>
                    <FaCheckCircle className="text-4xl text-green-600" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Expired */}
        {applications.expired.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-red-700 mb-4 flex items-center gap-2">
              <FaTimesCircle /> Expired ({applications.expired.length})
            </h2>
            <div className="space-y-4">
              {applications.expired.map((app) => (
                <div key={app._id} className="bg-gray-100 rounded-xl p-6 border-l-4 border-gray-400 opacity-60">
                  <h3 className="text-lg font-bold text-gray-700">
                    {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar') : 'Platform Booth'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    Payment deadline passed: {new Date(app.paymentDeadline).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
