const ADMIN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ADMIN_SPECIALTIES = [
  { value: "Cardiologist - Heart Specialist", label: "Cardiology - Heart Specialist" },
  { value: "Dermatologist - Skin Specialist", label: "Dermatology - Skin Specialist" },
  { value: "Neurologist - Brain Specialist", label: "Neurology - Brain Specialist" },
  { value: "Pediatrician - Child Specialist", label: "Pediatrics - Child Specialist" },
  { value: "Orthopedic Surgeon - Bone & Joint Specialist", label: "Orthopedics - Bone & Joint Specialist" },
  { value: "General Physician - General Medicine", label: "General Medicine" },
  { value: "Ophthalmologist - Eye Specialist", label: "Ophthalmology - Eye Specialist" },
  { value: "ENT Specialist - Ear, Nose & Throat", label: "ENT - Ear, Nose & Throat" },
  { value: "Gynecologist - Women's Health", label: "Gynecology - Women's Health" },
  { value: "Psychiatrist - Mental Health", label: "Psychiatry - Mental Health" },
];
const ADMIN_TIME_SLOTS = [
  "08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM",
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
  "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM",
  "08:00 PM",
];
const MAX_DOCTOR_PHOTO_BYTES = 4 * 1024 * 1024;
const DOCTOR_PHOTO_PLACEHOLDER = "doctor-placeholder.svg";

function escapeHTML(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[character]));
}

function specialtyOptions(selected) {
  const options = ADMIN_SPECIALTIES.slice();
  if (selected && !options.some(specialty => specialty.value === selected)) {
    options.unshift({ value: selected, label: selected });
  }
  const placeholder = selected ? "" : '<option value="" disabled selected>Select a specialty</option>';
  return placeholder + options.map(specialty =>
    '<option value="' + escapeHTML(specialty.value) + '"' +
    (specialty.value === selected ? " selected" : "") + ">" +
    escapeHTML(specialty.label) + "</option>"
  ).join("");
}

function timeSlotOptions(selectedSlots) {
  const selected = Array.isArray(selectedSlots) ? selectedSlots : [];
  const slots = ADMIN_TIME_SLOTS.concat(selected.filter(slot => !ADMIN_TIME_SLOTS.includes(slot)));
  return slots.map(slot =>
    '<label><input type="checkbox" name="slots" value="' + escapeHTML(slot) + '"' +
    (selected.includes(slot) ? " checked" : "") + "> " + escapeHTML(slot) + "</label>"
  ).join("");
}

function validateDoctorPhoto(file) {
  if (!file) return "";
  const supportedTypes = ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/x-png", "image/webp"];
  if (file.type && file.type !== "application/octet-stream" && !supportedTypes.includes(file.type.toLowerCase())) {
    return "Choose a JPG, PNG, or WebP image.";
  }
  if (file.size > MAX_DOCTOR_PHOTO_BYTES) {
    return "Doctor photo must be 4 MB or smaller.";
  }
  return "";
}

function setDoctorPhotoPreview(preview, photoUrl) {
  if (preview.dataset.objectUrl) {
    URL.revokeObjectURL(preview.dataset.objectUrl);
    delete preview.dataset.objectUrl;
  }
  preview.dataset.photoUrl = photoUrl || "";
  preview.onerror = function() {
    this.onerror = null;
    this.src = DOCTOR_PHOTO_PLACEHOLDER;
  };
  preview.src = photoUrl || DOCTOR_PHOTO_PLACEHOLDER;
}

function setupDoctorPhotoInput(input, preview, message) {
  if (!input || !preview) return;
  input.addEventListener("change", function() {
    const file = input.files[0];
    if (!file) return;
    const error = validateDoctorPhoto(file);
    if (error) {
      input.value = "";
      setDoctorPhotoPreview(preview, preview.dataset.photoUrl);
      message.textContent = error;
      return;
    }
    if (preview.dataset.objectUrl) URL.revokeObjectURL(preview.dataset.objectUrl);
    preview.dataset.objectUrl = URL.createObjectURL(file);
    preview.onerror = function() {
      this.onerror = null;
      this.src = DOCTOR_PHOTO_PLACEHOLDER;
    };
    preview.src = preview.dataset.objectUrl;
    message.textContent = "";
  });
}

async function adminRequest(path, options) {
  const settings = options || {};
  const headers = Object.assign({}, settings.headers || {}, {
    "Authorization": "Bearer " + getToken(),
  });
  if (settings.body) headers["Content-Type"] = "application/json";
  const response = await fetch(API_BASE + path, Object.assign({}, settings, { headers }));
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request complete nahi hui.");
  return data;
}

async function uploadDoctorPhoto(id, file) {
  const response = await fetch(API_BASE + "/api/admin/doctors/" + encodeURIComponent(id) + "/photo", {
    method: "PUT",
    headers: {
      "Authorization": "Bearer " + getToken(),
      "Content-Type": file.type || "application/octet-stream",
    },
    body: file,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Doctor photo could not be uploaded.");
  return data;
}

function renderDoctorCards(doctors) {
  const list = document.getElementById("doctorsList");
  if (!list) return;
  list.innerHTML = "";
  if (!doctors.length) {
    list.textContent = "No doctors have been added.";
    return;
  }
  doctors.forEach(doctor => {
    const card = document.createElement("article");
    card.className = "doctor-summary-card";
    const workingDays = Array.isArray(doctor.availableDays) ? doctor.availableDays : [];
    const slots = Array.isArray(doctor.slots) ? doctor.slots : [];
    card.innerHTML =
      "<h3>" + escapeHTML(doctor.name) + "</h3>" +
      "<p><b>Specialty:</b> " + escapeHTML(doctor.specialty || "Not set") + "</p>" +
      "<p><b>Login email:</b> " + escapeHTML(doctor.email) + "</p>" +
      "<p><b>Phone:</b> " + escapeHTML(doctor.phone || "Not set") + "</p>" +
      "<p><b>Working days:</b> " + escapeHTML(workingDays.length ? workingDays.join(", ") : "Not set") + "</p>" +
      "<p><b>Time slots:</b> " + slots.length + "</p>" +
      '<a class="doctor-view-details" href="admin-doctor-details.html?id=' +
      encodeURIComponent(doctor.id) + '">View Details</a>';
    const photo = document.createElement("img");
    photo.className = "doctor-summary-photo";
    photo.alt = (doctor.name || "Doctor") + " photo";
    photo.onerror = function() {
      this.onerror = null;
      this.src = DOCTOR_PHOTO_PLACEHOLDER;
    };
    photo.src = doctor.photoUrl || DOCTOR_PHOTO_PLACEHOLDER;
    card.prepend(photo);
    list.appendChild(card);
  });
}

async function loadDoctors() {
  if (!document.getElementById("doctorsList")) return;
  const data = await adminRequest("/api/admin/doctors");
  renderDoctorCards(data.doctors || []);
}

async function loadPatients() {
  if (!document.getElementById("patientsList")) return;
  const data = await adminRequest("/api/admin/patients");
  const list = document.getElementById("patientsList");
  list.innerHTML = "";
  (data.patients || []).forEach(patient => {
    const row = document.createElement("tr");
    row.innerHTML = "<td>" + escapeHTML(patient.name) + "</td>" +
      "<td>" + escapeHTML(patient.email) + "</td>" +
      "<td>" + escapeHTML(patient.phone) + "</td>";
    list.appendChild(row);
  });
  document.getElementById("noPatients").hidden = Boolean((data.patients || []).length);
}

async function loadAdminStats() {
  const stats = document.getElementById("adminStats");
  if (!stats) return;
  const data = await adminRequest("/api/admin/stats");
  Object.keys(data.stats).forEach(key => {
    const value = document.getElementById("stat" + key[0].toUpperCase() + key.slice(1));
    if (value) value.textContent = data.stats[key];
  });
}

async function loadDoctorDetails() {
  const form = document.getElementById("doctorDetailsForm");
  if (!form) return;
  const message = document.getElementById("doctorDetailsMessage");
  const doctorId = new URLSearchParams(window.location.search).get("id");
  if (!doctorId) {
    message.textContent = "Doctor ID is missing. Return to the Doctors page and choose a doctor.";
    return;
  }

  try {
    const data = await adminRequest("/api/admin/doctors/" + encodeURIComponent(doctorId));
    const doctor = data.doctor;
    form.elements.doctorName.value = doctor.name || "";
    form.elements.doctorEmail.value = doctor.email || "";
    form.elements.doctorPhone.value = doctor.phone || "";
    form.elements.newDoctorSpecialty.innerHTML = specialtyOptions(doctor.specialty || "");
    setDoctorPhotoPreview(document.getElementById("doctorPhotoPreview"), doctor.photoUrl);
    document.getElementById("removeDoctorPhoto").hidden = !doctor.photoUrl;
    form.querySelectorAll('[name="availableDays"]').forEach(input => {
      input.checked = (doctor.availableDays || []).includes(input.value);
    });
    document.getElementById("doctorDetailsSlots").innerHTML = timeSlotOptions(doctor.slots || []);
    form.dataset.doctorId = doctor.id;
    form.hidden = false;
  } catch (error) {
    message.textContent = error.message;
  }
}

document.addEventListener("DOMContentLoaded", function() {
  const specialtySelect = document.getElementById("newDoctorSpecialty");
  if (specialtySelect) specialtySelect.innerHTML = specialtyOptions("");
  const newDoctorSlots = document.getElementById("newDoctorSlots");
  if (newDoctorSlots) newDoctorSlots.innerHTML = timeSlotOptions([]);

  loadDoctors().catch(error => {
    const list = document.getElementById("doctorsList");
    if (list) list.textContent = error.message;
  });
  loadPatients().catch(error => {
    const message = document.getElementById("patientsError");
    if (message) message.textContent = error.message;
  });
  loadAdminStats().catch(error => {
    const message = document.getElementById("statsError");
    if (message) message.textContent = error.message;
  });

  loadDoctorDetails();

  const form = document.getElementById("doctorForm");
  const newDoctorPhoto = document.getElementById("newDoctorPhoto");
  const newDoctorPhotoPreview = document.getElementById("newDoctorPhotoPreview");
  const createMessage = document.getElementById("createDoctorMessage");
  setupDoctorPhotoInput(newDoctorPhoto, newDoctorPhotoPreview, createMessage);
  if (form) form.addEventListener("submit", async function(event) {
    event.preventDefault();
    const message = document.getElementById("createDoctorMessage");
    const button = form.querySelector("button[type=submit]");
    const payload = {
      name: form.elements.doctorName.value.trim(),
      email: form.elements.doctorEmail.value.trim(),
      phone: form.elements.doctorPhone.value.trim(),
      specialty: form.elements.newDoctorSpecialty.value.trim(),
      password: form.elements.password.value,
      availableDays: Array.from(form.querySelectorAll('[name="availableDays"]:checked')).map(input => input.value),
      slots: Array.from(form.querySelectorAll('[name="slots"]:checked')).map(input => input.value),
    };
    if (!payload.availableDays.length || !payload.slots.length) {
      message.textContent = "Select at least one working day and one time slot.";
      return;
    }
    const photoFile = newDoctorPhoto && newDoctorPhoto.files[0];
    const photoError = validateDoctorPhoto(photoFile);
    if (photoError) {
      message.textContent = photoError;
      return;
    }
    button.disabled = true;
    message.textContent = "Creating doctor account...";
    try {
      const data = await adminRequest("/api/admin/doctors", { method: "POST", body: JSON.stringify(payload) });
      let photoWarning = "";
      if (photoFile) {
        try {
          const photoResult = await uploadDoctorPhoto(data.doctor.id, photoFile);
          if (photoResult.warning) photoWarning = " " + photoResult.message;
        } catch (error) {
          photoWarning = " Photo upload failed: " + error.message + " You can add it from View Details.";
        }
      }
      message.textContent = "Doctor account created. Share credentials with the doctor — email: " +
        payload.email + ", password: " + payload.password + "." + photoWarning;
      form.reset();
      setDoctorPhotoPreview(newDoctorPhotoPreview, "");
    } catch (error) {
      message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  const doctorDetailsForm = document.getElementById("doctorDetailsForm");
  const doctorPhotoFile = document.getElementById("doctorPhotoFile");
  const doctorPhotoPreview = document.getElementById("doctorPhotoPreview");
  const detailsMessage = document.getElementById("doctorDetailsMessage");
  setupDoctorPhotoInput(doctorPhotoFile, doctorPhotoPreview, detailsMessage);
  const removeDoctorPhotoButton = document.getElementById("removeDoctorPhoto");
  if (removeDoctorPhotoButton) removeDoctorPhotoButton.addEventListener("click", async function() {
    if (!confirm("Remove this doctor's photo?")) return;
    removeDoctorPhotoButton.disabled = true;
    detailsMessage.textContent = "Removing photo...";
    try {
      const data = await adminRequest(
        "/api/admin/doctors/" + encodeURIComponent(doctorDetailsForm.dataset.doctorId) + "/photo",
        { method: "DELETE" }
      );
      setDoctorPhotoPreview(doctorPhotoPreview, "");
      doctorPhotoFile.value = "";
      removeDoctorPhotoButton.hidden = true;
      detailsMessage.textContent = data.message;
    } catch (error) {
      detailsMessage.textContent = error.message;
    } finally {
      removeDoctorPhotoButton.disabled = false;
    }
  });
  if (doctorDetailsForm) doctorDetailsForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    const message = document.getElementById("doctorDetailsMessage");
    const button = doctorDetailsForm.querySelector('button[type="submit"]');
    const payload = {
      name: doctorDetailsForm.elements.doctorName.value.trim(),
      email: doctorDetailsForm.elements.doctorEmail.value.trim(),
      phone: doctorDetailsForm.elements.doctorPhone.value.trim(),
      specialty: doctorDetailsForm.elements.newDoctorSpecialty.value.trim(),
      availableDays: Array.from(doctorDetailsForm.querySelectorAll('[name="availableDays"]:checked')).map(input => input.value),
      slots: Array.from(doctorDetailsForm.querySelectorAll('[name="slots"]:checked')).map(input => input.value),
    };
    const password = doctorDetailsForm.elements.password.value;
    if (password) payload.password = password;
    const photoFile = doctorPhotoFile && doctorPhotoFile.files[0];
    const photoError = validateDoctorPhoto(photoFile);
    if (photoError) {
      message.textContent = photoError;
      return;
    }
    if (!payload.availableDays.length || !payload.slots.length) {
      message.textContent = "Select at least one working day and one time slot.";
      return;
    }
    button.disabled = true;
    message.textContent = "Saving doctor details...";
    try {
      await adminRequest("/api/admin/doctors/" + encodeURIComponent(doctorDetailsForm.dataset.doctorId), {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      doctorDetailsForm.elements.password.value = "";
      let photoMessage = "";
      if (photoFile) {
        try {
          const photoResult = await uploadDoctorPhoto(doctorDetailsForm.dataset.doctorId, photoFile);
          setDoctorPhotoPreview(doctorPhotoPreview, photoResult.photoUrl);
          doctorPhotoFile.value = "";
          removeDoctorPhotoButton.hidden = false;
          if (photoResult.warning) photoMessage = " " + photoResult.message;
        } catch (error) {
          message.textContent = "Doctor details saved, but photo upload failed: " + error.message;
          return;
        }
      }
      message.textContent = (password
        ? "Doctor details saved. Share the new password securely with the doctor."
        : "Doctor details and timetable saved.") + photoMessage;
    } catch (error) {
      message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
});
