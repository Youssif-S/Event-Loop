import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaCalendarAlt,
  FaUsers,
  FaTicketAlt,
  FaArrowRight,
  FaLaptopCode,
  FaBus,
  FaStore,
  FaChalkboardTeacher,
  FaUserGraduate,
  FaUserTie,
  FaShoppingBag,
  FaCheckCircle,
  FaGift
} from 'react-icons/fa';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-base-100 font-sans">
      {/* Hero Section */}
      <div className="hero min-h-[85vh] relative overflow-hidden bg-base-100">
        {/* Background Blobs */}
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-secondary/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

        <div className="hero-content text-center relative z-10">
          <div className="max-w-4xl">
            <div className="badge badge-secondary badge-outline mb-6 px-4 py-3 text-sm font-bold rounded-full uppercase tracking-wider">
              The Official Campus Event Platform
            </div>
            <h1 className="text-6xl md:text-8xl font-black mb-8 text-base-content tracking-tight leading-none">
              Discover. <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Connect.</span> Experience.
            </h1>
            <p className="py-6 text-xl md:text-2xl text-base-content/60 mb-10 max-w-2xl mx-auto leading-relaxed">
              Your gateway to discovering, creating, and participating in campus events at GUC.
              Join the community today!
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
              <button
                onClick={() => navigate('/register')}
                className="btn btn-primary btn-lg h-16 px-10 rounded-full text-lg font-bold shadow-xl shadow-primary/30 hover:scale-105 hover:shadow-2xl transition-all duration-300"
              >
                Get Started
                <FaArrowRight />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="btn btn-outline btn-lg h-16 px-10 rounded-full text-lg font-bold border-2 hover:bg-base-content hover:text-base-100 hover:border-base-content hover:scale-105 transition-all duration-300"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="py-32 bg-base-100 relative">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20">
            <h2 className="text-5xl font-black mb-6 tracking-tight">Everything You Need</h2>
            <p className="text-xl text-base-content/60">Manage your campus life with ease</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {[
              { icon: FaCalendarAlt, title: 'Discover Events', desc: 'Browse workshops, conferences, trips, and bazaars happening on campus.', color: 'text-primary', bg: 'bg-primary/10' },
              { icon: FaTicketAlt, title: 'Easy Registration', desc: 'Register for events seamlessly with integrated payment and confirmation.', color: 'text-secondary', bg: 'bg-secondary/10' },
              { icon: FaUsers, title: 'Connect & Engage', desc: 'Rate events, leave comments, and stay connected with the campus community.', color: 'text-accent', bg: 'bg-accent/10' }
            ].map((feature, idx) => (
              <div key={idx} className="card bg-base-100 shadow-2xl hover:shadow-3xl transition-all duration-300 hover:-translate-y-2 border border-base-200 rounded-[2.5rem]">
                <div className="card-body items-center text-center p-10">
                  <div className={`w-20 h-20 rounded-[2rem] ${feature.bg} flex items-center justify-center mb-6 rotate-3 group-hover:rotate-6 transition-transform`}>
                    <feature.icon className={`text-4xl ${feature.color}`} />
                  </div>
                  <h2 className="card-title text-2xl font-bold mb-4">{feature.title}</h2>
                  <p className="text-base-content/60 text-lg leading-relaxed">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Event Types */}
      <div className="py-32 bg-base-200/50">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-black text-center mb-16 tracking-tight">Explore Event Types</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { icon: FaLaptopCode, label: 'Workshops', color: 'text-blue-600', bg: 'bg-blue-100' },
              { icon: FaChalkboardTeacher, label: 'Conferences', color: 'text-purple-600', bg: 'bg-purple-100' },
              { icon: FaBus, label: 'Trips', color: 'text-green-600', bg: 'bg-green-100' },
              { icon: FaStore, label: 'Bazaars', color: 'text-orange-600', bg: 'bg-orange-100' },
            ].map((item, index) => (
              <div key={index} className="card bg-base-100 border-2 border-transparent hover:border-primary hover:shadow-xl cursor-pointer transition-all duration-300 group rounded-[2rem]">
                <div className="card-body items-center text-center p-8">
                  <div className={`w-16 h-16 ${item.bg} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300`}>
                    <item.icon className={`text-3xl ${item.color}`} />
                  </div>
                  <h3 className="font-bold text-xl">{item.label}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Loyalty Program Section */}
      <div className="py-32 bg-neutral text-neutral-content relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-secondary via-primary to-transparent"></div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col md:flex-row items-center gap-16">
            <div className="flex-1 space-y-8">
              <div className="flex items-center gap-6">
                <div className="p-4 bg-secondary/20 rounded-2xl">
                  <FaGift className="text-5xl text-secondary" />
                </div>
                <h2 className="text-5xl font-black tracking-tight">Loyalty Program</h2>
              </div>
              <p className="text-2xl opacity-80 leading-relaxed font-light">
                Exclusive discounts from our partner vendors! Enjoy special offers at local businesses near campus.
                Just show your promo code at checkout.
              </p>
              <div className="flex gap-12 pt-4">
                <div>
                  <div className="text-5xl font-black text-secondary mb-1">50+</div>
                  <div className="text-lg opacity-60 font-medium uppercase tracking-wider">Partners</div>
                </div>
                <div>
                  <div className="text-5xl font-black text-secondary mb-1">50%</div>
                  <div className="text-lg opacity-60 font-medium uppercase tracking-wider">Up to Off</div>
                </div>
              </div>
              <button
                onClick={() => navigate('/loyalty-programs')}
                className="btn btn-secondary btn-lg h-16 px-10 rounded-full text-lg font-bold mt-6 shadow-lg shadow-secondary/20 hover:scale-105 transition-transform"
              >
                Browse Discounts
              </button>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-6">
              <div className="card bg-base-100 text-base-content p-8 rotate-6 hover:rotate-0 transition-all duration-500 shadow-2xl rounded-[2rem]">
                <FaStore className="text-5xl text-primary mb-4" />
                <div className="text-xl font-bold">Local Vendors</div>
              </div>
              <div className="card bg-base-100 text-base-content p-8 -rotate-6 hover:rotate-0 transition-all duration-500 mt-12 shadow-2xl rounded-[2rem]">
                <FaShoppingBag className="text-5xl text-secondary mb-4" />
                <div className="text-xl font-bold">Exclusive Deals</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Roles Section */}
      <div className="py-32 bg-base-100">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-black text-center mb-20 tracking-tight">Built for Everyone</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {[
              { title: 'Students', icon: FaUserGraduate, color: 'text-blue-600', bg: 'bg-blue-100', items: ['Browse events', 'Track history', 'Rate & Review'] },
              { title: 'Faculty & Staff', icon: FaUserTie, color: 'text-purple-600', bg: 'bg-purple-100', items: ['Create events', 'Track attendance', 'Analytics'] },
              { title: 'Vendors', icon: FaShoppingBag, color: 'text-green-600', bg: 'bg-green-100', items: ['Showcase products', 'Manage booths', 'Connect'] }
            ].map((role, idx) => (
              <div key={idx} className="card bg-base-100 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 border border-base-200 rounded-[2rem]">
                <div className="card-body p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <div className={`p-4 ${role.bg} rounded-2xl`}>
                      <role.icon className={`text-3xl ${role.color}`} />
                    </div>
                    <h3 className="card-title text-2xl font-bold">{role.title}</h3>
                  </div>
                  <ul className="space-y-4">
                    {role.items.map(item => (
                      <li key={item} className="flex items-center gap-3 text-base-content/70 font-medium text-lg">
                        <FaCheckCircle className="text-success text-xl" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}