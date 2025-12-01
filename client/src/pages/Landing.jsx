import React from 'react';
import { useNavigate } from 'react-router-dom';
<<<<<<< HEAD
import Navbar from '../components/common/Navbar';
=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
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
<<<<<<< HEAD
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 relative overflow-hidden font-sans">
      {/* Animated Background Elements (Blobs) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-20 left-40 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{ animationDelay: '4s' }}></div>
      </div>

      <Navbar />

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20 relative z-10">
        <div className="text-center max-w-5xl mx-auto space-y-8 animate-fadeIn">
          <div className="inline-block mb-4">
            <span className="px-4 py-2 rounded-full bg-primary/10 text-primary font-bold text-sm uppercase tracking-wider border border-primary/20">
              The Official Campus Event Platform
            </span>
          </div>
          <h1 className="text-6xl md:text-8xl font-black text-gray-900 mb-6 tracking-tight leading-tight">
            Discover. <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Connect.</span><br />
            Experience.
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
            Your gateway to discovering, creating, and participating in campus events at GUC. Join the community today!
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <button
              onClick={() => navigate('/register')}
              className="btn btn-primary btn-lg rounded-full px-10 text-lg shadow-xl shadow-primary/30 hover:scale-105 transition-transform duration-300 border-none bg-gradient-to-r from-primary to-primary-focus text-white"
            >
              <span className="flex items-center gap-2 font-bold">
                Get Started
                <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-outline btn-lg rounded-full px-10 text-lg hover:bg-base-100 hover:text-primary border-2 border-base-300 hover:border-primary transition-all duration-300 bg-white/50 backdrop-blur-sm"
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 max-w-7xl mx-auto">
          <div className="bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-xl p-10 text-center transform hover:scale-105 transition-all duration-300 border border-white/50 hover:border-primary/20 group">
            <div className="w-20 h-20 bg-green-100 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-6 transition-transform duration-300">
              <FaCalendarAlt className="text-4xl text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Discover Events</h3>
            <p className="text-gray-600 text-lg leading-relaxed">
              Browse workshops, conferences, trips, and bazaars happening on campus
            </p>
          </div>

          <div className="bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-xl p-10 text-center transform hover:scale-105 transition-all duration-300 border border-white/50 hover:border-primary/20 group">
            <div className="w-20 h-20 bg-blue-100 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-6 transition-transform duration-300">
              <FaTicketAlt className="text-4xl text-blue-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Easy Registration</h3>
            <p className="text-gray-600 text-lg leading-relaxed">
              Register for events seamlessly with integrated payment and confirmation
            </p>
          </div>

          <div className="bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-xl p-10 text-center transform hover:scale-105 transition-all duration-300 border border-white/50 hover:border-primary/20 group">
            <div className="w-20 h-20 bg-purple-100 rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:rotate-6 transition-transform duration-300">
              <FaUsers className="text-4xl text-purple-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Connect & Engage</h3>
            <p className="text-gray-600 text-lg leading-relaxed">
              Rate events, leave comments, and stay connected with the campus community
            </p>
          </div>
        </div>

        {/* Event Types Section */}
        <div className="mt-32">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-6 tracking-tight">
              Explore Event Types
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Find the perfect event for your interests, from academic workshops to fun campus trips.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {[
              { icon: FaLaptopCode, color: 'blue', title: 'Workshops', desc: 'Hands-on learning' },
              { icon: FaChalkboardTeacher, color: 'purple', title: 'Conferences', desc: 'Academic events' },
              { icon: FaBus, color: 'green', title: 'Trips', desc: 'Campus adventures' },
              { icon: FaStore, color: 'orange', title: 'Bazaars', desc: 'Shop & discover' }
            ].map((item, index) => (
              <div key={index} className="bg-white rounded-3xl shadow-lg p-8 text-center hover:shadow-2xl transition-all duration-300 cursor-pointer group border border-gray-100 hover:border-primary/20 hover:-translate-y-2">
                <div className={`w-16 h-16 bg-${item.color}-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <item.icon className={`text-3xl text-${item.color}-600`} />
                </div>
                <h4 className="font-bold text-xl text-gray-900 mb-2">{item.title}</h4>
                <p className="text-sm text-gray-600 font-medium">{item.desc}</p>
              </div>
            ))}
=======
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
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
          </div>
        </div>
      </div>

      </div>

      {/* GUC Loyalty Program Section - Contained width with rounded corners */}
      <div className="container mx-auto px-4 mt-32">
        <section className="py-16 shadow-2xl rounded-[3rem]" style={{ background: 'linear-gradient(to right, #f59e0b, #ea580c)' }}>
          <div className="max-w-5xl mx-auto px-8">
            <div className="text-center mb-12">
              <div className="flex justify-center items-center gap-4 mb-6">
                <FaGift className="text-6xl animate-bounce" style={{ color: 'white' }} />
                <h2 className="text-5xl md:text-6xl font-black tracking-tight" style={{ color: 'white' }}>
                  GUC Loyalty Program
                </h2>
              </div>
              <p className="text-2xl max-w-3xl mx-auto font-medium" style={{ color: 'rgba(255,255,255,0.9)' }}>
                Exclusive discounts from our partner vendors! Enjoy special offers at local businesses near campus.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              <div className="rounded-3xl p-8 text-center border transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)' }}>
                <FaStore className="text-5xl mx-auto mb-4" style={{ color: 'white' }} />
                <h4 className="text-2xl font-bold mb-2" style={{ color: 'white' }}>50+ Partners</h4>
                <p className="text-lg" style={{ color: 'rgba(255,255,255,0.9)' }}>Local vendors offering exclusive deals</p>
              </div>
              <div className="rounded-3xl p-8 text-center border transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)' }}>
                <FaTag className="text-5xl mx-auto mb-4" style={{ color: 'white' }} />
                <h4 className="text-2xl font-bold mb-2" style={{ color: 'white' }}>Up to 50% Off</h4>
                <p className="text-lg" style={{ color: 'rgba(255,255,255,0.9)' }}>Amazing discounts on products & services</p>
              </div>
              <div className="rounded-3xl p-8 text-center border transition-colors" style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderColor: 'rgba(255,255,255,0.3)' }}>
                <FaCheckCircle className="text-5xl mx-auto mb-4" style={{ color: 'white' }} />
                <h4 className="text-2xl font-bold mb-2" style={{ color: 'white' }}>Easy to Use</h4>
                <p className="text-lg" style={{ color: 'rgba(255,255,255,0.9)' }}>Just show your promo code at checkout</p>
              </div>
            </div>

            <div className="text-center">
              <button
                onClick={() => navigate('/loyalty-programs')}
                className="btn border-none text-xl px-10 py-4 h-auto rounded-full shadow-2xl hover:scale-105 transition-transform font-bold"
                style={{ backgroundColor: 'white', color: '#ea580c' }}
              >
                <FaGift className="mr-2" />
                Browse Loyalty Discounts
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Continue with container for remaining sections */}
      <div className="container mx-auto px-4 py-20 relative z-10">

        {/* Statistics Section */}
        <div className="mt-32 max-w-7xl mx-auto px-4">
          <div className="bg-gray-900 rounded-[3rem] shadow-2xl p-16 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary rounded-full mix-blend-overlay filter blur-3xl opacity-20"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary rounded-full mix-blend-overlay filter blur-3xl opacity-20"></div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-center relative z-10">
              {[
                { val: '500+', label: 'Events Hosted' },
                { val: '10K+', label: 'Active Users' },
                { val: '50+', label: 'Vendors' },
                { val: '4.9', label: 'Average Rating' }
              ].map((stat, i) => (
                <div key={i} className="space-y-2">
                  <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">{stat.val}</div>
                  <div className="text-xl font-medium text-gray-400">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* User Roles Section */}
        <div className="mt-32">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-6 tracking-tight">
              Built for Everyone
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Tailored experiences for each member of the GUC community
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto px-4">
            {[
              { title: 'Students', icon: FaUserGraduate, color: 'blue', features: ['Browse and register for events', 'Track your event history', 'Rate and review events'] },
              { title: 'Faculty & Staff', icon: FaUserTie, color: 'purple', features: ['Create and manage events', 'Track attendance and analytics', 'Engage with participants'] },
              { title: 'Vendors', icon: FaShoppingBag, color: 'green', features: ['Showcase products at bazaars', 'Manage booth applications', 'Connect with students'] }
            ].map((role, i) => (
              <div key={i} className={`bg-gradient-to-br from-${role.color}-50 to-${role.color}-100/50 rounded-[2.5rem] shadow-lg p-10 hover:shadow-2xl transition-all duration-300 border border-${role.color}-100`}>
                <div className={`w-20 h-20 bg-${role.color}-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-${role.color}-600/30`}>
                  <role.icon className="text-4xl text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-900 mb-6">{role.title}</h3>
                <ul className="space-y-4 text-gray-700">
                  {role.features.map((feat, j) => (
                    <li key={j} className="flex items-start gap-3">
                      <FaCheckCircle className={`text-${role.color}-600 mt-1 flex-shrink-0 text-xl`} />
                      <span className="font-medium text-lg">{feat}</span>
                    </li>
                  ))}
                </ul>
=======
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
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
              </div>
            ))}
          </div>
        </div>
<<<<<<< HEAD

        {/* CTA Section */}
        <div className="mt-32 mb-20 max-w-5xl mx-auto px-4">
          <div className="bg-white rounded-[3rem] shadow-2xl p-16 text-center border border-gray-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-secondary to-accent"></div>
            <h2 className="text-5xl font-black text-gray-900 mb-6">
              Ready to Join?
            </h2>
            <p className="text-2xl text-gray-600 mb-10 max-w-3xl mx-auto">
              Whether you're a student, faculty member, or vendor, Event Loop has something for everyone.
            </p>
            <button
              onClick={() => navigate('/register')}
              className="btn btn-primary btn-lg rounded-full px-12 py-4 h-auto text-xl shadow-xl shadow-primary/30 hover:scale-105 transition-transform"
            >
              Create Your Account
            </button>
=======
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
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
          </div>
        </div>
      </div>
    </div>
  );
}