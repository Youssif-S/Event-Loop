import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCreditCard, FaCheckCircle, FaExclamationTriangle, FaClock, FaHistory, FaBan, FaMapMarkerAlt, FaCalendarAlt } from 'react-icons/fa';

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

      console.log('📦 Bazaar Data:', bazaarData);
      console.log('🏢 Platform Data:', platformData);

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

      console.log('💰 Pending Payments (with deadlines):', pending);
      console.log('📜 Payment History:', history);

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
      // Platform: Duration (500 per week) + Booth Size (100 for 2x2, 500 for 4x4)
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
      // Bazaar: Location Price + Booth Size (100 for 2x2, 500 for 4x4)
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
      // Use unified vendor payment endpoint
      const endpoint = `${API_BASE}/vendor/payment/simulate`;
      const requestBody = {
        applicationId: application._id,
        vendorId: application.vendorId?._id || application.vendorId,
        amount: breakdown.total,
        applicationType: application.type
      };

      console.log('🔵 Simulating payment at:', endpoint, 'with body:', requestBody);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to process payment');
      }

      const status = data.receiptEmailStatus || 'pending';
      let receiptMessage = '📧 Receipt email queued. Check your inbox shortly.';

      if (status === 'sent') {
        receiptMessage = '📧 Payment receipt emailed successfully.';
      } else if (status === 'pending') {
        receiptMessage = '⏳ Sending your receipt now. It should arrive within a few minutes.';
      } else if (status === 'failed') {
        receiptMessage = '⚠️ We could not send the receipt automatically. Use the resend option from history if needed.';
      } else if (status === 'skipped') {
        receiptMessage = '⚠️ We do not have an email on file, so no receipt could be sent.';
      } else {
        receiptMessage = `📧 Receipt email status: ${status}`;
      }

      alert(`✅ Payment Simulated Successfully!\n\n${receiptMessage}\n\nYour application payment has been recorded.`);
      loadAllApplications();
    } catch (err) {
      alert('❌ Payment Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleResendReceipt = async (application) => {
    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }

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

      if (!response.ok) {
        throw new Error(data.message || 'Failed to resend receipt');
      }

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
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDaysRemaining = (deadline) => {
    if (!deadline) return 0;
    const now = new Date();
    const deadlineDate = new Date(deadline);
    
    // Calculate difference in milliseconds
    const diffTime = deadlineDate.getTime() - now.getTime();
    
    // Convert to days and ROUND DOWN (not up) to show actual full days remaining
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    console.log(`⏰ Days calculation:`, {
      now: now.toISOString(),
      deadline: deadlineDate.toISOString(),
      diffMs: diffTime,
      diffDays: diffDays
    });
    
    return diffDays;
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-purple-600"></div>
          <p className="mt-4 text-gray-600 text-lg font-semibold">Loading payment information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50 py-8 px-4">
      <div className="container mx-auto max-w-7xl">
        <button 
          onClick={() => navigate('/vendor/dashboard')} 
          className="btn btn-ghost mb-6 gap-2"
        >
          <FaArrowLeft /> Back to Dashboard
        </button>

        {/* Hero Header - FIXED: Even Layout */}
        <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-3xl shadow-2xl mb-8">
          <div className="p-8 text-white">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-white bg-opacity-20 p-4 rounded-2xl backdrop-blur-sm">
                <FaCreditCard className="text-5xl" />
              </div>
              <div>
                <h1 className="text-4xl font-extrabold">Payment Center</h1>
                <p className="text-xl text-purple-100 mt-1">Manage your application payments</p>
              </div>
            </div>
            
            {/* FIXED: Even 3-column grid */}
            <div className="grid grid-cols-3 gap-6">
              <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-purple-100 text-sm font-semibold">Pending</p>
                  <FaClock className="text-3xl opacity-50" />
                </div>
                <p className="text-4xl font-bold">{pendingPayments.length}</p>
              </div>
              <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-purple-100 text-sm font-semibold">History</p>
                  <FaHistory className="text-3xl opacity-50" />
                </div>
                <p className="text-4xl font-bold">{paymentHistory.length}</p>
              </div>
              <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-xl p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-purple-100 text-sm font-semibold">Total Paid</p>
                  <FaCheckCircle className="text-3xl opacity-50" />
                </div>
                <p className="text-4xl font-bold">
                  {paymentHistory.filter(a => a.paymentStatus === 'paid').reduce((sum, a) => sum + (a.paymentAmount || 0), 0)} EGP
                </p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-error shadow-xl mb-6">
            <FaExclamationTriangle />
            <span>{error}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="tabs tabs-boxed bg-white shadow-lg p-2 rounded-xl mb-6">
          <a 
            className={`tab tab-lg flex-1 gap-2 ${activeTab === 'pending' ? 'tab-active bg-gradient-to-r from-purple-600 to-indigo-600 text-white' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            <FaClock /> Pending ({pendingPayments.length})
          </a>
          <a 
            className={`tab tab-lg flex-1 gap-2 ${activeTab === 'history' ? 'tab-active bg-gradient-to-r from-green-600 to-emerald-600 text-white' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <FaHistory /> History ({paymentHistory.length})
          </a>
        </div>

        {/* Pending Payments */}
        {activeTab === 'pending' && (
          <div>
            {pendingPayments.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-xl p-16 text-center">
                <FaCheckCircle className="text-8xl text-green-500 mx-auto mb-6" />
                <h3 className="text-3xl font-bold text-gray-800 mb-3">All Caught Up!</h3>
                <p className="text-xl text-gray-600 mb-8">No pending payments.</p>
                <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-primary btn-lg">
                  <FaArrowLeft /> Return to Dashboard
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingPayments.map((app) => {
                  const daysRemaining = getDaysRemaining(app.paymentDeadline);
                  const isUrgent = daysRemaining <= 1 && daysRemaining >= 0;
                  const isExpired = daysRemaining < 0;
                  const breakdown = calculatePaymentBreakdown(app);

                  return (
                    <div 
                      key={app._id} 
                      className={`bg-white rounded-2xl shadow-xl border-2 ${
                        isExpired ? 'border-red-500' : isUrgent ? 'border-orange-500' : 'border-gray-200'
                      }`}
                    >
                      {/* Header */}
                      <div className={`p-6 ${
                        isExpired ? 'bg-gradient-to-r from-red-600 to-red-500' : 
                        isUrgent ? 'bg-gradient-to-r from-orange-500 to-red-500' : 
                        'bg-gradient-to-r from-purple-600 to-indigo-600'
                      }`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-2xl font-bold text-white mb-2">
                              {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar Event') : 'Platform Booth'}
                            </h3>
                            <div className="flex gap-2 flex-wrap">
                              <span className="badge badge-lg bg-white bg-opacity-30 text-white">
                                {app.type === 'bazaar' ? '🏪 BAZAAR' : '🏢 PLATFORM'}
                              </span>
                              <span className="badge badge-lg bg-white bg-opacity-30 text-white">
                                📦 {app.boothSize}
                              </span>
                              {app.type === 'platform' && (
                                <span className="badge badge-lg bg-white bg-opacity-30 text-white">
                                  ⏱️ {app.duration} week{app.duration > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className={`badge badge-lg gap-2 ${
                            isExpired ? 'badge-error' : isUrgent ? 'badge-warning animate-pulse' : 'badge-info'
                          }`}>
                            <FaClock /> {isExpired ? 'EXPIRED' : `${daysRemaining} DAY${daysRemaining !== 1 ? 'S' : ''}`}
                          </span>
                        </div>
                      </div>

                      {/* Body - FIXED: Each breakdown item gets its own row */}
                      <div className="p-6">
                        <div className="space-y-4 mb-6">
                          {/* Breakdown Item 1 */}
                          <div className="bg-blue-50 p-5 rounded-xl border-2 border-blue-200">
                            <p className="text-sm text-blue-600 font-semibold mb-2 flex items-center gap-2">
                              {app.type === 'platform' ? <FaCalendarAlt /> : <FaMapMarkerAlt />}
                              {breakdown.breakdown[0].label}
                            </p>
                            <div className="flex justify-between items-end">
                              <p className="text-sm text-blue-600">
                                {breakdown.breakdown[0].value}
                              </p>
                              <p className="text-3xl font-bold text-blue-700">
                                {breakdown.breakdown[0].amount} EGP
                              </p>
                            </div>
                          </div>

                          {/* Breakdown Item 2 */}
                          <div className="bg-purple-50 p-5 rounded-xl border-2 border-purple-200">
                            <p className="text-sm text-purple-600 font-semibold mb-2">
                              📦 {breakdown.breakdown[1].label}
                            </p>
                            <div className="flex justify-between items-end">
                              <p className="text-sm text-purple-600">
                                {breakdown.breakdown[1].value}
                              </p>
                              <p className="text-3xl font-bold text-purple-700">
                                {breakdown.breakdown[1].amount} EGP
                              </p>
                            </div>
                          </div>

                          {/* Total */}
                          <div className="bg-green-50 p-5 rounded-xl border-2 border-green-200">
                            <p className="text-sm text-green-600 font-semibold mb-2 flex items-center gap-2">
                              <FaCreditCard /> Total Payment
                            </p>
                            <div className="flex justify-between items-end">
                              <p className="text-sm text-green-600">
                                Final amount due
                              </p>
                              <p className="text-4xl font-extrabold text-green-700">
                                {breakdown.total} EGP
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Deadline */}
                        <div className={`p-4 rounded-xl mb-6 ${
                          isExpired ? 'bg-red-50 border-2 border-red-300' :
                          isUrgent ? 'bg-orange-50 border-2 border-orange-300' :
                          'bg-blue-50 border-2 border-blue-200'
                        }`}>
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm font-semibold text-gray-600 mb-1">Payment Deadline</p>
                              <p className="text-lg font-bold text-gray-800">{formatDate(app.paymentDeadline)}</p>
                            </div>
                            <p className={`text-2xl font-bold ${
                              isExpired ? 'text-red-600' : isUrgent ? 'text-orange-600' : 'text-blue-600'
                            }`}>
                              {isExpired ? '⚠️ OVERDUE' : `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left`}
                            </p>
                          </div>
                        </div>

                        {/* Alerts */}
                        {isExpired && (
                          <div className="alert alert-error mb-6">
                            <FaBan />
                            <span>Payment deadline expired!</span>
                          </div>
                        )}
                        {isUrgent && !isExpired && (
                          <div className="alert alert-warning mb-6">
                            <FaExclamationTriangle />
                            <span>Urgent! Pay within {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}!</span>
                          </div>
                        )}

                        {/* Button */}
                        <button
                          onClick={() => handleSimulatePayment(app)}
                          disabled={processingId === app._id || isExpired}
                          className={`btn btn-lg w-full gap-3 ${
                            isExpired ? 'btn-disabled' : 
                            isUrgent ? 'btn-warning' : 
                            'btn-primary'
                          }`}
                        >
                          {processingId === app._id ? (
                            <>
                              <span className="loading loading-spinner"></span>
                              Processing...
                            </>
                          ) : (
                            <>
                              <FaCreditCard />
                              {isExpired ? 'Payment Expired' : `Simulate Payment (${breakdown.total} EGP)`}
                            </>
                          )}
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
          <div>
            {paymentHistory.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-xl p-16 text-center">
                <FaHistory className="text-8xl text-gray-300 mx-auto mb-6" />
                <h3 className="text-3xl font-bold text-gray-800 mb-3">No History</h3>
                <p className="text-xl text-gray-600">Completed payments will appear here.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                <table className="table table-lg w-full">
                  <thead className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
                    <tr>
                      <th>Event</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Deadline</th>
                      <th>Paid On</th>
                      <th className="text-center">Status</th>
                      <th className="text-center">Receipt Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentHistory.map((app) => {
                      const isPaid = app.paymentStatus === 'paid';
                      
                      return (
                        <tr key={app._id} className="hover:bg-purple-50">
                          <td>
                            <div className="font-semibold">
                              {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar') : 'Platform Booth'}
                            </div>
                            <div className="text-sm text-gray-500">Booth: {app.boothSize}</div>
                          </td>
                          <td>
                            <span className={`badge ${app.type === 'bazaar' ? 'badge-primary' : 'badge-secondary'}`}>
                              {app.type === 'bazaar' ? '🏪 Bazaar' : '🏢 Platform'}
                            </span>
                          </td>
                          <td className="font-bold text-purple-700">{app.paymentAmount} EGP</td>
                          <td className="text-sm">{formatDate(app.paymentDeadline)}</td>
                          <td className="text-sm">{isPaid ? formatDate(app.paidAt) : '—'}</td>
                          <td className="text-center">
                            {isPaid ? (
                              <span className="badge badge-success gap-2">
                                <FaCheckCircle /> PAID
                              </span>
                            ) : (
                              <span className="badge badge-error gap-2">
                                <FaBan /> EXPIRED
                              </span>
                            )}
                          </td>
                          <td className="text-center">
                            {app.receipt ? (
                              <div className="flex flex-col items-center gap-2">
                                <span
                                  className={`badge gap-2 ${
                                    app.receipt.status === 'sent' ? 'badge-success' :
                                    app.receipt.status === 'failed' ? 'badge-error' :
                                    'badge-warning'
                                  }`}
                                >
                                  {app.receipt.status === 'sent' && 'Sent'}
                                  {app.receipt.status === 'failed' && 'Failed'}
                                  {app.receipt.status === 'pending' && 'Pending'}
                                  {!['sent', 'failed', 'pending'].includes(app.receipt.status) && app.receipt.status}
                                </span>
                                {app.receipt.status === 'sent' && app.receipt.sentAt && (
                                  <span className="text-xs text-gray-500">
                                    {formatDate(app.receipt.sentAt)}
                                  </span>
                                )}
                                {app.receipt.status === 'failed' && (
                                  <>
                                    {app.receipt.error && (
                                      <span className="text-xs text-red-500 text-center max-w-xs">
                                        {app.receipt.error}
                                      </span>
                                    )}
                                    <button
                                      className="btn btn-xs btn-outline"
                                      onClick={() => handleResendReceipt(app)}
                                      disabled={resendingId === app._id}
                                    >
                                      {resendingId === app._id ? 'Resending...' : 'Resend Receipt'}
                                    </button>
                                  </>
                                )}
                                {app.receipt.status === 'pending' && (
                                  <button
                                    className="btn btn-xs btn-outline"
                                    onClick={() => handleResendReceipt(app)}
                                    disabled={resendingId === app._id}
                                  >
                                    {resendingId === app._id ? 'Refreshing...' : 'Retry Send'}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="badge badge-ghost">Not available</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
