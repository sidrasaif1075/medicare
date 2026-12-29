# MediCare accounts and dashboards

## Login and account creation

- Everyone uses the same `login.html`. The system routes the signed-in user by
  account role: patients to `patient-dashboard.html`, doctors to `doctor.html`,
  and the admin to `dashboard.html`.
- Patient accounts are created through `signup.html`. Signup always assigns
  the `patient` role; there is no public doctor or admin signup.
- The admin account is always `admin@medicare.com` / `admin123`. The backend
  creates it on startup and restores that password if the account already
  exists.
- The admin creates doctor accounts and shares each doctor's login email and
  password with them.

## Dashboards

- **Admin:** the Home dashboard shows doctor, patient, and appointment totals.
  Separate Appointment History, Doctors, and Patients tabs provide the full
  records. The Doctors tab shows concise doctor cards and links to a separate
  details page for editing profiles and schedules; a separate page adds doctors.
  Doctor specialties are selected from 10 preset options and time slots from a
  checkbox list. Admins can upload JPG, PNG, or WebP doctor photos up to 4 MB;
  uploaded photos are stored in `uploads/doctors`.
  Admin navigation is Home, Appointment History, Doctors, Patients, and Logout.
- **Doctor:** the Home page shows appointment totals by status. Appointment
  History separates approved visits into today, upcoming, past, and completed
  groups; Profile shows the doctor's account and timetable details. Doctors can
  mark an accepted appointment completed only after its 30-minute slot ends.
  The completion action refreshes while Appointment History is open.
- **Patient:** view their appointment history and status, book appointments,
  and log out. Statuses include Pending, Accepted, Rejected, and Completed.
- Appointment history is shown only on the patient dashboard, not the Profile
  page. Signed-in bookings are linked by patient account ID; older email-linked
  bookings remain visible.
- Doctors' available weekdays and time slots are stored in MongoDB and control
  which appointment slots patients can select.

Patients must be logged in to book, so every appointment is linked to the
patient account and appears on the patient dashboard. Existing appointments
linked by email remain visible.

## Run the application

1. Start MongoDB locally or configure the `MONGODB_URI` in `backend/.env`.
2. From the `backend` folder, run:
   ```
   npm install
   npm start
   ```
3. Open **http://localhost:5000**. Use the server address rather than opening
   the HTML files directly.

The Node/MongoDB backend serves the frontend and exposes the login, doctor
management, timetable, and appointment APIs. The older Java files are not used
by this workflow.

If Atlas reports `querySrv ETIMEOUT`, the backend now retries the connection
five times. If all attempts fail, check the internet connection, DNS resolver,
and firewall DNS rules before starting it again.
