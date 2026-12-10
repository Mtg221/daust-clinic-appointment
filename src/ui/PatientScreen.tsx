import { useState } from "react";
import { clinic } from "../app";

interface PatientScreenProps {
  onChange: () => void;
}

interface Feedback {
  ok: boolean;
  message: string;
}

export function PatientScreen({ onChange }: PatientScreenProps) {
  const patients = clinic.getPatients();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState(
    patients[0]?.getId() ?? "",
  );
  const [cancelFeedback, setCancelFeedback] = useState<Feedback | null>(null);

  const searchResults = clinic.searchAppointments(searchQuery);
  const myAppointments = clinic.getAppointmentsOf(selectedPatientId);

  function handleCancelAppointment(appointmentId: string): void {
    const result = clinic.cancelAppointment(appointmentId);
    if (result.ok) {
      setCancelFeedback({
        ok: true,
        message: `Appointment ${appointmentId} cancelled and doctor slot released.`,
      });
      onChange();
    } else {
      setCancelFeedback({
        ok: false,
        message: result.reason,
      });
    }
  }

  return (
    <div className="screen-grid">
      <section className="card">
        <div className="card-header">
          <h2>Search Appointments</h2>
          <span className="pill">Patient</span>
        </div>
        <div className="form-stack">
          <label className="field">
            <span>Search by doctor, patient, type, slot, or status</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. Cardiology, Emergency, Awa, SCHEDULED..."
            />
          </label>
        </div>

        <div className="sublist">
          <h3>Matching Appointments ({searchResults.length})</h3>
          {searchResults.length === 0 ? (
            <p className="muted">No appointments match that search.</p>
          ) : (
            <ul className="item-list">
              {searchResults.map((appointment) => (
                <li key={appointment.getId()} className="list-item">
                  <div className="list-item-main">
                    <span>{appointment.describe()}</span>
                    <span
                      className={`badge badge-${appointment.getStatus().toLowerCase()}`}
                    >
                      {appointment.getStatus()}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>View &amp; Cancel My Appointments</h2>
          <span className="pill">Patient</span>
        </div>
        <div className="form-stack">
          <label className="field">
            <span>Select Patient</span>
            <select
              value={selectedPatientId}
              onChange={(e) => {
                setSelectedPatientId(e.target.value);
                setCancelFeedback(null);
              }}
            >
              {patients.map((patient) => (
                <option key={patient.getId()} value={patient.getId()}>
                  [{patient.getId()}] {patient.describe()}
                </option>
              ))}
            </select>
          </label>
        </div>

        {cancelFeedback && (
          <div
            className={
              cancelFeedback.ok ? "banner banner-success" : "banner banner-error"
            }
          >
            {cancelFeedback.message}
          </div>
        )}

        <div className="sublist">
          <h3>Patient Appointments ({myAppointments.length})</h3>
          {myAppointments.length === 0 ? (
            <p className="muted">This patient has no appointments yet.</p>
          ) : (
            <ul className="item-list">
              {myAppointments.map((appointment) => (
                <li key={appointment.getId()} className="list-item">
                  <div className="list-item-main">
                    <span>{appointment.describe()}</span>
                    <span
                      className={`badge badge-${appointment.getStatus().toLowerCase()}`}
                    >
                      {appointment.getStatus()}
                    </span>
                  </div>
                  <div className="meta-row">
                    <span className="muted">
                      Duration: {appointment.getDurationMinutes()} min
                    </span>
                    <span className="muted">
                      Base fee: {appointment.getBaseFee()} FCFA
                    </span>
                  </div>
                  {appointment.getNotes() !== "" && (
                    <p className="notes-line">Notes: {appointment.getNotes()}</p>
                  )}
                  <div className="action-row">
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => handleCancelAppointment(appointment.getId())}
                    >
                      Cancel Appointment
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
