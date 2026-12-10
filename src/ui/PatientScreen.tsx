import { useState } from "react";
import { clinic } from "../app";
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  DoctorAvatar,
  SearchIcon,
  ShieldCheckIcon,
  WalletIcon,
  XCircleIcon,
} from "./icons";

interface PatientScreenProps {
  onChange: () => void;
}

interface Feedback {
  ok: boolean;
  message: string;
}

const SEARCH_FILTERS = ["", "Cardiology", "Emergency", "SCHEDULED", "COMPLETED"];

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
          <div className="card-title-group">
            <span className="card-icon">
              <SearchIcon />
            </span>
            <h2>Search Appointments</h2>
          </div>
          <span className="actor-pill">Patient</span>
        </div>

        <div className="form-stack">
          <label className="field">
            <span>Search by doctor, specialty, patient, type, slot, or status</span>
            <div className="search-input-wrap">
              <SearchIcon className="search-icon" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Cardiology, Emergency, Awa, SCHEDULED..."
              />
            </div>
            <div className="chip-row">
              {SEARCH_FILTERS.map((term) => (
                <button
                  key={term || "all"}
                  type="button"
                  className={
                    searchQuery === term ? "quick-chip active" : "quick-chip"
                  }
                  onClick={() => setSearchQuery(term)}
                >
                  {term === "" ? "All" : term}
                </button>
              ))}
            </div>
          </label>
        </div>

        <div className="sublist">
          <div className="sublist-head">
            <h3>Matching Appointments ({searchResults.length})</h3>
          </div>
          {searchResults.length === 0 ? (
            <div className="empty-state">
              No appointments match &ldquo;{searchQuery}&rdquo;. Try another
              specialty, doctor name, or status.
            </div>
          ) : (
            <ul className="item-list">
              {searchResults.map((appointment) => (
                <li key={appointment.getId()} className="list-item">
                  <div className="list-item-main">
                    <div className="person-cell">
                      <DoctorAvatar
                        doctorId={appointment.getDoctor().getId()}
                        name={appointment.getDoctor().getName()}
                        size="sm"
                      />
                      <span>{appointment.describe()}</span>
                    </div>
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
          <div className="card-title-group">
            <span className="card-icon">
              <CalendarIcon />
            </span>
            <h2>View &amp; Cancel My Appointments</h2>
          </div>
          <span className="actor-pill">Patient</span>
        </div>

        <div className="form-stack">
          <div className="field">
            <span>Select Patient</span>
            <div className="patient-pills" role="radiogroup" aria-label="Select Patient">
              {patients.map((patient) => {
                const isSelected = patient.getId() === selectedPatientId;
                return (
                  <button
                    key={patient.getId()}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={
                      isSelected ? "patient-pill active" : "patient-pill"
                    }
                    onClick={() => {
                      setSelectedPatientId(patient.getId());
                      setCancelFeedback(null);
                    }}
                  >
                    <strong>
                      [{patient.getId()}] {patient.getName()}
                    </strong>
                    <span>
                      {patient.getCoverageRate() > 0
                        ? `Insured ${Math.round(patient.getCoverageRate() * 100)}%`
                        : "Standard"}{" "}
                      · {patient.getUnpaidBalance().toLocaleString()} FCFA
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {cancelFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={
              cancelFeedback.ok
                ? "banner banner-success"
                : "banner banner-error"
            }
          >
            {cancelFeedback.ok ? <CheckCircleIcon /> : <XCircleIcon />}
            <span>{cancelFeedback.message}</span>
          </div>
        )}

        <div className="sublist">
          <div className="sublist-head">
            <h3>Patient Appointments ({myAppointments.length})</h3>
          </div>
          {myAppointments.length === 0 ? (
            <div className="empty-state">
              This patient has no appointments yet.
            </div>
          ) : (
            <ul className="item-list">
              {myAppointments.map((appointment) => (
                <li key={appointment.getId()} className="list-item">
                  <div className="list-item-main">
                    <div className="person-cell">
                      <DoctorAvatar
                        doctorId={appointment.getDoctor().getId()}
                        name={appointment.getDoctor().getName()}
                        size="sm"
                      />
                      <span>{appointment.describe()}</span>
                    </div>
                    <span
                      className={`badge badge-${appointment.getStatus().toLowerCase()}`}
                    >
                      {appointment.getStatus()}
                    </span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-item">
                      <ClockIcon className="icon-sm" />
                      {appointment.getDurationMinutes()} min
                    </span>
                    <span className="meta-item">
                      <WalletIcon className="icon-sm" />
                      Base fee: {appointment.getBaseFee().toLocaleString()} FCFA
                    </span>
                    {appointment.getPatient().getCoverageRate() > 0 && (
                      <span className="meta-item">
                        <ShieldCheckIcon className="icon-sm" />
                        {Math.round(
                          appointment.getPatient().getCoverageRate() * 100,
                        )}
                        % covered
                      </span>
                    )}
                  </div>
                  {appointment.getNotes() !== "" && (
                    <p className="notes-line">Notes: {appointment.getNotes()}</p>
                  )}
                  <div className="action-row">
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() =>
                        handleCancelAppointment(appointment.getId())
                      }
                    >
                      <XCircleIcon className="icon-sm" />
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
