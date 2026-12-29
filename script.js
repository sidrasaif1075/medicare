// script.js - Appointment booking (doctor slots) + Admin/Doctor portal list
const API = (typeof API_BASE !== "undefined") ? API_BASE : (window.location.port === "5000" ? "" : "http://localhost:5000");

function esc(t) {
  return String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function localDateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function appointmentEndDate(appointment) {
  const dateMatch = String(appointment.date || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = String(appointment.time || "").trim().match(/^(0?[1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i);
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour12 = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const meridiem = timeMatch[3].toUpperCase();
  const hour24 = hour12 % 12 + (meridiem === "PM" ? 12 : 0);
  const start = new Date(year, month - 1, day, hour24, minute);
  if (start.getFullYear() !== year || start.getMonth() !== month - 1 || start.getDate() !== day) return null;
  start.setMinutes(start.getMinutes() + 30);
  return start;
}

function appointmentEndLabel(appointment) {
  const end = appointmentEndDate(appointment);
  return end ? end.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
}

async function showSlots() {
  const box = document.getElementById("slotBox");
  if (!box) return;
  const doctorLabel = document.getElementById("doctor").value;
  const date = document.getElementById("date").value;
  const timeInput = document.getElementById("time");
  timeInput.value = "";
  const doc = (typeof findDoctorByLabel === "function") ? findDoctorByLabel(doctorLabel) : null;
  if (!doc) {
    box.innerHTML = '<p style="color:#777;font-size:14px;margin:0;">Pehle doctor select karein, phir us ke available slots yahan show honge.</p>';
    return;
  }
  let booked = [];
  let slots = doc.slots || [];
  if (date) {
    try {
      const res = await fetch(API + "/api/doctors/slots?doctor=" + encodeURIComponent(doc.name) + "&date=" + date);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Doctor ka timetable load nahi hua.");
      booked = data.bookedTimes || [];
      slots = data.slots || [];
    } catch (error) {
      box.textContent = error.message;
      return;
    }
  }
  box.innerHTML = "";
  const info = document.createElement("p");
  info.style.cssText = "width:100%;color:#0b3d66;font-weight:600;font-size:14px;margin:0 0 2px;";
  info.textContent = doc.name + " available: " + (doc.days || "No working days set") +
    (date ? "" : " — date select karein taake booked slots bhi nazar ayen");
  box.appendChild(info);
  if (!slots.length) {
    const unavailable = document.createElement("p");
    unavailable.textContent = date ? "Doctor is date par available nahi." : "Is doctor ka timetable abhi set nahi hua.";
    box.appendChild(unavailable);
  }
  slots.forEach(slot => {
    const isBooked = booked.includes(slot);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = isBooked ? slot + " (Booked)" : slot;
    btn.disabled = isBooked;
    btn.style.cssText = "padding:10px 16px;border-radius:30px;border:2px solid #00b4a2;font-weight:bold;cursor:pointer;" +
      (isBooked ? "background:#eee;color:#999;border-color:#ccc;cursor:not-allowed;" : "background:white;color:#0b3d66;");
    btn.onclick = () => {
      timeInput.value = slot;
      box.querySelectorAll("button").forEach(b => { if (!b.disabled) { b.style.background = "white"; b.style.color = "#0b3d66"; } });
      btn.style.background = "#00b4a2"; btn.style.color = "white";
    };
    box.appendChild(btn);
  });
}

async function loadDoctorOptions(select) {
  const response = await fetch(API + "/api/doctors");
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Doctors load nahi ho sake.");
  DOCTORS = data.doctors || [];
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select Doctor";
  select.appendChild(placeholder);
  DOCTORS.forEach(doctor => {
    const option = document.createElement("option");
    option.value = doctor.name;
    option.textContent = doctor.name + " - " + doctor.specialty;
    select.appendChild(option);
  });
}

async function loadHomeDoctors() {
  const list = document.getElementById("doctorList");
  const message = document.getElementById("doctorListMessage");
  try {
    const response = await fetch(API + "/api/doctors");
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Doctors load nahi ho sake.");
    DOCTORS = data.doctors || [];
    list.innerHTML = "";
    if (!DOCTORS.length) {
      message.textContent = "Doctors will be listed here once the admin adds them.";
      return;
    }
    message.textContent = "";
    DOCTORS.forEach(doctor => {
      const card = document.createElement("div");
      card.className = "card";
      const image = document.createElement("img");
      image.src = doctor.photoUrl || "doctor-placeholder.svg";
      image.alt = (doctor.name || "Doctor") + " photo";
      image.onerror = function() {
        this.onerror = null;
        this.src = "doctor-placeholder.svg";
      };
      const name = document.createElement("h3");
      name.textContent = doctor.name;
      const specialty = document.createElement("p");
      specialty.textContent = doctor.specialty;
      const schedule = document.createElement("p");
      schedule.style.cssText = "color:#0b3d66;font-weight:600;";
      const availableDays = Array.isArray(doctor.availableDays)
        ? doctor.availableDays.join(", ")
        : doctor.days || "";
      schedule.textContent = "Available: " + availableDays + " | " + (doctor.slots || []).join(", ");
      const book = document.createElement("button");
      book.textContent = "Book Now";
      book.onclick = () => {
        window.location.href = "appointment.html?doctor=" + encodeURIComponent(doctor.name);
      };
      card.append(image, name, specialty, schedule, book);
      list.appendChild(card);
    });
  } catch (error) {
    message.textContent = error.message;
  }
}

function renderAppointmentRow(appointment, user) {
  const status = appointment.status === "Confirmed" ? "Accepted" : appointment.status;
  const row = document.createElement("tr");
  const end = appointmentEndDate(appointment);
  const completionAllowed = end && Date.now() >= end.getTime();
  const actions = user && user.role === "admin" && status === "Pending"
    ? '<div class="appointment-actions" role="group" aria-label="Appointment decision">' +
      '<button type="button" class="appointment-action-button appointment-action-accept" aria-label="Accept appointment for ' +
      esc(appointment.name) + '" onclick="changeStatus(\'' + esc(appointment._id) + '\',\'Accepted\',this)">Accept</button>' +
      '<button type="button" class="appointment-action-button appointment-action-reject" aria-label="Reject appointment for ' +
      esc(appointment.name) + '" onclick="changeStatus(\'' + esc(appointment._id) + '\',\'Rejected\',this)">Reject</button></div>'
    : user && user.role === "doctor" && status === "Accepted" && completionAllowed
      ? '<div class="appointment-actions" role="group" aria-label="Appointment actions">' +
        '<button type="button" class="appointment-action-button appointment-action-accept" onclick="changeStatus(\'' +
        esc(appointment._id) + '\',\'Completed\',this)">Mark Completed</button></div>'
      : user && user.role === "doctor" && status === "Accepted"
        ? '<span class="appointment-action-availability">Available after ' + esc(appointmentEndLabel(appointment) || "the appointment ends") + '</span>'
      : "";
  row.innerHTML =
    "<td>" + esc(appointment.name) + "<br><small>" + esc(appointment.email) + "</small></td>" +
    "<td>" + esc(appointment.doctor) + "</td>" +
    "<td>" + esc(appointment.date) + "</td>" +
    "<td>" + esc(appointment.time) + "</td>" +
    "<td>" + esc(appointment.phone) + "</td>" +
    "<td>" + esc(appointment.reason) + "</td>" +
    '<td><b class="appointment-status-label appointment-status-' + esc(String(status).toLowerCase()) + '">' + esc(status) + "</b></td>" +
    '<td class="appointment-action-cell">' + actions +
    '<span class="appointment-action-message" role="status" aria-live="polite"></span></td>';
  return row;
}

function setupDoctorAppointmentTabs() {
  const tabs = Array.from(document.querySelectorAll(".doctor-history-tab"));
  if (!tabs.length) return;
  const selectTab = (selectedTab, moveFocus) => {
    tabs.forEach(tab => {
      const selected = tab === selectedTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });
    if (moveFocus) selectedTab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectTab(tab, false));
    tab.addEventListener("keydown", event => {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(tabs[nextIndex], true);
    });
  });
}

document.addEventListener("DOMContentLoaded", function () {
  if (document.getElementById("doctorAppointmentHistory")) setupDoctorAppointmentTabs();
  if (document.getElementById("doctorStats")) {
    loadDoctorDashboard();
    window.setInterval(loadDoctorDashboard, 30000);
  }
  if (document.getElementById("doctorProfileName")) loadDoctorProfile();
  if (document.getElementById("doctorList")) loadHomeDoctors();
  const doctorSel = document.getElementById("doctor");
  const dateInput = document.getElementById("date");
  if (doctorSel) {
    const wanted = new URLSearchParams(window.location.search).get("doctor");
    if (dateInput) dateInput.min = new Date().toISOString().split("T")[0];
    doctorSel.addEventListener("change", showSlots);
    if (dateInput) dateInput.addEventListener("change", showSlots);
    loadDoctorOptions(doctorSel).then(() => {
      if (wanted) {
        const match = DOCTORS.find(doctor => doctor.name.startsWith(wanted));
        if (match) doctorSel.value = match.name;
      }
      showSlots();
    }).catch(error => {
      const box = document.getElementById("slotBox");
      if (box) box.textContent = error.message;
    });
  }

  const form = document.getElementById("appointmentForm");
  if (form) {
    const user = (typeof getLoggedInUser === "function") ? getLoggedInUser() : null;
    const loginNotice = document.getElementById("loginNotice");
    if (!user || user.role !== "patient" || !getToken()) {
      if (loginNotice) loginNotice.style.display = "block";
    }
    if (user && user.role === "patient") {
      const nameInput = document.getElementById("patientName");
      const phoneInput = document.getElementById("phone");
      nameInput.value = nameInput.defaultValue = user.name || "";
      phoneInput.value = phoneInput.defaultValue = user.phone || "";
    }
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const msg = document.getElementById("successMsg");
      const patient = typeof getLoggedInUser === "function" ? getLoggedInUser() : null;
      if (!patient || patient.role !== "patient" || !getToken()) {
        msg.style.color = "red";
        msg.textContent = "Please log in as a patient before booking. This is required to save the appointment in your history.";
        if (loginNotice) loginNotice.style.display = "block";
        return;
      }
      const appointment = {
        name: document.getElementById("patientName").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email: (document.getElementById("patientEmail")||{}).value || "",
        doctor: document.getElementById("doctor").value,
        date: document.getElementById("date").value,
        time: document.getElementById("time").value,
        reason: document.getElementById("reason").value.trim(),
        status: "Pending",
      };
      if (!appointment.time) {
        msg.style.color = "red";
        msg.textContent = "Pehle doctor ka ek available time slot select karein.";
        return;
      }
      msg.style.color = "#0b3d66";
      msg.textContent = "Appointment book ho rahi hai...";
      try {
        const res = await fetch(API + "/api/appointments", {
          method: "POST", headers: {
            "Content-Type": "application/json",
            ...(typeof getToken === "function" && getToken() ? { "Authorization": "Bearer " + getToken() } : {}),
          },
          body: JSON.stringify(appointment),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Booking nahi ho saki.");
        msg.style.color = "green";
        msg.textContent = "Appointment book ho gayi hai! Status: Pending. Admin will review it. Check the status on your patient dashboard.";
        const dashboardLink = document.getElementById("dashboardLink");
        if (dashboardLink && patient && patient.role === "patient") dashboardLink.hidden = false;
        form.reset(); showSlots();
      } catch (err) {
        msg.style.color = "red";
        msg.textContent = err.message + " (Check karein backend chal raha hai: cd backend, npm start)";
      }
    });
  }

  const user = (typeof getLoggedInUser === "function") ? getLoggedInUser() : null;
  if ((document.getElementById("appointmentList") || document.getElementById("todayAppointments")) &&
      (!document.getElementById("patientHistory") || (user && user.role === "patient"))) {
    loadAppointments();
    if (user && user.role === "doctor" && document.getElementById("doctorAppointmentHistory")) {
      window.setInterval(loadAppointments, 30000);
    }
  }
});

async function loadDoctorDashboard() {
  const errorBox = document.getElementById("doctorHomeError");
  try {
    const res = await fetch(API + "/api/appointments", {
      headers: { "Authorization": "Bearer " + (typeof getToken === "function" ? getToken() : "") },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Appointments could not be loaded.");
    const appointments = data.appointments || [];
    const todayKey = localDateKey(new Date());
    const statuses = appointments.map(app => app.status === "Confirmed" ? "Accepted" : app.status);
    const counts = {
      Pending: statuses.filter(status => status === "Pending").length,
      Accepted: statuses.filter(status => status === "Accepted").length,
      Today: appointments.filter(app => app.date === todayKey && app.status !== "Rejected").length,
      Upcoming: appointments.filter(app => app.date > todayKey && app.status !== "Rejected").length,
      Completed: statuses.filter(status => status === "Completed").length,
      Rejected: statuses.filter(status => status === "Rejected").length,
    };
    const statElements = {
      Pending: "doctorStatPending",
      Accepted: "doctorStatAccepted",
      Today: "doctorStatToday",
      Upcoming: "doctorStatUpcoming",
      Completed: "doctorStatCompleted",
      Rejected: "doctorStatRejected",
    };
    Object.keys(statElements).forEach(status => {
      const element = document.getElementById(statElements[status]);
      if (element) element.textContent = String(counts[status]);
    });
    if (errorBox) errorBox.textContent = "";
  } catch (error) {
    if (errorBox) errorBox.textContent = error.message;
  }
}

async function loadDoctorProfile() {
  const errorBox = document.getElementById("doctorProfileError");
  try {
    const res = await fetch(API + "/api/auth/me", {
      headers: { "Authorization": "Bearer " + (typeof getToken === "function" ? getToken() : "") },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Doctor profile could not be loaded.");
    const doctor = data.user || {};
    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value || "Not provided";
    };
    setText("doctorProfileName", doctor.doctorName || doctor.name);
    setText("doctorProfileSpecialty", doctor.specialty);
    setText("doctorProfileEmail", doctor.email);
    setText("doctorProfilePhone", doctor.phone);
    setText("doctorProfileDays", (doctor.availableDays || []).join(", "));
    setText("doctorProfileSlots", (doctor.slots || []).join(", "));
    const photo = document.getElementById("doctorProfilePhoto");
    if (photo && doctor.photoUrl) {
      photo.src = /^https?:\/\//i.test(doctor.photoUrl) ? doctor.photoUrl : API + doctor.photoUrl;
    }
    if (errorBox) errorBox.textContent = "";
  } catch (error) {
    if (errorBox) errorBox.textContent = error.message;
  }
}

async function loadAppointments() {
  const list = document.getElementById("appointmentList");
  const noData = document.getElementById("noData");
  try {
    const res = await fetch(API + "/api/appointments", {
      headers: { "Authorization": "Bearer " + (typeof getToken === "function" ? getToken() : "") },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "List load nahi hui.");
    const appointments = data.appointments || [];
    const user = (typeof getLoggedInUser === "function") ? getLoggedInUser() : null;
    if (user && user.role === "doctor") {
      const todayKey = localDateKey(new Date());
      const visibleAppointments = appointments.filter(app =>
        ["Accepted", "Confirmed", "Completed"].includes(app.status)
      );
      const groups = {
        today: visibleAppointments.filter(app => app.date === todayKey && app.status !== "Completed"),
        upcoming: visibleAppointments.filter(app => app.date > todayKey && app.status !== "Completed"),
        completed: visibleAppointments.filter(app => app.status === "Completed" || app.date < todayKey),
      };
      Object.keys(groups).forEach(group => {
        const target = document.getElementById(group + "Appointments");
        const empty = document.getElementById(group + "NoData");
        if (!target) return;
        target.innerHTML = "";
        groups[group].forEach(app => target.appendChild(renderAppointmentRow(app, user)));
        if (empty) empty.style.display = groups[group].length ? "none" : "block";
      });
    } else if (list) {
      list.innerHTML = "";
      if (noData) noData.style.display = appointments.length ? "none" : "block";
      appointments.forEach(app => list.appendChild(renderAppointmentRow(app, user)));
    }
  } catch (err) {
    if (noData) { noData.style.display = "block"; noData.textContent = err.message; }
    const errorBox = document.getElementById("appointmentsError");
    if (errorBox) errorBox.textContent = err.message;
  }
}

async function changeStatus(id, status, button) {
  const row = button.closest("tr");
  const actionGroup = row.querySelector(".appointment-actions");
  const feedback = row.querySelector(".appointment-action-message");
  const buttons = Array.from(actionGroup.querySelectorAll("button"));
  const originalLabel = button.textContent;
  buttons.forEach(actionButton => { actionButton.disabled = true; });
  button.textContent = "Saving...";
  feedback.textContent = "";
  try {
    const res = await fetch(API + "/api/appointments/" + id + "/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getToken() },
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Status change nahi hua.");
    const statusLabel = row.querySelector(".appointment-status-label");
    statusLabel.textContent = status;
    statusLabel.className = "appointment-status-label appointment-status-" + status.toLowerCase();
    actionGroup.remove();
    feedback.textContent = status === "Accepted"
      ? "Appointment accepted."
      : status === "Rejected"
        ? "Appointment rejected."
        : "Appointment marked completed.";
    if (status === "Completed") {
      loadAppointments();
      loadDoctorDashboard();
    }
  } catch (error) {
    feedback.textContent = error.message;
    buttons.forEach(actionButton => { actionButton.disabled = false; });
    button.textContent = originalLabel;
  }
}

async function deleteAppointment(id) {
  if (!confirm("Ye appointment delete kar dein?")) return;
  await fetch(API + "/api/appointments/" + id, {
    method: "DELETE", headers: { "Authorization": "Bearer " + getToken() },
  });
  loadAppointments();
}

async function clearAll() {
  if (!confirm("Saari appointments delete kar dein?")) return;
  await fetch(API + "/api/appointments", {
    method: "DELETE", headers: { "Authorization": "Bearer " + getToken() },
  });
  loadAppointments();
}

