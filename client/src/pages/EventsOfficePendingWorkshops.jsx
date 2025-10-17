import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaCheck,
  FaTimes,
  FaEdit,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaClock,
  FaUsers,
} from "react-icons/fa";

const API_BASE = "http://localhost:4000/api";

// Helper function to get token
const getToken = () => {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
};

export default function EventsOfficePendingWorkshops() {
  const navigate = useNavigate();
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEditRequestModal, setShowEditRequestModal] = useState(false);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [editFeedback, setEditFeedback] = useState("");

  useEffect(() => {
    fetchPendingWorkshops();
  }, []);

  const fetchPendingWorkshops = async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/pending-workshops`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        navigate("/login");
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setWorkshops(data.workshops || []);
      } else {
        throw new Error("Failed to fetch pending workshops");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (workshopId) => {
    if (
      !window.confirm(
        "Are you sure you want to approve this workshop? It will be published and visible to students."
      )
    ) {
      return;
    }

    setProcessingId(workshopId);
    try {
      const token = getToken();
      const response = await fetch(
        `${API_BASE}/events/${workshopId}/approve-workshop`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        alert("Workshop approved successfully!");
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        alert(data.message || "Failed to approve workshop");
      }
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = (workshop) => {
    console.log("Opening reject modal for workshop:", workshop._id);
    setSelectedWorkshop(workshop);
    setRejectionReason("");
    setShowRejectModal(true);
  };

  const submitRejection = async () => {
    console.log("Submitting rejection for workshop:", selectedWorkshop?._id);
    if (!selectedWorkshop) return;

    setProcessingId(selectedWorkshop._id);
    try {
      const token = getToken();
      console.log("Sending rejection request...");
      const response = await fetch(
        `${API_BASE}/events/${selectedWorkshop._id}/reject-workshop`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reason: rejectionReason }),
        }
      );

      console.log("Rejection response status:", response.status);
      if (response.ok) {
        alert("Workshop rejected successfully!");
        setShowRejectModal(false);
        setSelectedWorkshop(null);
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        console.error("Rejection failed:", data);
        alert(data.message || "Failed to reject workshop");
      }
    } catch (err) {
      console.error("Rejection error:", err);
      alert("Error: " + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRequestEdits = (workshop) => {
    console.log("Opening request edits modal for workshop:", workshop._id);
    setSelectedWorkshop(workshop);
    setEditFeedback("");
    setShowEditRequestModal(true);
  };

  const submitEditRequest = async () => {
    console.log("Submitting edit request for workshop:", selectedWorkshop?._id);
    if (!selectedWorkshop) return;
    if (!editFeedback.trim()) {
      alert("Please provide feedback for the professor");
      return;
    }

    setProcessingId(selectedWorkshop._id);
    try {
      const token = getToken();
      console.log("Sending edit request...");
      const response = await fetch(
        `${API_BASE}/events/${selectedWorkshop._id}/request-edits`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ feedback: editFeedback }),
        }
      );

      console.log("Edit request response status:", response.status);
      if (response.ok) {
        alert("Edit request sent to professor successfully!");
        setShowEditRequestModal(false);
        setSelectedWorkshop(null);
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        console.error("Edit request failed:", data);
        alert(data.message || "Failed to send edit request");
      }
    } catch (err) {
      console.error("Edit request error:", err);
      alert("Error: " + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-green-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-600 to-green-600 text-white shadow-lg">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/events-office/dashboard")}
              className="btn btn-circle btn-outline hover:bg-white hover:text-teal-600 text-white border-white"
            >
              <FaArrowLeft />
            </button>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <FaCalendarAlt /> Pending Workshop Approvals
              </h1>
              <p className="text-teal-100 mt-1">
                Review and approve workshops submitted by professors
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Statistics */}
        <div className="stats shadow mb-6 bg-white">
          <div className="stat">
            <div className="stat-title">Pending Workshops</div>
            <div className="stat-value text-yellow-600">{workshops.length}</div>
            <div className="stat-desc">Awaiting review</div>
          </div>
        </div>

        {/* Workshops List */}
        {workshops.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <FaCalendarAlt className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">
              No Pending Workshops
            </h3>
            <p className="text-gray-500">All workshops have been reviewed!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workshops.map((workshop) => (
              <div
                key={workshop._id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden flex flex-col ring-4 ring-yellow-400"
              >
                {/* Workshop Header */}
                <div className="p-4 bg-gradient-to-r from-orange-400 to-yellow-400">
                  <div className="flex items-start justify-between">
                    <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700">
                      workshop
                    </span>
                  </div>
                </div>

                {/* Workshop Body */}
                <div className="p-6 flex flex-col justify-between h-full">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                      {workshop.title}
                    </h3>
                    {workshop.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {workshop.description}
                      </p>
                    )}
                    <div className="space-y-2 mb-4">
                      {workshop.location && (
                        <div className="flex items-center text-sm text-gray-500">
                          <FaMapMarkerAlt className="mr-2 text-teal-500" />
                          {workshop.location}
                        </div>
                      )}
                      <div className="flex items-center text-sm text-gray-500">
                        <FaClock className="mr-2 text-teal-500" />
                        {formatDate(workshop.startAt)}
                      </div>
                      {workshop.attendees && (
                        <div className="flex items-center text-sm text-gray-500">
                          <FaUsers className="mr-2 text-teal-500" />
                          <span>
                            {workshop.attendees.length}{" "}
                            {workshop.attendees.length === 1
                              ? "attendee"
                              : "attendees"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Workshop Creator Info */}
                    {workshop.createdBy && (
                      <div className="flex items-center text-sm text-gray-500">
                        <span className="mr-2">👨‍🏫</span>
                        Created by:{" "}
                        {typeof workshop.createdBy === "object"
                          ? `${workshop.createdBy.firstName || ""} ${
                              workshop.createdBy.lastName || ""
                            }`.trim() || workshop.createdBy.email
                          : "Professor"}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 space-y-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(workshop._id)}
                        disabled={processingId === workshop._id}
                        className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                      >
                        {processingId === workshop._id
                          ? "Processing..."
                          : "✓ Accept"}
                      </button>
                      <button
                        onClick={() => handleReject(workshop)}
                        disabled={processingId === workshop._id}
                        className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                      >
                        ✗ Reject
                      </button>
                    </div>
                    <button
                      onClick={() => handleRequestEdits(workshop)}
                      disabled={processingId === workshop._id}
                      className="w-full px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold rounded-lg transition disabled:opacity-50"
                    >
                      ✎ Request Edits
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div
              className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
              onClick={() => {
                console.log("Backdrop clicked");
                setShowRejectModal(false);
                setSelectedWorkshop(null);
              }}
            ></div>

            {/* Modal panel */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full relative z-50">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Reject Workshop
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Are you sure you want to reject "{selectedWorkshop?.title}"?
                </p>

                <div className="form-control">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason (Optional)
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    rows="4"
                    placeholder="Explain why this workshop is being rejected..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  ></textarea>
                </div>
              </div>

              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-3">
                <button
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                  onClick={() => {
                    console.log("Reject button clicked in modal");
                    submitRejection();
                  }}
                  disabled={processingId}
                >
                  {processingId ? "Processing..." : "Reject Workshop"}
                </button>
                <button
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                  onClick={() => {
                    console.log("Cancel button clicked");
                    setShowRejectModal(false);
                    setSelectedWorkshop(null);
                  }}
                  disabled={processingId}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Edits Modal */}
      {showEditRequestModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div
              className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
              onClick={() => {
                console.log("Backdrop clicked");
                setShowEditRequestModal(false);
                setSelectedWorkshop(null);
              }}
            ></div>

            {/* Modal panel */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full relative z-50">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Request Edits
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Provide feedback to the professor for "
                  {selectedWorkshop?.title}"
                </p>

                <div className="form-control">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Feedback <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                    rows="4"
                    placeholder="Describe what needs to be changed or improved..."
                    value={editFeedback}
                    onChange={(e) => setEditFeedback(e.target.value)}
                    required
                  ></textarea>
                  {!editFeedback.trim() && (
                    <p className="mt-1 text-xs text-gray-500">
                      Please provide feedback to send this request
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-3">
                <button
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-yellow-600 text-base font-medium text-white hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                  onClick={() => {
                    console.log("Send Feedback button clicked in modal");
                    submitEditRequest();
                  }}
                  disabled={processingId || !editFeedback.trim()}
                >
                  {processingId ? "Sending..." : "Send Feedback"}
                </button>
                <button
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                  onClick={() => {
                    console.log("Cancel button clicked");
                    setShowEditRequestModal(false);
                    setSelectedWorkshop(null);
                  }}
                  disabled={processingId}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
