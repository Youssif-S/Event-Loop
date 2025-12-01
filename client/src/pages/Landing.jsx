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
  FaBuilding,
  FaUserGraduate,
  FaUserTie,
  FaShoppingBag,
  FaStar,
  FaCheckCircle,
  FaClock,
  FaMapMarkerAlt,
  FaAward,
  FaGift,
  FaTag
} from 'react-icons/fa';
import logo from '/logo.svg';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-12">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <div className="flex justify-center">
            <img src={logo} alt="Event Loop" className="w-full max-w-md md:max-w-lg" />
          </div>
          <p className="text-xl md:text-2xl text-gray-600 mb-12">
            Your gateway to discovering, creating, and participating in campus events at GUC
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={() => navigate('/register')}
              className="btn bg-primary hover:bg-primary-dark text-white border-primary hover:border-primary-dark text-lg group w-full sm:w-52 h-14 flex items-center justify-center"
            >
              <span className="flex items-center gap-2">
                Get Started
                <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-outline border-2 border-primary text-primary hover:bg-primary hover:text-white text-lg w-full sm:w-52 h-14 flex items-center justify-center"
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-all duration-300">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaCalendarAlt className="text-3xl text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Discover Events</h3>
            <p className="text-gray-600">
              Browse workshops, conferences, trips, and bazaars happening on campus
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-all duration-300">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaTicketAlt className="text-3xl text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Easy Registration</h3>
            <p className="text-gray-600">
              Register for events seamlessly with integrated payment and confirmation
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-all duration-300">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaUsers className="text-3xl text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Connect & Engage</h3>
            <p className="text-gray-600">
              Rate events, leave comments, and stay connected with the campus community
            </p>
          </div>
        </div>

        {/* Event Types Section */}
        <div className="mt-24">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Explore Event Types
            </h2>
            <p className="text-xl text-gray-600">
              Find the perfect event for your interests
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-6xl mx-auto">
            <div className="bg-white rounded-xl shadow-md p-6 text-center hover:shadow-xl transition-all duration-300 cursor-pointer group">
              <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-blue-200 transition-colors">
                <FaLaptopCode className="text-2xl text-blue-600" />
              </div>
              <h4 className="font-bold text-gray-900 mb-1">Workshops</h4>
              <p className="text-sm text-gray-600">Hands-on learning</p>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6 text-center hover:shadow-xl transition-all duration-300 cursor-pointer group">
              <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-purple-200 transition-colors">
                <FaChalkboardTeacher className="text-2xl text-purple-600" />
              </div>
              <h4 className="font-bold text-gray-900 mb-1">Conferences</h4>
              <p className="text-sm text-gray-600">Academic events</p>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6 text-center hover:shadow-xl transition-all duration-300 cursor-pointer group">
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-green-200 transition-colors">
                <FaBus className="text-2xl text-green-600" />
              </div>
              <h4 className="font-bold text-gray-900 mb-1">Trips</h4>
              <p className="text-sm text-gray-600">Campus adventures</p>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6 text-center hover:shadow-xl transition-all duration-300 cursor-pointer group">
              <div className="w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3 group-hover:bg-orange-200 transition-colors">
                <FaStore className="text-2xl text-orange-600" />
              </div>
              <h4 className="font-bold text-gray-900 mb-1">Bazaars</h4>
              <p className="text-sm text-gray-600">Shop & discover</p>
            </div>
          </div>
        </div>

        {/* GUC Loyalty Program Section */}
        <div className="mt-24 bg-gradient-to-r from-amber-500 to-orange-500 rounded-3xl shadow-2xl p-12 max-w-6xl mx-auto text-white">
          <div className="text-center mb-8">
            <div className="flex justify-center items-center gap-4 mb-4">
              <FaGift className="text-6xl" />
              <h2 className="text-4xl md:text-5xl font-bold">
                GUC Loyalty Program
              </h2>
            </div>
            <p className="text-xl opacity-90 max-w-3xl mx-auto">
              Exclusive discounts from our partner vendors! Enjoy special offers at local businesses near campus.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white/10 backdrop-blur rounded-xl p-6 text-center">
              <FaStore className="text-4xl mx-auto mb-3" />
              <h4 className="text-xl font-bold mb-2">50+ Partners</h4>
              <p className="opacity-90">Local vendors offering exclusive deals</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl p-6 text-center">
              <FaTag className="text-4xl mx-auto mb-3" />
              <h4 className="text-xl font-bold mb-2">Up to 50% Off</h4>
              <p className="opacity-90">Amazing discounts on products & services</p>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-xl p-6 text-center">
              <FaCheckCircle className="text-4xl mx-auto mb-3" />
              <h4 className="text-xl font-bold mb-2">Easy to Use</h4>
              <p className="opacity-90">Just show your promo code at checkout</p>
            </div>
          </div>
          
          <div className="text-center">
            <button
              onClick={() => navigate('/loyalty-programs')}
              className="btn bg-white text-amber-600 hover:bg-amber-50 border-none text-lg px-8 py-4 shadow-lg"
            >
              <FaGift className="mr-2" />
              Browse Loyalty Discounts
            </button>
          </div>
        </div>

        {/* Statistics Section */}
        <div className="mt-24 bg-gradient-to-r from-primary to-primary-dark rounded-3xl shadow-2xl p-12 max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
            <div className="space-y-2">
              <div className="text-5xl font-bold">500+</div>
              <div className="text-lg opacity-90">Events Hosted</div>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-bold">10K+</div>
              <div className="text-lg opacity-90">Active Users</div>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-bold">50+</div>
              <div className="text-lg opacity-90">Vendors</div>
            </div>
            <div className="space-y-2">
              <div className="text-5xl font-bold">4.9</div>
              <div className="text-lg opacity-90">Average Rating</div>
            </div>
          </div>
        </div>

        {/* User Roles Section */}
        <div className="mt-24">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Built for Everyone
            </h2>
            <p className="text-xl text-gray-600">
              Tailored experiences for each member of the GUC community
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
              <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mb-4">
                <FaUserGraduate className="text-3xl text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Students</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-blue-600 mt-1 flex-shrink-0" />
                  <span>Browse and register for events</span>
                </li>
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-blue-600 mt-1 flex-shrink-0" />
                  <span>Track your event history</span>
                </li>
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-blue-600 mt-1 flex-shrink-0" />
                  <span>Rate and review events</span>
                </li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
              <div className="w-16 h-16 bg-purple-600 rounded-xl flex items-center justify-center mb-4">
                <FaUserTie className="text-3xl text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Faculty & Staff</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-purple-600 mt-1 flex-shrink-0" />
                  <span>Create and manage events</span>
                </li>
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-purple-600 mt-1 flex-shrink-0" />
                  <span>Track attendance and analytics</span>
                </li>
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-purple-600 mt-1 flex-shrink-0" />
                  <span>Engage with participants</span>
                </li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
              <div className="w-16 h-16 bg-green-600 rounded-xl flex items-center justify-center mb-4">
                <FaShoppingBag className="text-3xl text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Vendors</h3>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-green-600 mt-1 flex-shrink-0" />
                  <span>Showcase products at bazaars</span>
                </li>
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-green-600 mt-1 flex-shrink-0" />
                  <span>Manage booth applications</span>
                </li>
                <li className="flex items-start gap-2">
                  <FaCheckCircle className="text-green-600 mt-1 flex-shrink-0" />
                  <span>Connect with students</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* How It Works Section */}
        <div className="mt-24 max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600">
              Get started in three simple steps
            </p>
          </div>
          
          <div className="relative">
      {/* Connection Line removed */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              <div className="text-center relative">
                <div className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4 shadow-lg relative z-10">
                  1
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Create Account</h3>
                <p className="text-gray-600">
                  Sign up with your GUC email and choose your role
                </p>
              </div>

              <div className="text-center relative">
                <div className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4 shadow-lg relative z-10">
                  2
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Explore Events</h3>
                <p className="text-gray-600">
                  Browse upcoming events and find what interests you
                </p>
              </div>

              <div className="text-center relative">
                <div className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4 shadow-lg relative z-10">
                  3
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Join & Engage</h3>
                <p className="text-gray-600">
                  Register for events and participate in campus life
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Testimonials Section */}
        <div className="mt-24">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              What Our Users Say
            </h2>
            <p className="text-xl text-gray-600">
              Hear from the GUC community
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className="text-yellow-400" />
                ))}
              </div>
              <p className="text-gray-700 mb-4 italic">
                "Event Loop made it so easy to find and register for workshops. I've attended 5 events this semester!"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <FaUserGraduate className="text-blue-600 text-xl" />
                </div>
                <div>
                  <div className="font-bold text-gray-900">Sarah Ahmed</div>
                  <div className="text-sm text-gray-600">Computer Science Student</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className="text-yellow-400" />
                ))}
              </div>
              <p className="text-gray-700 mb-4 italic">
                "As a professor, I can now easily organize conferences and track attendees. The platform is intuitive!"
              </p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <FaUserTie className="text-purple-600 text-xl" />
                </div>
                <div>
                  <div className="font-bold text-gray-900">Dr. Omar Safwat</div>
                  <div className="text-sm text-gray-600">Engineering Faculty</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-xl transition-all duration-300">
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className="text-yellow-400" />
                ))}
              </div>
              <p className="text-gray-700 mb-4 italic">
                "Perfect for vendors! I get great exposure at campus bazaars and the booth application process is smooth."
              </p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <FaShoppingBag className="text-green-600 text-xl" />
                </div>
                <div>
                  <div className="font-bold text-gray-900">Layla Mahmoud</div>
                  <div className="text-sm text-gray-600">Local Vendor</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Features Highlight */}
        <div className="mt-24 bg-white rounded-3xl shadow-xl p-12 max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Why Choose Event Loop?
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <FaClock className="text-blue-600 text-xl" />
              </div>
              <div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">Real-Time Updates</h4>
                <p className="text-gray-600">Get instant notifications about event changes, registrations, and reminders</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <FaMapMarkerAlt className="text-purple-600 text-xl" />
              </div>
              <div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">Location Tracking</h4>
                <p className="text-gray-600">Find events by location on campus with detailed venue information</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <FaTicketAlt className="text-green-600 text-xl" />
              </div>
              <div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">Easy Registration</h4>
                <p className="text-gray-600">One-click registration with capacity management and waitlist support</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <FaAward className="text-orange-600 text-xl" />
              </div>
              <div>
                <h4 className="text-xl font-bold text-gray-900 mb-2">Rating System</h4>
                <p className="text-gray-600">Share your experience and help others find the best events</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-24 bg-white rounded-3xl shadow-xl p-12 text-center max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Ready to Join?
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Whether you're a student, faculty member, or vendor, Event Loop has something for everyone
          </p>
          <button
            onClick={() => navigate('/register')}
            className="btn bg-primary hover:bg-primary-dark text-white border-primary hover:border-primary-dark px-10 py-4 text-lg"
          >
            Create Your Account
          </button>
        </div>
      </div>
    </div>
  );
}