import { useState } from "react";
import { BookingScreen } from "./BookingScreen";
import { ConsultationScreen } from "./ConsultationScreen";
import { PatientScreen } from "./PatientScreen";

type ActiveTab = "booking" | "consultation" | "patient";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("booking");
  const [, setVersion] = useState(0);

  const refresh = () => setVersion((v) => v + 1);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <h1>DAUST Clinic Appointment System</h1>
          <p className="subtitle">
            OOP Final Project — Makhemout, Bachir &amp; Fally
          </p>
        </div>
      </header>

      <nav className="tab-bar" aria-label="Clinic areas">
        <button
          type="button"
          className={activeTab === "booking" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("booking")}
        >
          Scheduling &amp; Booking (Makhemout)
        </button>
        <button
          type="button"
          className={activeTab === "consultation" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("consultation")}
        >
          Consultations &amp; Billing (Bachir)
        </button>
        <button
          type="button"
          className={activeTab === "patient" ? "tab-btn active" : "tab-btn"}
          onClick={() => setActiveTab("patient")}
        >
          Patient Services (Fally)
        </button>
      </nav>

      <main className="main-content">
        {activeTab === "booking" && <BookingScreen onChange={refresh} />}
        {activeTab === "consultation" && (
          <ConsultationScreen onChange={refresh} />
        )}
        {activeTab === "patient" && <PatientScreen onChange={refresh} />}
      </main>
    </div>
  );
}
