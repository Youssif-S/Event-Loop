import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import WalletTopUp from '../components/WalletTopUp';

import { 
  FaWallet, 
  FaArrowUp, 
  FaArrowDown, 
  FaCoins,
  FaCalendar,
  FaReceipt,
  FaInbox,
  FaArrowLeft
} from 'react-icons/fa';

const API_BASE = "http://localhost:4000/api";

export default function Wallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [showTopUp, setShowTopUp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 0,
    totalTransactions: 0,
    hasMore: false
  });
  const [filters, setFilters] = useState({
    type: 'all',
    startDate: '',
    endDate: ''
  });

  const navigate = useNavigate();

  useEffect(() => {
    fetchWallet();
  }, [currentPage, filters]);

  const getToken = () => {
    return localStorage.getItem('token');
  };

  const fetchWallet = async () => {
    setLoading(true);
    setError("");
    try {
      const authToken = getToken();
      if (!authToken) {
        navigate('/login');
        return;
      }

      // Build query string with filters
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10'
      });

      if (filters.type !== 'all') {
        params.append('type', filters.type);
      }
      if (filters.startDate) {
        params.append('startDate', filters.startDate);
      }
      if (filters.endDate) {
        params.append('endDate', filters.endDate);
      }

      const response = await fetch(`${API_BASE}/users/wallet?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Wallet data received:', data); // Add this
        setBalance(data.balance);
        setTransactions(data.transactions || []);
        setPagination(data.pagination || {
          totalPages: 0,
          totalTransactions: 0,
          hasMore: false
        });
      } else {
        setError('Failed to fetch wallet data');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'refund':
      case 'credit':
        return <FaArrowUp className="text-2xl" />;
      case 'deduction':
        return <FaArrowDown className="text-2xl" />;
      default:
        return <FaCoins className="text-2xl" />;
    }
  };

  const getTransactionStyles = (type) => {
    switch (type) {
      case 'topup':
        return {
          bg: 'bg-purple-50',
          border: 'border-purple-200',
          icon: 'text-purple-600',
          amount: 'text-purple-600'
        };
      case 'refund':
      case 'credit':
        return {
          bg: 'bg-green-50',
          border: 'border-green-200',
          icon: 'text-green-600',
          amount: 'text-green-600'
        };
      case 'payment':
      case 'deduction':
        return {
          bg: 'bg-red-50',
          border: 'border-red-200',
          icon: 'text-red-600',
          amount: 'text-red-600'
        };
      default:
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-200',
          icon: 'text-blue-600',
          amount: 'text-blue-600'
        };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading your wallet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-600 hover:text-primary transition-colors mb-8 group"
        >
          <FaArrowLeft className="text-xl group-hover:-translate-x-1 transition-transform" />
          <span className="text-lg font-semibold">Back to Dashboard</span>
        </button>
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <FaWallet className="text-5xl text-primary" />
            <h1 className="text-5xl font-bold text-gray-900">My Wallet</h1>
          </div>
          <p className="text-xl text-gray-600">
            Track your balance and transaction history
          </p>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-primary to-primary-dark rounded-3xl shadow-2xl p-12 mb-12 text-white relative overflow-hidden">
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <FaCoins className="text-4xl opacity-90" />
              <p className="text-xl opacity-90">Available Balance</p>
            </div>
            <div className="text-6xl font-bold mb-2">
              {balance.toFixed(2)} EGP
            </div>
            <p className="text-lg opacity-80">
              Ready to use for event registrations
            </p>
          </div>

          {/* Top-Up Button */}
          <button
            onClick={() => setShowTopUp(true)}
            className="mt-4 w-full px-6 py-3 bg-green-100 text-green-800 font-semibold rounded-xl hover:bg-green-200 transition-all shadow-lg flex items-center justify-center gap-2 border-2 border-green-200"
          >
            <span className="text-xl">💳</span>
            <span>Top Up with Card</span>
          </button>
          {/* Top-Up Modal */}
          {showTopUp && (
            <WalletTopUp
              onSuccess={(data) => {
                setShowTopUp(false);
                alert(`Successfully added to wallet!\n\nNew Balance: ${data.newBalance} EGP`);
                // Refresh wallet data
                window.location.reload();
              }}
              onCancel={() => setShowTopUp(false)}
              token={getToken()}
            />
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-green-100 rounded-xl flex items-center justify-center">
                <FaArrowUp className="text-2xl text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Refunds</p>
                <p className="text-2xl font-bold text-gray-900">
                  {transactions
                    .filter(t => t.type === 'refund' || t.type === 'credit')
                    .reduce((sum, t) => sum + t.amount, 0)
                    .toFixed(2)} EGP
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center">
                <FaArrowDown className="text-2xl text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  {transactions
                    .filter(t => t.type === 'deduction')
                    .reduce((sum, t) => sum + t.amount, 0)
                    .toFixed(2)} EGP
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                <FaReceipt className="text-2xl text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {transactions.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Filter Transactions</h3>
          
          <div className="grid md:grid-cols-3 gap-4">
            {/* Transaction Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type
              </label>
              <select
                value={filters.type}
                onChange={(e) => {
                  setFilters({ ...filters, type: e.target.value });
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Transactions</option>
                <option value="topup">Top-Ups</option>
                <option value="payment">Payments</option>
                <option value="refund">Refunds</option>
              </select>
            </div>

            {/* Start Date Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                From Date
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => {
                  setFilters({ ...filters, startDate: e.target.value });
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* End Date Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                To Date
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => {
                  setFilters({ ...filters, endDate: e.target.value });
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Clear Filters Button */}
          {(filters.type !== 'all' || filters.startDate || filters.endDate) && (
            <button
              onClick={() => {
                setFilters({ type: 'all', startDate: '', endDate: '' });
                setCurrentPage(1);
              }}
              className="mt-4 px-4 py-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Transaction History Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-900">Transaction History</h3>
            <span className="text-sm text-gray-500">
              Showing {transactions.length} of {pagination.totalTransactions}
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📭</div>
              <p className="text-gray-500">No transactions found</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {transactions.map((txn, index) => {
                  const styles = getTransactionStyles(txn.type);
                  return (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-4 rounded-xl border-2 ${styles.bg} ${styles.border} hover:shadow-md transition-all`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${styles.icon}`}>
                          {getTransactionIcon(txn.type)}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">
                            {txn.description || txn.type}
                          </p>
                          <p className="text-sm text-gray-500 flex items-center gap-2">
                            <FaCalendar className="text-xs" />
                            {formatDate(txn.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className={`text-xl font-bold ${styles.amount}`}>
                        {txn.type === 'topup' || txn.type === 'refund' || txn.type === 'credit' ? '+' : '-'}
                        {txn.amount.toFixed(2)} EGP
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Previous Button */}
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors"
                >
                  ← Previous
                </button>

                  {/* Page Numbers + Manual Input */}
                  <div className="flex items-center gap-3">
                    {/* Page Number Buttons */}
                    <div className="flex items-center gap-2">
                      {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                        let pageNum;
                        if (pagination.totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= pagination.totalPages - 2) {
                          pageNum = pagination.totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-10 h-10 rounded-lg font-semibold transition-colors ${
                              currentPage === pageNum
                                ? 'bg-primary text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    {/* Manual Page Input */}
                    <div className="flex items-center gap-2 ml-2">
                      <span className="text-sm text-gray-600 hidden sm:inline">Go to:</span>
                      <input
                        type="number"
                        min="1"
                        max={pagination.totalPages}
                        placeholder={currentPage}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const pageNum = parseInt(e.target.value);
                            if (pageNum >= 1 && pageNum <= pagination.totalPages) {
                              setCurrentPage(pageNum);
                              e.target.value = '';
                            }
                          }
                        }}
                        className="w-16 px-2 py-1.5 text-center border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none font-semibold text-sm"
                      />
                      <span className="text-sm text-gray-500">/ {pagination.totalPages}</span>
                    </div>
                  </div>
                  {/* Next Button */}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(pagination.totalPages, prev + 1))}
                    disabled={!pagination.hasMore}
                    className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}