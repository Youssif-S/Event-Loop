import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaCreditCard, FaCheckCircle, FaExclamationTriangle, 
  FaClock, FaHistory, FaBan, FaMapMarkerAlt, FaCalendarAlt, 
  FaMoneyBillWave, FaReceipt, FaRedo, FaStore, FaBuilding // Fixed FaReceipt here
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorPayments() {
  const navigate = useNavigate();
  const [pendingPayments, setPendingPayments] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [resendingId, setResendingId] = useState(null);

  useEffect(() => {
    loadAllApplications();
  }, []);

  const loadAllApplications = async () => {
    setIsLoading(true);
    setError('');

    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const [bazaarRes, platformRes] = await Promise.all([
        fetch(`${API_BASE}/bazaars/applications/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_BASE}/platform-booth/applications/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (bazaarRes.status === 401 || platformRes.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const bazaarData = await bazaarRes.json();
      const platformData = await platformRes.json();

      const allApplications = [
        ...(bazaarData.approved || []).map(app => ({ ...app, type: 'bazaar' })),
        ...(platformData.approved || []).map(app => ({ ...app, type: 'platform' }))
      ];

      // ONLY show pending payments that have a deadline set
      const pending = allApplications.filter(
        app => app.status === 'approved' && 
               app.paymentStatus !== 'paid' && 
               app.paymentDeadline // Must have deadline
      );

      const history = allApplications.filter(
        app => app.status === 'approved' && 
        (app.paymentStatus === 'paid' || 
         (app.paymentDeadline && new Date(app.paymentDeadline) < new Date()))
      );

      setPendingPayments(pending);
      setPaymentHistory(history);
    } catch (err) {
      console.error('❌ Error loading applications:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const calculatePaymentBreakdown = (app) => {
    if (app.type === 'platform') {
      const durationPrice = 500 * (app.duration || 1);
      const boothPrice = app.boothSize === '4x4' ? 500 : 100;
      const total = durationPrice + boothPrice;
      
      return {
        durationPrice,
        boothPrice,
        total,
        breakdown: [
          { label: 'Duration', value: `${app.duration || 1} week × 500 EGP`, amount: durationPrice },
          { label: 'Booth Size', value: app.boothSize, amount: boothPrice },
        ]
      };
    } else {
      const boothPrice = app.boothSize === '4x4' ? 500 : 100;
      const locationPrice = (app.paymentAmount || 0) - boothPrice;
      
      return {
        locationPrice,
        boothPrice,
        total: app.paymentAmount || 0,
        breakdown: [
          { label: 'Location', value: app.bazaarId?.location || 'Venue', amount: locationPrice },
          { label: 'Booth Size', value: app.boothSize, amount: boothPrice },
        ]
      };
    }
  };

  const handleSimulatePayment = async (application) => {
    const breakdown = calculatePaymentBreakdown(application);
    
    let breakdownText = '📋 Payment Breakdown:\n\n';
    breakdown.breakdown.forEach(item => {
      breakdownText += `${item.label} (${item.value}): ${item.amount} EGP\n`;
    });
    breakdownText += `\n💰 Total: ${breakdown.total} EGP\n\n`;
    breakdownText += `Type: ${application.type === 'bazaar' ? 'Bazaar Booth' : 'Platform Booth'}\n`;
    if (application.type === 'bazaar') {
      breakdownText += `Event: ${application.bazaarId?.title || 'Bazaar Event'}\n`;
    }
    breakdownText += `\n⚠️ This is a payment simulation. Continue?`;

    if (!window.confirm(breakdownText)) {
      return;
    }

    setProcessingId(application._id);
    const token = getToken();

    try {
      const endpoint = `${API_BASE}/vendor/payment/simulate`;
      const requestBody = {
        applicationId: application._id,
        vendorId: application.vendorId?._id || application.vendorId,
        amount: breakdown.total,
        applicationType: application.type
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (response.status === 401) {
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to process payment');
      }

      const status = data.receiptEmailStatus || 'pending';
      let receiptMessage = '📧 Receipt email queued. Check your inbox shortly.';

      if (status === 'sent') receiptMessage = '📧 Payment receipt emailed successfully.';
      else if (status === 'pending') receiptMessage = '⏳ Sending your receipt now.';
      else if (status === 'failed') receiptMessage = '⚠️ Could not send receipt automatically.';
      else if (status === 'skipped') receiptMessage = '⚠️ No email on file for receipt.';

      alert(`✅ Payment Simulated Successfully!\n\n${receiptMessage}`);
      loadAllApplications();
    } catch (err) {
      alert('❌ Payment Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleResendReceipt = async (application) => {
    const token = getToken();
    if (!token) { navigate('/login'); return; }

    setResendingId(application._id);

    try {
      const endpoint = `${API_BASE}/vendor/payment/${application._id}/resend`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ applicationType: application.type })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Failed to resend receipt');

      alert(`📧 Receipt resend queued. Current status: ${data.status?.toUpperCase() || 'PENDING'}`);
      loadAllApplications();
    } catch (err) {
      alert('❌ Failed to resend receipt: ' + err.message);
    } finally {
      setResendingId(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  const getDaysRemaining = (deadline) => {
    if (!deadline) return 0;
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - now.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-purple-100 rounded-xl text-purple-600">
                  <FaMoneyBillWave size={24} />
               </div>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-indigo-600 pb-2">
                 Payment Center
               </h1>
            </div>
            <p className="text-lg text-gray-600 font-medium">
              Manage your pending payments and view history
            </p>
          </div>
          <button 
            onClick={() => navigate('/vendor/dashboard')} 
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-slideInUp">
           <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border border-purple-100 flex items-center gap-4">
              <div className="p-3 bg-purple-100 text-purple-600 rounded-xl"><FaClock size={24} /></div>
              <div>
                 <p className="text-sm font-bold text-gray-500 uppercase">Pending</p>
                 <p className="text-3xl font-black text-gray-900">{pendingPayments.length}</p>
              </div>
           </div>
           <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border border-indigo-100 flex items-center gap-4">
              <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl"><FaHistory size={24} /></div>
              <div>
                 <p className="text-sm font-bold text-gray-500 uppercase">History</p>
                 <p className="text-3xl font-black text-gray-900">{paymentHistory.length}</p>
              </div>
           </div>
           <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border border-green-100 flex items-center gap-4">
              <div className="p-3 bg-green-100 text-green-600 rounded-xl"><FaMoneyBillWave size={24} /></div>
              <div>
                 <p className="text-sm font-bold text-gray-500 uppercase">Total Paid</p>
                 <p className="text-3xl font-black text-gray-900">
                    {paymentHistory.filter(a => a.paymentStatus === 'paid').reduce((sum, a) => sum + (a.paymentAmount || 0), 0)} <span className="text-sm text-gray-400">EGP</span>
                 </p>
              </div>
           </div>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake text-red-700 font-medium flex items-center gap-3">
             <FaExclamationTriangle /> {error}
          </div>
        )}

        {/* Custom Tabs */}
        <div className="flex justify-center mb-8">
           <div className="bg-white/50 backdrop-blur p-1.5 rounded-2xl border border-white/60 shadow-sm inline-flex">
              <button 
                 onClick={() => setActiveTab('pending')}
                 className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${activeTab === 'pending' ? 'bg-white text-purple-600 shadow-md' : 'text-gray-500 hover:text-purple-500'}`}
              >
                 <FaClock /> Pending
              </button>
              <button 
                 onClick={() => setActiveTab('history')}
                 className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 ${activeTab === 'history' ? 'bg-white text-indigo-600 shadow-md' : 'text-gray-500 hover:text-indigo-500'}`}
              >
                 <FaHistory /> History
              </button>
           </div>
        </div>

        {/* Pending Payments Content */}
        {activeTab === 'pending' && (
          <div className="animate-fadeIn">
            {pendingPayments.length === 0 ? (
              <div className="bg-white/60 backdrop-blur rounded-3xl shadow-xl p-16 text-center border border-white/40">
                <FaCheckCircle className="text-8xl text-green-400 mx-auto mb-6" />
                <h3 className="text-3xl font-bold text-gray-800 mb-3">All Caught Up!</h3>
                <p className="text-xl text-gray-500">No pending payments.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {pendingPayments.map((app) => {
                  const daysRemaining = getDaysRemaining(app.paymentDeadline);
                  const isUrgent = daysRemaining <= 1 && daysRemaining >= 0;
                  const isExpired = daysRemaining < 0;
                  const breakdown = calculatePaymentBreakdown(app);

                  return (
                    <div 
                      key={app._id} 
                      className={`bg-white rounded-3xl shadow-lg overflow-hidden border-2 transition-transform hover:-translate-y-1 duration-300 flex flex-col ${
                        isExpired ? 'border-red-200' : isUrgent ? 'border-orange-200' : 'border-purple-100'
                      }`}
                    >
                      {/* Card Header */}
                      <div className={`p-6 ${
                        isExpired ? 'bg-gradient-to-r from-red-500 to-red-600' : 
                        isUrgent ? 'bg-gradient-to-r from-orange-400 to-red-400' : 
                        'bg-gradient-to-r from-purple-500 to-indigo-600'
                      } text-white`}>
                        <div className="flex justify-between items-start mb-4">
                           <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                              {app.type === 'bazaar' ? <><FaStore /> Bazaar</> : <><FaBuilding /> Platform</>}
                           </span>
                           <span className={`bg-white text-gray-800 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1 ${isUrgent && 'animate-pulse text-red-600'}`}>
                              <FaClock /> {isExpired ? 'Expired' : `${daysRemaining} Days Left`}
                           </span>
                        </div>
                        <h3 className="text-2xl font-bold mb-1 leading-tight">
                          {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar Event') : 'Platform Booth'}
                        </h3>
                        <p className="text-white/80 text-sm">Deadline: {formatDate(app.paymentDeadline)}</p>
                      </div>

                      {/* Card Body */}
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="space-y-3 mb-6 bg-gray-50 rounded-2xl p-4 border border-gray-100">
                           {breakdown.breakdown.map((item, idx) => (
                              <div key={idx} className="flex justify-between items-center text-sm">
                                 <span className="text-gray-500 font-medium">{item.label}</span>
                                 <span className="text-gray-900 font-bold">{item.amount} EGP</span>
                              </div>
                           ))}
                           <div className="border-t border-gray-200 my-2 pt-2 flex justify-between items-center">
                              <span className="text-gray-800 font-bold">Total</span>
                              <span className="text-2xl font-black text-purple-600">{breakdown.total} EGP</span>
                           </div>
                        </div>

                        {isExpired && (
                          <div className="alert bg-red-50 text-red-700 text-sm mb-4 py-2 border border-red-100 rounded-xl">
                            <FaBan /> Payment deadline expired!
                          </div>
                        )}

                        <button
                          onClick={() => handleSimulatePayment(app)}
                          disabled={processingId === app._id || isExpired}
                          className={`btn w-full rounded-xl border-none text-white shadow-lg mt-auto ${
                            isExpired ? 'btn-disabled bg-gray-300' : 
                            isUrgent ? 'bg-gradient-to-r from-orange-500 to-red-500 hover:shadow-orange-500/30' : 
                            'bg-gradient-to-r from-purple-500 to-indigo-600 hover:shadow-purple-500/30'
                          }`}
                        >
                          {processingId === app._id ? <span className="loading loading-spinner"></span> : <><FaCreditCard /> Pay Now</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="animate-fadeIn">
            {paymentHistory.length === 0 ? (
              <div className="bg-white/60 backdrop-blur rounded-3xl shadow-xl p-16 text-center border border-white/40">
                <FaHistory className="text-8xl text-gray-300 mx-auto mb-6" />
                <h3 className="text-3xl font-bold text-gray-800 mb-3">No History</h3>
                <p className="text-xl text-gray-500">Completed payments will appear here.</p>
              </div>
            ) : (
              <div className="bg-white/80 backdrop-blur rounded-3xl shadow-xl overflow-hidden border border-white/20">
                <div className="overflow-x-auto">
                  <table className="table w-full">
                    <thead className="bg-gray-50/50 text-gray-500 uppercase font-bold text-xs">
                      <tr>
                        <th>Event Detail</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Paid On</th>
                        <th className="text-center">Status</th>
                        <th className="text-center">Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentHistory.map((app) => {
                        const isPaid = app.paymentStatus === 'paid';
                        return (
                          <tr key={app._id} className="hover:bg-purple-50/50 transition-colors border-b border-gray-100 last:border-0">
                            <td>
                              <div className="font-bold text-gray-800">
                                {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar') : 'Platform Booth'}
                              </div>
                              <div className="text-xs text-gray-500">Booth: {app.boothSize}</div>
                            </td>
                            <td>
                              <span className={`badge border-0 font-bold ${app.type === 'bazaar' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                                {app.type === 'bazaar' ? 'Bazaar' : 'Platform'}
                              </span>
                            </td>
                            <td className="font-bold text-purple-700">{app.paymentAmount} EGP</td>
                            <td className="text-sm text-gray-600">{isPaid ? formatDate(app.paidAt) : '—'}</td>
                            <td className="text-center">
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-green-100 text-green-700 text-xs font-bold border border-green-200">
                                  <FaCheckCircle /> PAID
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-100 text-red-700 text-xs font-bold border border-red-200">
                                  <FaBan /> EXPIRED
                                </span>
                              )}
                            </td>
                            <td className="text-center">
                              {app.receipt ? (
                                <div className="flex flex-col items-center gap-1">
                                  <span className={`text-xs font-semibold ${
                                      app.receipt.status === 'sent' ? 'text-green-600' :
                                      app.receipt.status === 'failed' ? 'text-red-600' : 'text-yellow-600'
                                    }`}>
                                    {app.receipt.status === 'sent' && 'Email Sent'}
                                    {app.receipt.status === 'failed' && 'Failed'}
                                    {app.receipt.status === 'pending' && 'Pending'}
                                  </span>
                                  
                                  {(app.receipt.status === 'failed' || app.receipt.status === 'pending') && (
                                    <button
                                      className="btn btn-xs btn-outline border-gray-300 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                                      onClick={() => handleResendReceipt(app)}
                                      disabled={resendingId === app._id}
                                    >
                                      {resendingId === app._id ? <span className="loading loading-spinner loading-xs"></span> : <><FaRedo size={10} /> Retry</>}
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-gray-400 text-xs">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}