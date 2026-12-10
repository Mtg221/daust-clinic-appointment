import { useState } from "react";
import { clinic } from "../app";
import { BookingScreen } from "./BookingScreen";
import { ConsultationScreen } from "./ConsultationScreen";
import { PatientScreen } from "./PatientScreen";
import {
  CalendarIcon,
  ClipboardCheckIcon,
  StethoscopeIcon,
  UserIcon,
  WalletIcon,
} from "./icons";

type ActiveTab = "booking" | "consultation" | "patient";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("booking");
  const [, setVersion] = useState(0);

  const refresh = () => setVersion((v) => v + 1);

  const doctors = clinic.getDoctors();
  const appointments = clinic.getAllAppointments();
  const patients = clinic.getPatients();
  const scheduledCount = appointments.filter((a) => a.isScheduled()).length;
  const totalUnpaid = patients.reduce((sum, p) => sum + p.getUnpaidBalance(), 0);

  return (
    <div className="app-shell">
      <header className="hero-header">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1>DAUST Clinic Appointment System</h1>
            <p className="hero-subtitle">
              Real-time clinic scheduling, consultations, billing, and patient
              services — built in TypeScript by Makhemout, Bachir &amp; Fally.
            </p>
            <div className="hero-pulse" aria-label="Live clinic summary">
              <span className="pulse-chip">
                <StethoscopeIcon className="icon-sm" />
                <strong>{doctors.length}</strong> Doctors
              </span>
              <span className="pulse-chip">
                <CalendarIcon className="icon-sm" />
                <strong>{scheduledCount}</strong> Scheduled
              </span>
              <span className="pulse-chip">
                <WalletIcon className="icon-sm" />
                <strong>{totalUnpaid.toLocaleString()}</strong> FCFA Pending
              </span>
            </div>
          </div>

          <div className="hero-media">
            <img
              src="/images/clinic-hero.jpg"
              alt="Sunlit modern DAUST Clinic reception atrium"
            />
          </div>
        </div>
      </header>

      <div className="nav-wrap">
        <nav className="tab-bar" aria-label="Clinic areas">
          <button
            type="button"
            className={activeTab === "booking" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("booking")}
          >
            <CalendarIcon />
            <span>Scheduling &amp; Booking</span>
            <span className="tab-owner">Makhemout</span>
          </button>
          <button
            type="button"
            className={
              activeTab === "consultation" ? "tab-btn active" : "tab-btn"
            }
            onClick={() => setActiveTab("consultation")}
          >
            <ClipboardCheckIcon />
            <span>Consultations &amp; Billing</span>
            <span className="tab-owner">Bachir</span>
          </button>
          <button
            type="button"
            className={activeTab === "patient" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("patient")}
          >
            <UserIcon />
            <span>Patient Services</span>
            <span className="tab-owner">Fally</span>
          </button>
        </nav>
      </div>

      <main className="main-content">
        {activeTab === "booking" && <BookingScreen onChange={refresh} />}
        {activeTab === "consultation" && (
          <ConsultationScreen onChange={refresh} />
        )}
        {activeTab === "patient" && <PatientScreen onChange={refresh} />}
      </main>

      <footer className="app-footer">
        <span>DAUST Fall 2026 — Object-Oriented Programming Final Project</span>
        <span>Data persists locally via LocalStorageRepository</span>
      </footer>
    </div>
  );
}
