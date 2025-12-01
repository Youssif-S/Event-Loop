import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaBuilding, FaFileUpload, FaCheckCircle, FaTimesCircle, 
  FaImage, FaFileInvoice, FaArrowLeft, FaEnvelope, 
  FaIdCard, FaExclamationTriangle, FaCloudUploadAlt, FaTrash
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to compress images (Logic retained)
const compressImage = (file, maxSizeKB = 500) => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/') || file.size < maxSizeKB * 1024) {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        const maxDimension = 1200;
        if (width > height && width > maxDimension) {
          height = (height / width) * maxDimension;
          width = maxDimension;
        } else if (height > maxDimension) {
          width = (width / height) * maxDimension;
          height = maxDimension;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          0.7
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
};

export default function VendorProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploading, setUploading] = useState(false);
  
  const [taxCardFile, setTaxCardFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  const taxCardInputRef = useRef(null);
  const logoInputRef = useRef(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setIsLoading(true);
    setError('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/auth/vendor/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setProfile(data.profile);
      } else if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        navigate('/login');
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to load profile');
      }
    } catch (err) {
      console.error('Error loading profile:', err);
      setError('Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (e, setter) => {
    const file = e.target.files[0];
    if (file) {
      setUploading(true);
      try {
        const processedFile = await compressImage(file);
        setter(processedFile);
      } catch (err) {
        console.error('Error processing file:', err);
        setter(file);
      } finally {
        setUploading(false);
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    
    if (!taxCardFile && !logoFile) {
      setError('Please select at least one file to upload');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const formData = new FormData();
    
    if (taxCardFile) formData.append('taxCard', taxCardFile);
    if (logoFile) formData.append('logo', logoFile);

    try {
      const response = await fetch(`${API_BASE}/auth/vendor/documents`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        setTaxCardFile(null);
        setLogoFile(null);
        if (taxCardInputRef.current) taxCardInputRef.current.value = '';
        if (logoInputRef.current) logoInputRef.current.value = '';
        
        setSuccess('Documents uploaded successfully! Refreshing...');
        
        setTimeout(async () => {
          await loadProfile();
          setSuccess('Documents uploaded successfully!');
          setTimeout(() => setSuccess(''), 3000);
        }, 500);
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to upload documents');
      }
    } catch (err) {
      console.error('Error uploading documents:', err);
      setError('Failed to upload documents. Please check your connection.');
    } finally {
      setUploading(false);
    }
  };

  const getDocumentUrl = (type) => {
    if (!profile) return null;
    return `${API_BASE}/auth/vendor/${profile.id}/document/${type}?v=${profile.documentInfo?.[type]?.uploadedAt || Date.now()}`;
  };

  const clearTaxCard = () => {
    setTaxCardFile(null);
    if (taxCardInputRef.current) taxCardInputRef.current.value = '';
  };

  const clearLogo = () => {
    setLogoFile(null);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-purple-100 rounded-xl text-purple-600">
                  <FaBuilding size={24} />
               </div>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-indigo-600 pb-2">
                 Vendor Profile
               </h1>
            </div>
            <p className="text-lg text-gray-600 font-medium">
              Manage your company information and verification documents
            </p>
          </div>
          <button 
            onClick={() => navigate('/vendor/dashboard')} 
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* Company Info Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-slideInUp">
           {/* Company Name */}
           <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border border-purple-100 flex items-center gap-4">
              <div className="p-3 bg-purple-100 text-purple-600 rounded-xl"><FaIdCard size={24} /></div>
              <div className="overflow-hidden">
                 <p className="text-sm font-bold text-gray-500 uppercase">Company Name</p>
                 <p className="text-xl font-black text-gray-900 truncate" title={profile?.companyName}>
                    {profile?.companyName || 'N/A'}
                 </p>
              </div>
           </div>

           {/* Email */}
           <div className="bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border border-indigo-100 flex items-center gap-4">
              <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl"><FaEnvelope size={24} /></div>
              <div className="overflow-hidden">
                 <p className="text-sm font-bold text-gray-500 uppercase">Email Address</p>
                 <p className="text-lg font-black text-gray-900 truncate" title={profile?.email}>
                    {profile?.email || 'N/A'}
                 </p>
              </div>
           </div>

           {/* Verification Status */}
           <div className={`bg-white/80 backdrop-blur rounded-2xl p-6 shadow-sm border flex items-center gap-4 ${profile?.isVerified ? 'border-green-100' : 'border-yellow-100'}`}>
              <div className={`p-3 rounded-xl ${profile?.isVerified ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                 {profile?.isVerified ? <FaCheckCircle size={24} /> : <FaExclamationTriangle size={24} />}
              </div>
              <div>
                 <p className="text-sm font-bold text-gray-500 uppercase">Status</p>
                 <p className={`text-xl font-black ${profile?.isVerified ? 'text-green-600' : 'text-yellow-600'}`}>
                    {profile?.isVerified ? 'Verified' : 'Pending Verification'}
                 </p>
              </div>
           </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake text-red-700 font-medium flex items-center gap-3">
             <FaExclamationTriangle /> {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-xl mb-8 animate-fadeIn text-green-700 font-medium flex items-center gap-3">
             <FaCheckCircle /> {success}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fadeIn">
          
          {/* Left Column: Current Documents */}
          <div className="space-y-6">
             <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FaFileInvoice className="text-purple-600" /> Current Documents
             </h2>

             {/* Tax Card Status */}
             <div className="bg-white rounded-3xl shadow-lg border border-purple-50 p-6 transition-transform hover:-translate-y-1 duration-300">
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><FaFileInvoice size={20} /></div>
                        <div>
                            <h3 className="font-bold text-gray-900 text-lg">Tax Card</h3>
                            <p className="text-xs text-gray-500">Official Registration</p>
                        </div>
                    </div>
                    {profile?.hasDocuments?.taxCard ? (
                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1">
                            <FaCheckCircle /> Uploaded
                        </span>
                    ) : (
                        <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1">
                            <FaTimesCircle /> Missing
                        </span>
                    )}
                </div>

                {profile?.hasDocuments?.taxCard && (
                    <div className="bg-gray-50 rounded-xl p-4 mb-4 border border-gray-100">
                        <p className="text-sm text-gray-600 font-medium truncate">
                            File: {profile.documentInfo.taxCard.filename}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            Date: {new Date(profile.documentInfo.taxCard.uploadedAt).toLocaleDateString()}
                        </p>
                    </div>
                )}

                {profile?.hasDocuments?.taxCard && (
                    <a href={getDocumentUrl('taxCard')} target="_blank" rel="noopener noreferrer" 
                       className="btn w-full bg-white border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-300">
                        View Document
                    </a>
                )}
             </div>

             {/* Logo Status */}
             <div className="bg-white rounded-3xl shadow-lg border border-purple-50 p-6 transition-transform hover:-translate-y-1 duration-300">
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-pink-50 text-pink-600 rounded-xl"><FaImage size={20} /></div>
                        <div>
                            <h3 className="font-bold text-gray-900 text-lg">Company Logo</h3>
                            <p className="text-xs text-gray-500">Brand Identity</p>
                        </div>
                    </div>
                    {profile?.hasDocuments?.logo ? (
                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1">
                            <FaCheckCircle /> Uploaded
                        </span>
                    ) : (
                        <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1">
                            <FaTimesCircle /> Missing
                        </span>
                    )}
                </div>

                {profile?.hasDocuments?.logo && (
                    <div className="bg-gray-50 rounded-xl p-4 mb-4 border border-gray-100 flex justify-center">
                        <img 
                           src={getDocumentUrl('logo')} 
                           alt="Company Logo" 
                           className="h-24 object-contain"
                        />
                    </div>
                )}
             </div>
          </div>

          {/* Right Column: Upload Form */}
          <div className="bg-white/80 backdrop-blur rounded-3xl shadow-xl border border-white/50 p-8 h-fit">
             <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
                   <FaCloudUploadAlt className="text-indigo-600" /> Upload Documents
                </h2>
                <p className="text-gray-500 text-sm">
                   Update your records. New uploads will replace existing files.
                </p>
             </div>

             <form onSubmit={handleUpload} className="space-y-6">
                {/* Tax Card Input */}
                <div className="form-control">
                   <label className="label">
                      <span className="label-text font-bold text-gray-700">Tax Card Document</span>
                      <span className="label-text-alt text-purple-600 font-medium">PDF/IMG (Max 5MB)</span>
                   </label>
                   <div className="flex gap-2">
                      <input
                        ref={taxCardInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, setTaxCardFile)}
                        className="file-input file-input-bordered file-input-primary w-full bg-white"
                      />
                      {taxCardFile && (
                        <button type="button" onClick={clearTaxCard} className="btn btn-square btn-outline btn-error">
                           <FaTrash />
                        </button>
                      )}
                   </div>
                   {taxCardFile && <p className="text-xs text-green-600 font-bold mt-2 ml-1">✓ Ready: {taxCardFile.name}</p>}
                </div>

                {/* Logo Input */}
                <div className="form-control">
                   <label className="label">
                      <span className="label-text font-bold text-gray-700">Company Logo</span>
                      <span className="label-text-alt text-purple-600 font-medium">IMG (Max 5MB)</span>
                   </label>
                   <div className="flex gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, setLogoFile)}
                        className="file-input file-input-bordered file-input-primary w-full bg-white"
                      />
                      {logoFile && (
                        <button type="button" onClick={clearLogo} className="btn btn-square btn-outline btn-error">
                           <FaTrash />
                        </button>
                      )}
                   </div>
                   {logoFile && <p className="text-xs text-green-600 font-bold mt-2 ml-1">✓ Ready: {logoFile.name}</p>}
                </div>

                <div className="pt-4">
                  <button
                     type="submit"
                     disabled={uploading || (!taxCardFile && !logoFile)}
                     className={`btn w-full rounded-xl border-none text-white shadow-lg text-lg h-14 ${
                        uploading || (!taxCardFile && !logoFile)
                           ? 'bg-gray-300' 
                           : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:shadow-indigo-500/30'
                     }`}
                   >
                     {uploading ? (
                       <div className="flex items-center gap-2">
                         <span className="loading loading-spinner"></span> 
                         <span>Processing...</span>
                       </div>
                     ) : (
                       <div className="flex items-center gap-2">
                         <FaFileUpload /> 
                         <span>Upload & Update</span>
                       </div>
                     )}
                   </button>
                </div>
             </form>
          </div>
        </div>

      </div>
    </div>
  );
}