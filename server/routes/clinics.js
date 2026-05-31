import express from 'express';
import { getClinicConfig, getAllClinics, saveClinicConfig, updateClinicConfig } from '../services/clinicStore.js';

const router = express.Router();

// GET all clinics
router.get('/', (req, res) => {
  try {
    const clinics = getAllClinics();
    res.json({ success: true, data: clinics });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET single clinic
router.get('/:id', (req, res) => {
  try {
    const clinic = getClinicConfig(req.params.id);
    if (!clinic) return res.status(404).json({ success: false, error: 'Clinic not found' });
    res.json({ success: true, data: clinic });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST create clinic
router.post('/', (req, res) => {
  try {
    const clinic = saveClinicConfig(req.body);
    res.status(201).json({ success: true, data: clinic });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT update clinic
router.put('/:id', (req, res) => {
  try {
    const updated = updateClinicConfig(req.params.id, req.body);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(404).json({ success: false, error: error.message });
  }
});

export default router;
