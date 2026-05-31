// In-memory clinic store (can be replaced with DB)
const clinics = new Map();

// Default demo clinic
const DEFAULT_CLINIC = {
  id: 'demo-clinic',
  name: 'Sharma Clinic & Diagnostic Centre',
  tagline: 'Your Health, Our Priority',
  doctors: [
    { name: 'Rajesh Sharma', specialty: 'General Physician', available: true, timing: '9 AM - 1 PM, 5 PM - 8 PM' },
    { name: 'Priya Verma', specialty: 'Gynecologist', available: true, timing: '10 AM - 2 PM' },
    { name: 'Amit Gupta', specialty: 'Pediatrician', available: false, timing: '3 PM - 7 PM' }
  ],
  services: [
    'General Consultation', 'Blood Tests', 'X-Ray', 'ECG', 'Ultrasound',
    'Vaccination', 'Prenatal Care', 'Child Health', 'Diabetes Management'
  ],
  timings: 'Monday to Saturday: 9 AM to 8 PM. Sunday: 9 AM to 1 PM (Emergency only)',
  emergencyNumber: '9876543210',
  phone: '011-23456789',
  address: '45 Main Market, Sector 15, New Delhi - 110001',
  city: 'New Delhi',
  pincode: '110001',
  languages: ['hi-IN', 'en-IN', 'pa-IN'],
  fees: {
    consultation: '₹300',
    followup: '₹200',
    bloodTest: 'Starting ₹150'
  },
  faqs: [
    { q: 'Do I need a prior appointment?', a: 'Appointments are recommended but walk-ins are also welcome.' },
    { q: 'What insurance do you accept?', a: 'We accept Ayushman Bharat, CGHS, and most private insurance.' },
    { q: 'Is there a lab on site?', a: 'Yes, our diagnostic lab is open 7 AM to 9 PM.' }
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

clinics.set('demo-clinic', DEFAULT_CLINIC);

export function getClinicConfig(clinicId) {
  return clinics.get(clinicId) || clinics.get('demo-clinic');
}

export function getAllClinics() {
  return Array.from(clinics.values());
}

export function saveClinicConfig(config) {
  const clinicId = config.id || `clinic-${Date.now()}`;
  const clinic = {
    ...config,
    id: clinicId,
    updatedAt: new Date().toISOString()
  };
  clinics.set(clinicId, clinic);
  return clinic;
}

export function updateClinicConfig(clinicId, updates) {
  const existing = clinics.get(clinicId);
  if (!existing) throw new Error('Clinic not found');
  
  const updated = {
    ...existing,
    ...updates,
    id: clinicId,
    updatedAt: new Date().toISOString()
  };
  clinics.set(clinicId, updated);
  return updated;
}

export default { getClinicConfig, getAllClinics, saveClinicConfig, updateClinicConfig };
