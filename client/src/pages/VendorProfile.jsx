import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaBuilding, FaFileUpload, FaCheckCircle, FaTimesCircle, FaImage, FaFileInvoice } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to compress images
const compressImage = (file, maxSizeKB = 500) => {
  return new Promise((resolve, reject) => {
    // If it's not an image or already small, return as is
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

        // Calculate new dimensions (max 1200px)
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

        // Convert to blob with quality compression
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
          0.7 // 70% quality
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

  // Add refs for file inputs
  const taxCardInputRef = React.useRef(null);
  const logoInputRef = React.useRef(null);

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
        headers: {
          'Authorization': `Bearer ${token}`
        }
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
      // Show loading state
      setUploading(true);
      try {
        // Compress if it's an image
        const processedFile = await compressImage(file);
        setter(processedFile);
        
        // Show file size info
        const sizeMB = (processedFile.size / (1024 * 1024)).toFixed(2);
        console.log(`File ready: ${processedFile.name} (${sizeMB}MB)`);
      } catch (err) {
        console.error('Error processing file:', err);
        setter(file); // Use original if processing fails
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
    
    if (taxCardFile) {
      formData.append('taxCard', taxCardFile);
    }
    if (logoFile) {
      formData.append('logo', logoFile);
    }

    try {
      const response = await fetch(`${API_BASE}/auth/vendor/documents`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        
        // Clear form first
        setTaxCardFile(null);
        setLogoFile(null);
        if (taxCardInputRef.current) taxCardInputRef.current.value = '';
        if (logoInputRef.current) logoInputRef.current.value = '';
        
        // Show success message
        setSuccess('Documents uploaded successfully! Refreshing...');
        
        // Wait a moment for the server to finish processing
        setTimeout(async () => {
          // Force reload the profile data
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
    // Add a key to force image reload
    return `${API_BASE}/auth/vendor/${profile.id}/document/${type}?v=${profile.documentInfo?.[type]?.uploadedAt || Date.now()}`;
  };

  const clearTaxCard = () => {
    setTaxCardFile(null);
    if (taxCardInputRef.current) {
      taxCardInputRef.current.value = '';
    }
  };

  const clearLogo = () => {
    setLogoFile(null);
    if (logoInputRef.current) {
      logoInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-indigo-50 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-5xl min-h-screen">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="btn btn-ghost mb-4 h-12 min-h-12 px-6"
          >
            ← Back to Dashboard
          </button>
          <div className="flex items-center gap-3 mb-2">
            <FaBuilding className="text-4xl text-purple-600" />
            <h1 className="text-4xl font-bold text-gray-900">Vendor Profile</h1>
          </div>
          <p className="text-gray-600 text-lg">Manage your company information and documents</p>
        </div>

        {/* Company Info */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Company Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm text-gray-600">Company Name</label>
              <p className="text-lg font-semibold text-gray-900">{profile?.companyName || 'N/A'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600">Email</label>
              <p className="text-lg font-semibold text-gray-900">{profile?.email || 'N/A'}</p>
            </div>
            <div>
              <label className="text-sm text-gray-600">Verification Status</label>
              <div className="flex items-center gap-2 mt-1">
                {profile?.isVerified ? (
                  <>
                    <FaCheckCircle className="text-green-600" />
                    <span className="badge badge-success">Verified</span>
                  </>
                ) : (
                  <>
                    <FaTimesCircle className="text-yellow-600" />
                    <span className="badge badge-warning">Pending Verification</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Document Status */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Document Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tax Card Status */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-3">
                <FaFileInvoice className="text-3xl text-purple-600" />
                <div>
                  <h3 className="font-bold text-gray-800">Tax Card</h3>
                  <p className="text-sm text-gray-600">Company tax registration</p>
                </div>
              </div>
              {profile?.hasDocuments?.taxCard ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <FaCheckCircle className="text-green-600" />
                    <span className="text-green-600 font-semibold">Uploaded</span>
                  </div>
                  {profile?.documentInfo?.taxCard && (
                    <div className="text-sm text-gray-600">
                      <p>File: {profile.documentInfo.taxCard.filename}</p>
                      <p>Uploaded: {new Date(profile.documentInfo.taxCard.uploadedAt).toLocaleDateString()}</p>
                    </div>
                  )}
                  <a
                    href={getDocumentUrl('taxCard')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-md btn-outline btn-primary mt-3 h-12 min-h-12 px-6"
                  >
                    View Document
                  </a>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <FaTimesCircle className="text-red-600" />
                  <span className="text-red-600 font-semibold">Not Uploaded</span>
                </div>
              )}
            </div>

            {/* Logo Status */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-3">
                <FaImage className="text-3xl text-purple-600" />
                <div>
                  <h3 className="font-bold text-gray-800">Company Logo</h3>
                  <p className="text-sm text-gray-600">Business branding</p>
                </div>
              </div>
              {profile?.hasDocuments?.logo ? (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <FaCheckCircle className="text-green-600" />
                    <span className="text-green-600 font-semibold">Uploaded</span>
                  </div>
                  {profile?.documentInfo?.logo && (
                    <div className="text-sm text-gray-600 mb-3">
                      <p>File: {profile.documentInfo.logo.filename}</p>
                      <p>Uploaded: {new Date(profile.documentInfo.logo.uploadedAt).toLocaleDateString()}</p>
                    </div>
                  )}
                  <img
                    src={getDocumentUrl('logo')}
                    alt="Company Logo"
                    className="max-w-full h-32 object-contain bg-gray-50 rounded-lg p-2"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <FaTimesCircle className="text-red-600" />
                  <span className="text-red-600 font-semibold">Not Uploaded</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Alerts - Moved here, right before Upload Form */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <div>
              <FaTimesCircle />
              <span>{error}</span>
            </div>
          </div>
        )}

        {success && (
          <div className="alert alert-success shadow-lg mb-6">
            <div>
              <FaCheckCircle />
              <span>{success}</span>
            </div>
          </div>
        )}

        {/* Upload Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <FaFileUpload className="text-purple-600" />
            Upload/Update Documents
          </h2>
          <form onSubmit={handleUpload}>
            <div className="space-y-6">
              {/* Tax Card Upload */}
              <div>
                <label className="label">
                  <span className="label-text font-semibold">Tax Card Document</span>
                  <span className="label-text-alt text-gray-500">PDF, JPG, PNG (Max 5MB)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="taxCardInput"
                    ref={taxCardInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, setTaxCardFile)}
                    className="file-input file-input-bordered file-input-primary w-full h-14"
                  />
                  {taxCardFile && (
                    <button
                      type="button"
                      onClick={clearTaxCard}
                      className="btn btn-error btn-outline h-14 min-h-14 px-6"
                      title="Clear file"
                    >
                      ✕
                    </button>
                  )}
                </div>
                {taxCardFile && (
                  <p className="text-sm text-gray-600 mt-2">Selected: {taxCardFile.name}</p>
                )}
              </div>

              {/* Logo Upload */}
              <div>
                <label className="label">
                  <span className="label-text font-semibold">Company Logo</span>
                  <span className="label-text-alt text-gray-500">JPG, PNG (Max 5MB)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="logoInput"
                    ref={logoInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, setLogoFile)}
                    className="file-input file-input-bordered file-input-primary w-full h-14"
                  />
                  {logoFile && (
                    <button
                      type="button"
                      onClick={clearLogo}
                      className="btn btn-error btn-outline h-14 min-h-14 px-6"
                      title="Clear file"
                    >
                      ✕
                    </button>
                  )}
                </div>
                {logoFile && (
                  <p className="text-sm text-gray-600 mt-2">Selected: {logoFile.name}</p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={uploading || (!taxCardFile && !logoFile)}
                className="btn btn-primary w-full btn-lg h-14 min-h-14 text-base"
              >
                {uploading ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    Uploading...
                  </>
                ) : (
                  <>
                    <FaFileUpload />
                    Upload Documents
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="alert alert-info mt-6">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div>
              <p className="text-sm">
                <strong>Note:</strong> Uploading new documents will replace any existing ones. 
                Your documents will be reviewed by administrators for account verification.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
