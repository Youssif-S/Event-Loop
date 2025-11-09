import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MyPlatformApplications() {
  console.log('[MyPlatformApplications] render');
  const navigate = useNavigate();
  const [applications, setApplications] = useState({
    pending: [],
    approved: [],
    rejected: [],
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    console.log('[MyPlatformApplications] useEffect');
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchApplications = async () => {
    console.log('[MyPlatformApplications] fetchApplications start');
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (!token) {
        console.warn('[MyPlatformApplications] no token, redirecting');
        navigate('/login');
        return;
      }

      const response = await fetch('http://localhost:4000/api/platform-booth/applications/my', {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log('[MyPlatformApplications] response status:', response.status);

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json().catch(() => null);
      console.log('[MyPlatformApplications] data:', data);

      if (!response.ok) {
        throw new Error((data && data.message) || 'Failed to fetch applications');
      }

      // defensive: ensure shape
      setApplications({
        pending: Array.isArray(data.pending) ? data.pending : [],
        approved: Array.isArray(data.approved) ? data.approved : [],
        rejected: Array.isArray(data.rejected) ? data.rejected : [],
        total: data.total || 0
      });
    } catch (err) {
      console.error('[MyPlatformApplications] error:', err);
      setError(err.message || 'Failed to fetch applications');
    } finally {
      setLoading(false);
      console.log('[MyPlatformApplications] fetchApplications finished');
    }
  };

  const handleCancel = async (applicationId) => {
    if (!window.confirm('Are you sure you want to cancel this application?')) return;

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(
        `http://localhost:4000/api/platform-booth/applications/${applicationId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error((data && data.message) || 'Failed to cancel application');
      }

      fetchApplications();
    } catch (err) {
      alert(err.message || 'Failed to cancel');
    }
  };

  const ApplicationCard = ({ application }) => {
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      try {
        return new Date(dateString).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      } catch {
        return 'Invalid date';
      }
    };

    // safe access for optional new fields
    const paymentStatus = application?.paymentStatus || 'unpaid';
    const paidAt = application?.paidAt || null;

    return (
      <div className="card bg-base-100 shadow-md border">
        <div className="card-body">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="card-title">
                Platform Booth - {application?.location?.area || application?.location || 'Unknown'}
              </h3>
              <p className="text-sm text-gray-600">
                Applied: {formatDate(application?.appliedAt)}
              </p>
            </div>
            <div
              className={`badge ${
                application?.status === 'pending'
                  ? 'badge-warning'
                  : application?.status === 'approved'
                  ? 'badge-success'
                  : 'badge-error'
              } badge-lg`}
            >
              {application?.status?.toUpperCase() || 'UNKNOWN'}
            </div>
          </div>

          <div className="divider my-2"></div>

          {/* Application Details */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-semibold">Duration:</p>
              <p>{application?.duration || 0} week{(application?.duration || 0) > 1 ? 's' : ''}</p>
            </div>
            <div>
              <p className="font-semibold">Booth Size:</p>
              <p>{application?.boothSize || 'N/A'}</p>
            </div>
            <div>
              <p className="font-semibold">Location:</p>
              <p>{application?.location?.area || application?.location || 'N/A'}</p>
            </div>
            <div>
              <p className="font-semibold">Coordinates:</p>
              <p>
                ({application?.location?.coordinates?.x ?? 0}, {application?.location?.coordinates?.y ?? 0})
              </p>
            </div>
            {application.startDate && (
              <div>
                <p className="font-semibold">Requested Start Date:</p>
                <p>{new Date(application.startDate).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          {/* Payment Status (NEW - optional for old data) */}
          {application?.status === 'approved' && (
            <div className="my-4">
              {paymentStatus === 'paid' && paidAt ? (
                <div className="alert alert-success">
                  <div>
                    <h3 className="font-bold">Payment Confirmed</h3>
                    <div className="text-xs">Confirmed on {formatDate(paidAt)}</div>
                  </div>
                </div>
              ) : (
                <div className="alert alert-warning">
                  <div>
                    <h3 className="font-bold">Awaiting Payment Confirmation</h3>
                    <div className="text-xs">Events Office will confirm payment receipt</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Upload Attendee IDs Button (NEW - only show when paid) */}
          {application?.status === 'approved' && paymentStatus === 'paid' && (
            <div className="mt-4">
              <button
                onClick={() => navigate(`/vendor/upload-ids/platform/${application._id}`)}
                className="btn btn-primary w-full gap-2"
              >
                Upload Attendee IDs
              </button>
            </div>
          )}

          {/* Approved Dates */}
          {application?.status === 'approved' && application?.startDate && (
            <div className="mt-4 p-3 bg-success/10 rounded-lg">
              <p className="font-semibold text-success">Booth Schedule:</p>
              <p className="text-sm">
                <strong>Start:</strong> {formatDate(application.startDate)}
              </p>
              <p className="text-sm">
                <strong>End:</strong> {formatDate(application.endDate)}
              </p>
            </div>
          )}

          {/* Rejection Reason */}
          {application?.status === 'rejected' && application?.rejectionReason && (
            <div className="mt-4 p-3 bg-error/10 rounded-lg">
              <p className="font-semibold text-error">Rejection Reason:</p>
              <p className="text-sm">{application.rejectionReason}</p>
            </div>
          )}

          {/* Attendees */}
          {Array.isArray(application?.attendees) && application.attendees.length > 0 && (
            <div className="mt-4">
              <p className="font-semibold mb-2">
                Attendees ({application.attendees.length}):
              </p>
              <div className="space-y-1">
                {application.attendees.map((attendee, index) => (
                  <div
                    key={index}
                    className="text-sm bg-base-200 p-2 rounded flex justify-between"
                  >
                    <span>{attendee?.name || 'N/A'}</span>
                    <span className="text-gray-600">{attendee?.email || 'N/A'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {application?.status === 'pending' && (
            <div className="card-actions justify-end mt-4">
              <button
                onClick={() => handleCancel(application._id)}
                className="btn btn-error btn-sm"
              >
                Cancel Application
              </button>
            </div>
          )}

          {application?.reviewedBy && (
            <div className="mt-4 text-xs text-gray-500">
              Reviewed by: {application.reviewedBy?.email || 'N/A'} on{' '}
              {formatDate(application.reviewedAt)}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Wrap render in try/catch to avoid white screen if unexpected error occurs
  try {
    if (loading) {
      return (
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="container mx-auto px-4 py-8">
          <div className="alert alert-error mb-4">
            <div>
              <span>{error}</span>
            </div>
          </div>
          <div className="text-center">
            <button className="btn btn-primary" onClick={fetchApplications}>Retry</button>
          </div>
        </div>
      );
    }

    const currentApplications =
      activeTab === 'pending'
        ? applications.pending
        : activeTab === 'approved'
        ? applications.approved
        : applications.rejected;

    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">My Platform Booth Applications</h1>
          <button
            onClick={() => navigate('/platform-booth/apply')}
            className="btn btn-primary"
          >
            + New Application
          </button>
        </div>

        {/* Tabs */}
        <div className="tabs tabs-boxed mb-6">
          <a
            className={`tab ${activeTab === 'pending' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            Pending ({applications.pending?.length || 0})
          </a>
          <a
            className={`tab ${activeTab === 'approved' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('approved')}
          >
            Approved ({applications.approved?.length || 0})
          </a>
          <a
            className={`tab ${activeTab === 'rejected' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('rejected')}
          >
            Rejected ({applications.rejected?.length || 0})
          </a>
        </div>

        {/* Applications List */}
        {!currentApplications || currentApplications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No {activeTab} applications found</p>
            {activeTab === 'pending' && (
              <button
                onClick={() => navigate('/platform-booth/apply')}
                className="btn btn-primary"
              >
                Submit Your First Application
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-6">
            {currentApplications.map((app) => (
              <ApplicationCard key={app._id} application={app} />
            ))}
          </div>
        )}
      </div>
    );
  } catch (renderErr) {
    console.error('[MyPlatformApplications] render error:', renderErr);
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="alert alert-error">
          <div>
            <h3 className="font-bold">An error occurred rendering this page</h3>
            <p className="text-sm">Check console for details.</p>
          </div>
        </div>
        <div className="mt-4 text-center">
          <button className="btn btn-primary" onClick={() => { console.clear(); fetchApplications(); }}>
            Retry
          </button>
        </div>
      </div>
    );
  }
}
