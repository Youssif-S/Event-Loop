import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_BASE}/users/wallet`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setBalance(data.balance);
        setTransactions(data.transactions || []);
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
      case 'refund':
      case 'credit':
        return {
          bg: 'bg-green-50',
          border: 'border-green-200',
          icon: 'text-green-600',
          amount: 'text-green-600'
        };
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

        {/* Transaction History */}
        <div className="bg-white rounded-3xl shadow-xl p-8 md:p-12">
          <div className="flex items-center gap-3 mb-8">
            <FaReceipt className="text-3xl text-gray-700" />
            <h2 className="text-3xl font-bold text-gray-900">Transaction History</h2>
          </div>
          
          {error && (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-6 mb-6">
              <p className="text-red-600 font-semibold">{error}</p>
            </div>
          )}

          {transactions.length === 0 ? (
            <div className="text-center py-20">
              <FaInbox className="text-8xl text-gray-300 mx-auto mb-6" />
              <h3 className="text-2xl font-bold text-gray-900 mb-3">No transactions yet</h3>
              <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
                Your wallet transactions will appear here when you receive refunds or make payments
              </p>
              <button
                onClick={() => navigate('/events/browse')}
                className="btn bg-primary hover:bg-primary-dark text-white border-primary hover:border-primary-dark px-8 py-3 text-lg"
              >
                Browse Events
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction, index) => {
                const styles = getTransactionStyles(transaction.type);
                return (
                  <div 
                    key={index}
                    className={`${styles.bg} border-2 ${styles.border} rounded-2xl p-6 hover:shadow-lg transition-all duration-300`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-14 h-14 ${styles.bg} rounded-xl flex items-center justify-center ${styles.icon} flex-shrink-0`}>
                          {getTransactionIcon(transaction.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xl font-bold text-gray-900 mb-1 capitalize">
                            {transaction.type}
                          </h4>
                          <p className="text-gray-700 mb-2 break-words">
                            {transaction.description}
                          </p>
                          {transaction.eventId && (
                            <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                              <FaCalendar className="flex-shrink-0" />
                              <span className="break-words">
                                Event: {transaction.eventId.title || 'N/A'}
                              </span>
                            </div>
                          )}
                          <p className="text-sm text-gray-500 flex items-center gap-2">
                            <FaCalendar className="flex-shrink-0" />
                            {formatDate(transaction.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className={`text-3xl font-bold ${styles.amount} flex-shrink-0`}>
                        {transaction.type === 'deduction' ? '-' : '+'}
                        {transaction.amount.toFixed(2)} EGP
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}