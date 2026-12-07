const express = require('express');
const router = express.Router();

const Event = require('../models/Event');
const jwt = require('jsonwebtoken');

// CREATE EVENT
router.post('/create', async (req, res) => {
    try {
        const { title, description, date, location, capacity } = req.body;

        if (!title || !description || !date || !location || !capacity) {
            return res.status(400).json({
                message: 'Please fill in all fields'
            });
        }

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Please login first'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== 'admin') {
            return res.status(403).json({
                message: 'Only admins can create events'
            });
        }

        const newEvent = new Event({
            title,
            description,
            date,
            location,
            capacity,
            createdBy: decoded.id
        });

        await newEvent.save();

        res.status(201).json({
            message: 'Event created successfully!',
            event: newEvent
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// GET ALL EVENTS
router.get('/', async (req, res) => {
    try {
        const events = await Event.find()
            .populate('createdBy', 'name email')
            .sort({ date: 1 });

        res.status(200).json({
            message: 'Events fetched successfully!',
            totalEvents: events.length,
            events
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// MY REGISTERED EVENTS
router.get('/my-registrations', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Please login first'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== 'participant') {
            return res.status(403).json({
                message: 'Only participants can view their registrations'
            });
        }

        const events = await Event.find({
            registeredUsers: decoded.id
        });

        res.status(200).json({
            message: 'Your registered events fetched successfully!',
            totalEvents: events.length,
            events
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// GET SINGLE EVENT
router.get('/:id', async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate('createdBy', 'name email');

        if (!event) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        res.status(200).json({
            message: 'Event fetched successfully!',
            event
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// UPDATE EVENT
router.put('/:id', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Please login first'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== 'admin') {
            return res.status(403).json({
                message: 'Only admins can update events'
            });
        }

        const { title, description, date, location, capacity } = req.body;

        const updatedEvent = await Event.findByIdAndUpdate(
            req.params.id,
            { title, description, date, location, capacity },
            { new: true, runValidators: true }
        );

        if (!updatedEvent) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        res.status(200).json({
            message: 'Event updated successfully!',
            event: updatedEvent
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// DELETE EVENT
router.delete('/:id', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Please login first'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== 'admin') {
            return res.status(403).json({
                message: 'Only admins can delete events'
            });
        }

        const deletedEvent = await Event.findByIdAndDelete(req.params.id);

        if (!deletedEvent) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        res.status(200).json({
            message: 'Event deleted successfully!'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// REGISTER FOR EVENT
router.post('/:id/register', async (req, res) => {
    try {
        // Check login token
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Please login first'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Only participants can register
        if (decoded.role !== 'participant') {
            return res.status(403).json({
                message: 'Only participants can register for events'
            });
        }

        // Find event
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        // Check duplicate registration
        const alreadyRegistered = event.registeredUsers.some(
            userId => userId.toString() === decoded.id
        );

        if (alreadyRegistered) {
            return res.status(400).json({
                message: 'You are already registered for this event'
            });
        }

        // Check event capacity
        if (event.registeredUsers.length >= event.capacity) {
            return res.status(400).json({
                message: 'Event is already full'
            });
        }

        // Register participant
        event.registeredUsers.push(decoded.id);

        await event.save();

        res.status(200).json({
            message: 'Event registration successful!',
            eventTitle: event.title,
            totalRegistered: event.registeredUsers.length
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
// CANCEL EVENT REGISTRATION
router.delete('/:id/register', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Please login first'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== 'participant') {
            return res.status(403).json({
                message: 'Only participants can cancel registration'
            });
        }

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                message: 'Event not found'
            });
        }

        const isRegistered = event.registeredUsers.some(
            userId => userId.toString() === decoded.id
        );

        if (!isRegistered) {
            return res.status(400).json({
                message: 'You are not registered for this event'
            });
        }

        event.registeredUsers = event.registeredUsers.filter(
            userId => userId.toString() !== decoded.id
        );

        await event.save();

        res.status(200).json({
            message: 'Registration cancelled successfully!',
            totalRegistered: event.registeredUsers.length
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error',
            error: error.message
        });
    }
});
module.exports = router;