// auth.js - Frontend auth helper (real backend se baat karta hai)
// Agar page backend server (port 5000) se khuli hai to same origin,
// warna (Live Server / file) localhost:5000 use hoga.
const API_BASE = window.location.port === "5000" ? "" : "http://localhost:5000";

function saveAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  // Purani dashboard checking ke saath compatibility
  if (user && user.role === "admin") localStorage.setItem("isAdmin", "true");
  else localStorage.removeItem("isAdmin");
}

function getToken() { return localStorage.getItem("token"); }
function getLoggedInUser() {
  try { return JSON.parse(localStorage.getItem("user")); } catch (e) { return null; }
}

function dashboardForRole(role) {
  return {
    patient: "patient-dashboard.html",
    doctor: "doctor.html",
    admin: "dashboard.html",
  }[role] || "login.html";
}

function updateAuthNavigation() {
  const user = getLoggedInUser();
  document.querySelectorAll("nav").forEach(nav => {
    const historyPage = user ? dashboardForRole(user.role) : "patient-dashboard.html";
    const commonPages = [
      "index.html", "appointment.html", "patient-dashboard.html", "dashboard.html",
      "doctor.html", "profile.html", "admin-appointments.html", "admin-doctors.html",
      "admin-patients.html", "admin-add-doctor.html", "admin-doctor-details.html",
      "doctor-appointments.html", "doctor-profile.html",
    ];
    const existingLinks = Array.from(nav.querySelectorAll("a"));
    const extraLinks = existingLinks.filter(link =>
      !commonPages.includes(link.getAttribute("href")) &&
      (!user || link.textContent.trim().toLowerCase() !== "logout")
    );
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const admin = user && user.role === "admin";
    const doctor = user && user.role === "doctor";
    const items = admin ? [
      { href: "dashboard.html", label: "Home" },
      { href: "admin-appointments.html", label: "Appointment History" },
      { href: "admin-doctors.html", label: "Doctors" },
      { href: "admin-patients.html", label: "Patients" },
    ] : doctor ? [
      { href: "doctor.html", label: "Home" },
      { href: "doctor-appointments.html", label: "Appointment History" },
      { href: "doctor-profile.html", label: "Profile" },
    ] : [
      { href: "index.html", label: "Home" },
      { href: "appointment.html", label: "Book Appointment" },
      { href: historyPage, label: "Appointment History" },
      { href: "profile.html", label: "Profile" },
    ];
    let activePage = currentPage;
    if (admin && ["admin-add-doctor.html", "admin-doctor-details.html"].includes(currentPage)) {
      activePage = "admin-doctors.html";
    }
    if (user) items.push({ href: "#", label: "Logout" });

    nav.textContent = "";
    items.forEach(item => {
      const link = document.createElement("a");
      link.href = item.href;
      link.textContent = item.label;
      if (item.href === activePage) link.setAttribute("aria-current", "page");
      if (item.label === "Logout") {
        link.addEventListener("click", event => {
          event.preventDefault();
          logoutUser();
        });
      }
      nav.appendChild(link);
    });
    extraLinks.forEach(link => {
      if (user && ["login.html", "doctor-login.html", "admin-login.html", "signup.html"].includes(link.getAttribute("href"))) return;
      nav.appendChild(link);
    });
  });

  if (!document.getElementById("activeNavStyle")) {
    const style = document.createElement("style");
    style.id = "activeNavStyle";
    style.textContent = "nav a { position: relative; } nav a[aria-current='page']::after { content: ''; position: absolute; left: 0; right: 0; bottom: -7px; height: 2px; background: #00b4a2; }";
    document.head.appendChild(style);
  }
}

function redirectIfAuthenticated(role, destination) {
  const user = getLoggedInUser();
  if (getToken() && user && user.role === role) {
    window.location.replace(destination);
  }
}

function logoutUser() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("isAdmin");
  window.location.href = "index.html";
}

async function apiPost(path, body) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new Error("Server se connection nahi ho raha. Pehle backend chalayein: cd backend, npm install, npm start");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Kuch ghalat ho gaya.");
  return data;
}

document.addEventListener("DOMContentLoaded", updateAuthNavigation);
