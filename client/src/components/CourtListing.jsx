import React from 'react';
import { Link } from 'react-router-dom';
import './CourtListing.css';

export default function CourtListing() {
  const courts = [
    {
      id: 1,
      name: 'Main Basketball Court',
      type: 'basketball',
      location: 'Sports Center, Ground Floor',
      availability: [
        { day: 'Monday', timeSlots: ['9:00 AM - 11:00 AM', '2:00 PM - 5:00 PM'] },
        { day: 'Tuesday', timeSlots: ['10:00 AM - 1:00 PM', '3:00 PM - 6:00 PM'] },
      ],
    },
    {
      id: 2,
      name: 'Tennis Court A',
      type: 'tennis',
      location: 'Outdoor Sports Area',
      availability: [
        { day: 'Monday', timeSlots: ['8:00 AM - 12:00 PM', '1:00 PM - 4:00 PM'] },
        { day: 'Wednesday', timeSlots: ['9:00 AM - 1:00 PM', '2:00 PM - 5:00 PM'] },
      ],
    },
    {
      id: 3,
      name: 'Football Field',
      type: 'football',
      location: 'North Campus',
      availability: [
        { day: 'Thursday', timeSlots: ['10:00 AM - 2:00 PM'] },
        { day: 'Friday', timeSlots: ['9:00 AM - 12:00 PM', '1:00 PM - 6:00 PM'] },
      ],
    },
  ];

  return (
    <div className="court-listing-container">
      <div className="court-header">
        <h1>Campus Courts</h1>
        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>

      <div className="courts-grid">
        {courts.map((court) => (
          <div key={court.id} className={`court-card ${court.type}`}>
            <h2>{court.name}</h2>
            <p className="court-location">{court.location}</p>
            <div className="availability">
              <h3>Availability:</h3>
              {court.availability.map((slot, index) => (
                <div key={index} className="day-slot">
                  <h4>{slot.day}</h4>
                  <ul>
                    {slot.timeSlots.map((time, i) => (
                      <li key={i}>{time}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <button className="reserve-btn">Reserve Court</button>
          </div>
        ))}
      </div>
    </div>
  );
}
