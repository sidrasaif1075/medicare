// Doctor records and schedules are loaded from the backend.
var DOCTORS = [];
function doctorLabel(doctor) { return doctor.name + " - " + doctor.specialty; }
function findDoctorByLabel(label) {
  return DOCTORS.find(doctor => label && label.startsWith(doctor.name));
}
