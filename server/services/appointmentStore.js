// In-memory appointment store
const appointments = new Map();

export function saveAppointment(appointment) {
  appointments.set(appointment.id, appointment);
  return appointment;
}

export function getAppointmentsByClinic(clinicId) {
  return Array.from(appointments.values())
    .filter(a => a.clinicId === clinicId)
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));
}

export function getAppointmentById(id) {
  return appointments.get(id);
}

export function updateAppointmentStatus(id, status) {
  const appt = appointments.get(id);
  if (!appt) throw new Error('Appointment not found');
  appt.status = status;
  appt.updatedAt = new Date().toISOString();
  appointments.set(id, appt);
  return appt;
}

export function getAllAppointments() {
  return Array.from(appointments.values())
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));
}

export function getAppointmentStats(clinicId) {
  const clinicAppts = getAppointmentsByClinic(clinicId);
  const today = new Date().toDateString();
  
  return {
    total: clinicAppts.length,
    confirmed: clinicAppts.filter(a => a.status === 'confirmed').length,
    cancelled: clinicAppts.filter(a => a.status === 'cancelled').length,
    todayCount: clinicAppts.filter(a => new Date(a.bookedAt).toDateString() === today).length,
    byLanguage: clinicAppts.reduce((acc, a) => {
      acc[a.language] = (acc[a.language] || 0) + 1;
      return acc;
    }, {}),
    byDoctor: clinicAppts.reduce((acc, a) => {
      if (a.doctor) acc[a.doctor] = (acc[a.doctor] || 0) + 1;
      return acc;
    }, {})
  };
}

export default { saveAppointment, getAppointmentsByClinic, getAppointmentById, updateAppointmentStatus, getAllAppointments, getAppointmentStats };
