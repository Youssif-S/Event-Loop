import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import WalletTopUp from '../components/WalletTopUp';
import {
  FaWallet, FaArrowUp, FaArrowDown, FaCoins, FaCalendar, FaReceipt, FaFilter, FaCreditCard, FaHistory
} from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = "http://localhost:4000/api";

export default function Wallet() {
  const navigate = useNavigate();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [showTopUp, setShowTopUp] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 0, totalTransactions: 0, hasMore: false });
  const [filters, setFilters] = useState({ type: 'all', startDate: '', endDate: '' });

  useEffect(() => {
    fetchWallet();
  }, [currentPage, filters]);

  const fetchWallet = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }

      const params = new URLSearchParams({ page: currentPage.toString(), limit: '10' });
      if (filters.type !== 'all') params.append('type', filters.type);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      const response = await fetch(`${API_BASE}/users/wallet?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setBalance(data.balance);
        setTransactions(data.transactions || []);
        setPagination(data.pagination || { totalPages: 0, totalTransactions: 0, hasMore: false });
      } else {
        toast.error('Failed to fetch wallet data');
      }
    } catch (err) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'refund': case 'credit': return <FaArrowUp />;
      case 'deduction': return <FaArrowDown />;
      default: return <FaCoins />;
    }
  };

  const getTransactionStyles = (type) => {
    switch (type) {
      case 'topup': return { bg: 'bg-purple-100', text: 'text-purple-600', iconBg: 'bg-purple-200' };
      case 'refund': case 'credit': return { bg: 'bg-green-100', text: 'text-green-600', iconBg: 'bg-green-200' };
      case 'payment': case 'deduction': return { bg: 'bg-red-100', text: 'text-red-600', iconBg: 'bg-red-200' };
      default: return { bg: 'bg-blue-100', text: 'text-blue-600', iconBg: 'bg-blue-200' };
    }
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="min-h-[50vh] flex justify-center items-center">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black mb-2">My Wallet</h1>
          <p className="text-base-content/60 text-lg">Manage your funds and transactions</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Balance Card (Credit Card Style) */}
        <div className="lg:col-span-2">
          <div className="card bg-gradient-to-br from-neutral to-neutral-focus text-neutral-content shadow-2xl rounded-[2.5rem] overflow-hidden relative h-full min-h-[300px]">
            {/* Abstract Shapes */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/20 rounded-full -ml-10 -mb-10 blur-2xl"></div>

            <div className="card-body p-10 justify-between relative z-10">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-2xl">
                    <FaWallet />
                  </div>
                  <span className="text-lg font-medium opacity-80">Current Balance</span>
                </div>
                <div className="badge badge-outline text-white border-white/30 p-3">Active</div>
              </div>

              <div className="my-6">
                <h2 className="text-6xl font-black tracking-tight">{balance.toFixed(2)} <span className="text-2xl font-normal opacity-60">EGP</span></h2>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setShowTopUp(true)}
                  className="btn btn-primary btn-lg rounded-full px-8 shadow-lg shadow-primary/30 border-0 bg-gradient-to-r from-primary to-secondary hover:scale-105 transition-transform"
                >
                  <FaCreditCard className="mr-2" /> Top Up
                </button>
                <button className="btn btn-ghost btn-lg rounded-full text-white hover:bg-white/10">
                  <FaHistory className="mr-2" /> Analytics
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="space-y-6">
          <div className="card bg-base-100 shadow-xl border border-base-200 rounded-[2rem]">
            <div className="card-body flex-row items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-green-100 text-green-600 flex items-center justify-center text-2xl">
                <FaArrowUp />
              </div>
              <div>
                <p className="text-sm font-bold text-base-content/50 uppercase">Total Refunds</p>
                <p className="text-2xl font-black">
                  {transactions.filter(t => ['refund', 'credit'].includes(t.type)).reduce((sum, t) => sum + t.amount, 0).toFixed(0)} <span className="text-sm font-normal">EGP</span>
                </p>
              </div>
            </div>
          </div>
          <div className="card bg-base-100 shadow-xl border border-base-200 rounded-[2rem]">
            <div className="card-body flex-row items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center text-2xl">
                <FaArrowDown />
              </div>
              <div>
                <p className="text-sm font-bold text-base-content/50 uppercase">Total Spent</p>
                <p className="text-2xl font-black">
                  {transactions.filter(t => t.type === 'deduction').reduce((sum, t) => sum + t.amount, 0).toFixed(0)} <span className="text-sm font-normal">EGP</span>
                </p>
              </div>
            </div>
          </div>
          <div className="card bg-base-100 shadow-xl border border-base-200 rounded-[2rem]">
            <div className="card-body flex-row items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-2xl">
                <FaReceipt />
              </div>
              <div>
                <p className="text-sm font-bold text-base-content/50 uppercase">Transactions</p>
                <p className="text-2xl font-black">{pagination.totalTransactions}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="card bg-base-100 shadow-xl border border-base-200 rounded-[2.5rem]">
        <div className="card-body p-8">
          <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
            <h3 className="text-2xl font-bold flex items-center gap-3">
              <FaHistory className="text-primary" /> Transaction History
            </h3>

            {/* Filters */}
            <div className="flex gap-2">
              <select
                className="select select-bordered rounded-full bg-base-200/50 focus:bg-white"
                value={filters.type}
                onChange={(e) => { setFilters({ ...filters, type: e.target.value }); setCurrentPage(1); }}
              >
                <option value="all">All Types</option>
                <option value="topup">Top Up</option>
                <option value="payment">Payment</option>
                <option value="refund">Refund</option>
              </select>
              <button className="btn btn-circle btn-ghost">
                <FaFilter />
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {transactions.length === 0 ? (
              <div className="text-center py-10 opacity-50">No transactions found</div>
            ) : (
              transactions.map((txn, idx) => {
                const styles = getTransactionStyles(txn.type);
                return (
                  <div key={idx} className="flex items-center justify-between p-4 hover:bg-base-200/50 rounded-2xl transition-colors group cursor-default">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl ${styles.bg} ${styles.text} flex items-center justify-center text-xl`}>
                        {getTransactionIcon(txn.type)}
                      </div>
                      <div>
                        <p className="font-bold text-lg">{txn.description || txn.type}</p>
                        <p className="text-sm text-base-content/50 flex items-center gap-2">
                          <FaCalendar className="text-xs" /> {formatDate(txn.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className={`text-lg font-black ${styles.text}`}>
                      {['topup', 'refund', 'credit'].includes(txn.type) ? '+' : '-'} {txn.amount.toFixed(2)}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="join grid grid-cols-2 mt-8 max-w-xs mx-auto">
              <button
                className="join-item btn btn-outline"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                Previous
              </button>
              <button
                className="join-item btn btn-outline"
                disabled={!pagination.hasMore}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {showTopUp && (
        <WalletTopUp
          onSuccess={(data) => {
            setShowTopUp(false);
            toast.success(`Top up successful! New balance: ${data.newBalance} EGP`);
            fetchWallet();
          }}
          onCancel={() => setShowTopUp(false)}
          token={localStorage.getItem('token')}
        />
      )}
    </div>
  );
}