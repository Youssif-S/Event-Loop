import { User } from '../models/User.js';
import { Event } from '../models/Event.js';

/**
 * Add an event to user's favorites
 */
export async function addToFavorites(req, res, next) {
  try {
    const userId = req.user.id;
    const { eventId } = req.params;

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already in favorites
    if (user.favorites.includes(eventId)) {
      return res.status(400).json({ message: 'Event already in favorites' });
    }

    user.favorites.push(eventId);
    await user.save();

    res.status(200).json({ 
      message: 'Event added to favorites',
      favorites: user.favorites
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Remove an event from user's favorites
 */
export async function removeFromFavorites(req, res, next) {
  try {
    const userId = req.user.id;
    const { eventId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if event is in favorites
    if (!user.favorites.includes(eventId)) {
      return res.status(400).json({ message: 'Event not in favorites' });
    }

    user.favorites = user.favorites.filter(id => id.toString() !== eventId);
    await user.save();

    res.status(200).json({ 
      message: 'Event removed from favorites',
      favorites: user.favorites
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get user's favorite events
 */
export async function getFavorites(req, res, next) {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId)
      .populate('favorites')
      .lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({ 
      favorites: user.favorites || []
    });
  } catch (err) {
    next(err);
  }
}