import React from 'react';
import { FaLinkedin } from 'react-icons/fa';

/**
 * LinkedInCertificateButton Component
 * 
 * Allows users to add their workshop certificate directly to LinkedIn's
 * "Licenses & Certifications" section via LinkedIn's deep link API.
 * 
 * @param {Object} props
 * @param {string} props.eventTitle - The workshop/event title
 * @param {string|Date} props.eventDate - The event date (for issue date)
 * @param {string} props.certificateId - Unique certificate ID (MongoDB _id works great)
 * @param {string} props.className - Additional CSS classes
 * @param {string} props.variant - Button variant: 'primary', 'secondary', 'outline' (default: 'primary')
 * @param {string} props.size - Button size: 'sm', 'md', 'lg' (default: 'md')
 */
const LinkedInCertificateButton = ({ 
  eventTitle, 
  eventDate, 
  certificateId,
  className = '',
  variant = 'primary',
  size = 'md'
}) => {
  // German University in Cairo (GUC) LinkedIn Organization ID
  // Found via LinkedIn API: "The German University in Cairo" - urn:li:fsd_company:34787
  const GUC_ORGANIZATION_ID = '34787';

  const handleAddToLinkedIn = () => {
    // Parse the date
    const dateObj = new Date(eventDate);
    const issueYear = dateObj.getFullYear();
    const issueMonth = dateObj.getMonth() + 1; // getMonth() returns 0-11

    // Construct the LinkedIn certification deep link
    const params = new URLSearchParams({
      startTask: 'CERTIFICATION_NAME',
      name: eventTitle,
      organizationId: GUC_ORGANIZATION_ID,
      issueYear: issueYear.toString(),
      issueMonth: issueMonth.toString(),
      certId: certificateId
    });

    const linkedInUrl = `https://www.linkedin.com/profile/add?${params.toString()}`;

    // Open in new tab
    window.open(linkedInUrl, '_blank', 'noopener,noreferrer');
  };

  // Variant styles
  const variantStyles = {
    primary: 'bg-[#0077b5] text-white hover:bg-[#006097] shadow-md hover:shadow-lg',
    secondary: 'bg-blue-50 text-[#0077b5] hover:bg-blue-100 border border-[#0077b5]/20',
    outline: 'bg-transparent text-[#0077b5] border-2 border-[#0077b5] hover:bg-blue-50'
  };

  // Size styles
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm gap-1.5',
    md: 'px-4 py-2.5 text-base gap-2',
    lg: 'px-6 py-3 text-lg gap-2.5'
  };

  if (!eventTitle || !eventDate || !certificateId) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={handleAddToLinkedIn}
      className={`
        inline-flex items-center justify-center font-semibold rounded-xl
        transition-all duration-200 ease-in-out
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
      title="Add this certificate to your LinkedIn profile"
    >
      <FaLinkedin className={size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl'} />
      <span>Add to LinkedIn</span>
    </button>
  );
};

export default LinkedInCertificateButton;
