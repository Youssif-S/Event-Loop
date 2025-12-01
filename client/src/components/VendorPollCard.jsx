import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaClock, FaVoteYea, FaChartBar, FaCheckCircle, FaStore } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorPollCard({ poll, onVoteSubmitted }) {
  const navigate = useNavigate();
  const [selectedOption, setSelectedOption] = useState(poll.userVote);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [localPoll, setLocalPoll] = useState(poll);

  const isExpired = new Date(localPoll.endDate) <= new Date();
  const isClosed = localPoll.status === 'closed' || isExpired;
  const hasVoted = localPoll.hasVoted;
  const showResults = hasVoted || isClosed;

  // Calculate time remaining
  const getTimeRemaining = () => {
    const now = new Date();
    const end = new Date(localPoll.endDate);
    const diff = end - now;

    if (diff <= 0) return 'Ended';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  const handleVote = async () => {
    if (selectedOption === null || selectedOption === undefined) {
      setError('Please select an option');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/vendor-polls/${localPoll._id}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ optionIndex: selectedOption })
      });

      const data = await response.json();

      if (response.ok) {
        setLocalPoll(data.poll);
        if (onVoteSubmitted) {
          onVoteSubmitted(data.poll);
        }
      } else {
        setError(data.message || 'Failed to submit vote');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getWinningOption = () => {
    if (!showResults || !localPoll.options) return null;
    let maxVotes = 0;
    let winnerIndex = -1;
    localPoll.options.forEach((opt, idx) => {
      if (opt.voteCount > maxVotes) {
        maxVotes = opt.voteCount;
        winnerIndex = idx;
      }
    });
    return winnerIndex;
  };

  const winnerIndex = getWinningOption();

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-all duration-300">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-xl font-bold mb-2">{localPoll.title}</h3>
            {localPoll.description && (
              <p className="text-purple-100 text-sm">{localPoll.description}</p>
            )}
          </div>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            isClosed 
              ? 'bg-gray-500 text-white' 
              : 'bg-green-400 text-green-900'
          }`}>
            {isClosed ? 'Closed' : 'Active'}
          </div>
        </div>
        
        {/* Time remaining */}
        <div className="mt-4 flex items-center gap-2 text-purple-100">
          <FaClock className="text-lg" />
          <span className="text-sm">
            {isClosed ? (
              `Ended on ${new Date(localPoll.endDate).toLocaleDateString()}`
            ) : (
              <>
                Ends: {new Date(localPoll.endDate).toLocaleDateString()} • {getTimeRemaining()}
              </>
            )}
          </span>
        </div>
      </div>

      {/* Options */}
      <div className="p-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {localPoll.options.map((option, index) => {
            const isSelected = selectedOption === index;
            const isUserVote = localPoll.userVote === index;
            const isWinner = winnerIndex === index && showResults;
            const percentage = option.percentage || 0;

            return (
              <div
                key={index}
                className={`relative rounded-xl border-2 transition-all duration-300 overflow-hidden ${
                  isSelected && !showResults
                    ? 'border-purple-500 bg-purple-50'
                    : isWinner
                    ? 'border-green-500 bg-green-50'
                    : isUserVote && showResults
                    ? 'border-purple-400 bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300'
                } ${!isClosed && !showResults ? 'cursor-pointer' : ''}`}
                onClick={() => {
                  if (!isClosed && !submitting) {
                    setSelectedOption(index);
                    setError('');
                  }
                }}
              >
                {/* Progress bar background (only show when results visible) */}
                {showResults && (
                  <div
                    className={`absolute inset-0 transition-all duration-500 ${
                      isWinner ? 'bg-green-200' : 'bg-gray-100'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                )}

                <div className="relative p-4 flex items-center justify-between z-10">
                  <div className="flex items-center gap-3 flex-1">
                    {/* Radio button (only when voting) */}
                    {!showResults && (
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isSelected ? 'border-purple-500 bg-purple-500' : 'border-gray-300'
                      }`}>
                        {isSelected && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                    )}

                    {/* Vendor icon */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isWinner ? 'bg-green-500 text-white' : 'bg-purple-100 text-purple-600'
                    }`}>
                      <FaStore className="text-lg" />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-800">
                          {option.vendorName}
                        </span>
                        {isUserVote && showResults && (
                          <span className="text-xs bg-purple-500 text-white px-2 py-0.5 rounded-full">
                            Your vote
                          </span>
                        )}
                        {isWinner && (
                          <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                            <FaCheckCircle /> Leading
                          </span>
                        )}
                      </div>
                      {option.description && (
                        <p className="text-sm text-gray-500 mt-0.5">{option.description}</p>
                      )}
                    </div>
                  </div>

                  {/* Vote count (only show when results visible) */}
                  {showResults && (
                    <div className="text-right ml-4">
                      <div className="text-2xl font-bold text-gray-800">{percentage}%</div>
                      <div className="text-xs text-gray-500">{option.voteCount} votes</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Total votes (only when results visible) */}
        {showResults && localPoll.totalVotes !== undefined && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <FaChartBar />
              <span>Total votes: <strong className="text-gray-700">{localPoll.totalVotes}</strong></span>
            </div>
            {hasVoted && !isClosed && (
              <span className="text-purple-600">You can change your vote</span>
            )}
          </div>
        )}

        {/* Vote button */}
        {!isClosed && (
          <div className="mt-6">
            <button
              onClick={handleVote}
              disabled={submitting || selectedOption === null || selectedOption === undefined}
              className={`w-full py-3 px-6 rounded-xl font-semibold text-white transition-all duration-300 flex items-center justify-center gap-2 ${
                submitting || selectedOption === null || selectedOption === undefined
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 hover:shadow-lg transform hover:-translate-y-0.5'
              }`}
            >
              {submitting ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Submitting...
                </>
              ) : (
                <>
                  <FaVoteYea />
                  {hasVoted ? 'Change Vote' : 'Submit Vote'}
                </>
              )}
            </button>
          </div>
        )}

        {/* Message for closed polls */}
        {isClosed && !hasVoted && (
          <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center text-gray-500 text-sm">
            This poll has ended. You did not vote.
          </div>
        )}
      </div>
    </div>
  );
}
