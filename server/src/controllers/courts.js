import Court from '../models/Court.js';

// Temporary data for testing if DB is not available
const tempCourts = [
  { id: 1, name: 'Court 1', location: 'Main Building', type: 'Basketball', reservations: [] },
  { id: 2, name: 'Court 2', location: 'West Wing', type: 'Tennis', reservations: [] },
  { id: 3, name: 'Court 3', location: 'East Wing', type: 'Volleyball', reservations: [] },
];

export const getCourts = async (req, res) => {
  try {
    const courts = await Court.find();
    res.status(200).json(courts.length > 0 ? courts : tempCourts);
  } catch (error) {
    console.error('Error fetching courts:', error);
    // Fall back to temporary data if DB fails
    res.status(200).json(tempCourts);
  }
};

export const reserveCourt = async (req, res) => {
  try {
    const { courtId } = req.params;
    const { startAt, endAt } = req.body;
    
    // Get user ID from request (if auth middleware is setup)
    const userId = req.user?.id || '000000000000000000000000';

    console.log(`Attempting to reserve court ${courtId} from ${startAt} to ${endAt} for user ${userId}`);

    // Convert strings to Date objects if they aren't already
    const newReservationStart = new Date(startAt);
    const newReservationEnd = new Date(endAt);

    // 1. Retrieve the Court - using proper MongoDB syntax
    const court = await Court.findById(courtId);
    
    if (!court) {
      console.log(`Court ${courtId} not found`);
      return res.status(404).json({ message: 'Court not found' });
    }

    console.log(`Court found: ${court.name}`);
    console.log(`Current reservations: ${JSON.stringify(court.reservations)}`);

    // 2. Conflict Check
    const hasConflict = court.reservations.some(reservation => {
      const existingStart = new Date(reservation.startAt);
      const existingEnd = new Date(reservation.endAt);
      
      // Overlap condition: (StartA < EndB) and (EndA > StartB)
      return newReservationStart < existingEnd && newReservationEnd > existingStart;
    });

    if (hasConflict) {
      console.log('Booking conflict detected');
      return res.status(409).json({ 
        message: 'Booking conflict: The requested time slot is already reserved.'
      });
    }

    // 3. Add Reservation
    const newReservation = {
      user: userId,
      startAt: newReservationStart,
      endAt: newReservationEnd,
      createdAt: new Date()
    };
    
    court.reservations.push(newReservation);

    // 4. Save to DB - using await is critical here
    const updatedCourt = await court.save();
    console.log(`Court updated with new reservation: ${JSON.stringify(updatedCourt.reservations.slice(-1)[0])}`);

    res.status(201).json({
      message: `Court "${court.name}" reserved successfully.`,
      reservation: newReservation
    });
    
  } catch (error) {
    console.error('Error reserving court:', error);
    res.status(500).json({ 
      message: 'Error reserving court', 
      error: error.message 
    });
  }
};

export const getCourtById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const court = await Court.findById(id);
    
    if (!court) {
      return res.status(404).json({ message: 'Court not found' });
    }
    
    res.status(200).json(court);
  } catch (error) {
    console.error('Error fetching court by ID:', error);
    
    // Check if error is due to invalid ObjectId format
    if (error.name === 'CastError' && error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid court ID format' });
    }
    
    res.status(500).json({ 
      message: 'Error retrieving court',
      error: error.message 
    });
  }
};
