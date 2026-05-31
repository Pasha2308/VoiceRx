import express from 'express';
import { getAllAppointments, getAppointmentsByClinic, getAppointmentById, updateAppointmentStatus, getAppointmentStats } from '../services/appointmentStore.js';

const router = express.Router();

// GET all appointments (for demo clinic)
router.get('/', (req, res) => {
  const { clinicId } = req.query;
  try {
    const appointments = clinicId 
      ? getAppointmentsByClinic(clinicId)
      : getAllAppointments();
    res.json({ success: true, data: appointments, count: appointments.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET appointment stats
router.get('/stats/:clinicId', (req, res) => {
  try {
    const stats = getAppointmentStats(req.params.clinicId);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET single appointment
router.get('/:id', (req, res) => {
  try {
    const appointment = getAppointmentById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: appointment });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH update appointment status
router.patch('/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['confirmed', 'cancelled', 'completed', 'no-show'];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid status' });
  }
  
  try {
    const updated = updateAppointmentStatus(req.params.id, status);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(404).json({ success: false, error: error.message });
  }
});

export default router;
