import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MyPlatformApplications() {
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
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4000/api/platform-booth/applications/my', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch applications');
      }

      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (applicationId) => {
    if (!confirm('Are you sure you want to cancel this application?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:4000/api/platform-booth/applications/${applicationId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to cancel application');
      }

      // Refresh applications
      fetchApplications();
    } catch (err) {
      alert(err.message);
    }
  };

  const ApplicationCard = ({ application }) => {
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    };

    return (
      <div className="card bg-base-100 shadow-md border">
        <div className="card-body">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="card-title">
                Platform Booth - {application.location.area}
              </h3>
              <p className="text-sm text-gray-600">
                Applied: {formatDate(application.appliedAt)}
              </p>
            </div>
            <div
              className={`badge ${
                application.status === 'pending'
                  ? 'badge-warning'
                  : application.status === 'approved'
                  ? 'badge-success'
                  : 'badge-error'
              } badge-lg`}
            >
              {application.status.toUpperCase()}
            </div>
          </div>

          <div className="divider my-2"></div>

          {/* Application Details */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-semibold">Duration:</p>
              <p>{application.duration} week{application.duration > 1 ? 's' : ''}</p>
            </div>
            <div>
              <p className="font-semibold">Booth Size:</p>
              <p>{application.boothSize}</p>
            </div>
            <div>
              <p className="font-semibold">Location:</p>
              <p>{application.location.area}</p>
            </div>
            <div>
              <p className="font-semibold">Coordinates:</p>
              <p>({application.location.coordinates.x}, {application.location.coordinates.y})</p>
            </div>
            {application.startDate && (
              <div>
                <p className="font-semibold">Requested Start Date:</p>
                <p>{new Date(application.startDate).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          {/* Approved Dates */}
          {application.status === 'approved' && application.startDate && (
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
          {application.status === 'rejected' && application.rejectionReason && (
            <div className="mt-4 p-3 bg-error/10 rounded-lg">
              <p className="font-semibold text-error">Rejection Reason:</p>
              <p className="text-sm">{application.rejectionReason}</p>
            </div>
          )}

          {/* Attendees */}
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
                  <span>{attendee.name}</span>
                  <span className="text-gray-600">{attendee.email}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          {application.status === 'pending' && (
            <div className="card-actions justify-end mt-4">
              <button
                onClick={() => handleCancel(application._id)}
                className="btn btn-error btn-sm"
              >
                Cancel Application
              </button>
            </div>
          )}

          {application.reviewedBy && (
            <div className="mt-4 text-xs text-gray-500">
              Reviewed by: {application.reviewedBy.email} on{' '}
              {formatDate(application.reviewedAt)}
            </div>
          )}
        </div>
      </div>
    );
  };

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
        <div className="alert alert-error">
          <span>{error}</span>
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
          Pending ({applications.pending.length})
        </a>
        <a
          className={`tab ${activeTab === 'approved' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('approved')}
        >
          Approved ({applications.approved.length})
        </a>
        <a
          className={`tab ${activeTab === 'rejected' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('rejected')}
        >
          Rejected ({applications.rejected.length})
        </a>
      </div>

      {/* Applications List */}
      {currentApplications.length === 0 ? (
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
}
