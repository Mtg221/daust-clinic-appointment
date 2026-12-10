import { useState } from "react";
import type { FormEvent } from "react";
import { clinic } from "../app";
import { Doctor } from "../domain/Doctor";
import { EmergencyVisit } from "../domain/EmergencyVisit";
import { GeneralConsultation } from "../domain/GeneralConsultation";
import { SpecialistConsultation } from "../domain/SpecialistConsultation";
import type { AppointmentFactory } from "../services/ClinicService";
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  DoctorAvatar,
  HeartPulseIcon,
  StethoscopeIcon,
  UserPlusIcon,
  XCircleIcon,
} from "./icons";

interface BookingScreenProps {
  onChange: () => void;
}

type AppointmentKind = "general" | "specialist" | "emergency";

interface Feedback {
  ok: boolean;
  message: string;
}

const SUGGESTED_SLOTS = [
  "2026-12-16 09:00",
  "2026-12-16 10:30",
  "2026-12-16 14:00",
  "2026-12-17 09:30",
];

export function BookingScreen({ onChange }: BookingScreenProps) {
  const doctors = clinic.getDoctors();
  const patients = clinic.getPatients();

  // Register Doctor form state
  const [doctorId, setDoctorId] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [registerFeedback, setRegisterFeedback] = useState<Feedback | null>(null);

  // Book Appointment form state
  const [selectedPatientId, setSelectedPatientId] = useState(
    patients[0]?.getId() ?? "",
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    doctors[0]?.getId() ?? "",
  );
  const [appointmentKind, setAppointmentKind] =
    useState<AppointmentKind>("general");
  const [referralReason, setReferralReason] = useState("");
  const [triageLevel, setTriageLevel] = useState("Urgent");
  const [slot, setSlot] = useState("2026-12-16 09:00");
  const [bookingFeedback, setBookingFeedback] = useState<Feedback | null>(null);

  function handleRegisterDoctor(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const ok = clinic.registerDoctor(
      new Doctor(doctorId.trim(), doctorName.trim(), specialty.trim()),
    );
    if (ok) {
      setRegisterFeedback({
        ok: true,
        message: `Registered ${doctorName.trim()} (${doctorId.trim()}) — ${specialty.trim()}.`,
      });
      setDoctorId("");
      setDoctorName("");
      setSpecialty("");
      onChange();
    } else {
      setRegisterFeedback({
        ok: false,
        message:
          "Doctor ID, name, and specialty are required, and ID must be unique",
      });
    }
  }

  function handleBookAppointment(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    let factory: AppointmentFactory;
    if (appointmentKind === "specialist") {
      const reason = referralReason.trim() || "Specialist referral";
      factory = (id, patient, doctor, bookedSlot) =>
        new SpecialistConsultation(id, patient, doctor, bookedSlot, reason);
    } else if (appointmentKind === "emergency") {
      const level = triageLevel.trim() || "Urgent";
      factory = (id, patient, doctor, bookedSlot) =>
        new EmergencyVisit(id, patient, doctor, bookedSlot, level);
    } else {
      factory = (id, patient, doctor, bookedSlot) =>
        new GeneralConsultation(id, patient, doctor, bookedSlot);
    }

    const result = clinic.bookAppointment(
      selectedPatientId,
      selectedDoctorId,
      slot,
      factory,
    );

    if (result.ok) {
      setBookingFeedback({
        ok: true,
        message: `Booked! ${result.appointment.describe()}`,
      });
      onChange();
    } else {
      setBookingFeedback({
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
              <UserPlusIcon />
            </span>
            <h2>Register Doctor</h2>
          </div>
          <span className="actor-pill">Receptionist</span>
        </div>

        <form onSubmit={handleRegisterDoctor} className="form-stack">
          <div className="field-row-2">
            <label className="field">
              <span>Doctor ID</span>
              <input
                type="text"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                placeholder="e.g. D4"
              />
            </label>
            <label className="field">
              <span>Specialty</span>
              <input
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g. Pediatrics"
              />
            </label>
          </div>
          <label className="field">
            <span>Full Name</span>
            <input
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="e.g. Dr. Ousmane Diop"
            />
          </label>
          <button type="submit" className="btn-primary">
            <UserPlusIcon className="icon-sm" />
            Register Doctor
          </button>
        </form>

        {registerFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={
              registerFeedback.ok
                ? "banner banner-success"
                : "banner banner-error"
            }
          >
            {registerFeedback.ok ? <CheckCircleIcon /> : <XCircleIcon />}
            <span>{registerFeedback.message}</span>
          </div>
        )}

        <div className="sublist">
          <div className="sublist-head">
            <h3>Medical Team ({doctors.length})</h3>
            <span className="sublist-hint">Click a doctor or slot to fill</span>
          </div>
          <ul className="item-list">
            {doctors.map((doctor) => {
              const bookedSlots = doctor.getBookedSlots();
              const isSelected = doctor.getId() === selectedDoctorId;
              return (
                <li
                  key={doctor.getId()}
                  className={
                    isSelected
                      ? "list-item selectable-row is-selected"
                      : "list-item selectable-row"
                  }
                  onClick={() => setSelectedDoctorId(doctor.getId())}
                >
                  <div className="list-item-main">
                    <div className="person-cell">
                      <DoctorAvatar
                        doctorId={doctor.getId()}
                        name={doctor.getName()}
                        size="md"
                      />
                      <div className="person-text">
                        <strong>
                          [{doctor.getId()}] {doctor.getName()}
                        </strong>
                        <span className="muted">{doctor.getSpecialty()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="chip-row">
                    {bookedSlots.length === 0 ? (
                      <span className="muted">No booked slots yet</span>
                    ) : (
                      bookedSlots.map((bookedSlot) => (
                        <button
                          key={bookedSlot}
                          type="button"
                          className="slot-chip"
                          title="Click to test this slot in the booking form"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDoctorId(doctor.getId());
                            setSlot(bookedSlot);
                          }}
                        >
                          <ClockIcon className="icon-sm" />
                          {bookedSlot}
                        </button>
                      ))
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title-group">
            <span className="card-icon">
              <CalendarIcon />
            </span>
            <h2>Book Appointment</h2>
          </div>
          <span className="actor-pill">Receptionist</span>
        </div>

        <form onSubmit={handleBookAppointment} className="form-stack">
          <label className="field">
            <span>Patient</span>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
            >
              {patients.map((patient) => (
                <option key={patient.getId()} value={patient.getId()}>
                  [{patient.getId()}] {patient.describe()} — Balance:{" "}
                  {patient.getUnpaidBalance().toLocaleString()} FCFA
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Doctor</span>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
            >
              {doctors.map((doctor) => (
                <option key={doctor.getId()} value={doctor.getId()}>
                  [{doctor.getId()}] {doctor.getName()} ({doctor.getSpecialty()})
                </option>
              ))}
            </select>
          </label>

          <div className="field">
            <span>Appointment Type</span>
            <div className="type-grid" role="radiogroup" aria-label="Appointment Type">
              <button
                type="button"
                role="radio"
                aria-checked={appointmentKind === "general"}
                className={
                  appointmentKind === "general"
                    ? "type-tile selected"
                    : "type-tile"
                }
                onClick={() => setAppointmentKind("general")}
              >
                <span className="type-tile-head">
                  <StethoscopeIcon className="icon-sm" />
                  General
                </span>
                <span className="type-tile-meta">30 min · 10,000 FCFA</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={appointmentKind === "specialist"}
                className={
                  appointmentKind === "specialist"
                    ? "type-tile selected"
                    : "type-tile"
                }
                onClick={() => setAppointmentKind("specialist")}
              >
                <span className="type-tile-head">
                  <HeartPulseIcon className="icon-sm" />
                  Specialist
                </span>
                <span className="type-tile-meta">45 min · 25,000 FCFA</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={appointmentKind === "emergency"}
                className={
                  appointmentKind === "emergency"
                    ? "type-tile selected"
                    : "type-tile"
                }
                onClick={() => setAppointmentKind("emergency")}
              >
                <span className="type-tile-head">
                  <AlertTriangleIcon className="icon-sm" />
                  Emergency
                </span>
                <span className="type-tile-meta">15 min · 20,000 FCFA</span>
              </button>
            </div>
          </div>

          {appointmentKind === "specialist" && (
            <label className="field">
              <span>Referral Reason</span>
              <input
                type="text"
                value={referralReason}
                onChange={(e) => setReferralReason(e.target.value)}
                placeholder="e.g. Cardiac screening"
              />
            </label>
          )}

          {appointmentKind === "emergency" && (
            <label className="field">
              <span>Triage Level</span>
              <select
                value={triageLevel}
                onChange={(e) => setTriageLevel(e.target.value)}
              >
                <option value="Critical">Critical</option>
                <option value="Urgent">Urgent</option>
                <option value="Standard">Standard</option>
              </select>
            </label>
          )}

          <label className="field">
            <span>Time Slot</span>
            <input
              type="text"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              placeholder="YYYY-MM-DD HH:MM"
            />
            <div className="chip-row">
              {SUGGESTED_SLOTS.map((suggested) => (
                <button
                  key={suggested}
                  type="button"
                  className={
                    slot === suggested ? "quick-chip active" : "quick-chip"
                  }
                  onClick={() => setSlot(suggested)}
                >
                  {suggested}
                </button>
              ))}
            </div>
          </label>

          <button type="submit" className="btn-primary">
            <CalendarIcon className="icon-sm" />
            Book Appointment
          </button>
        </form>

        {bookingFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={
              bookingFeedback.ok
                ? "banner banner-success"
                : "banner banner-error"
            }
          >
            {bookingFeedback.ok ? <CheckCircleIcon /> : <XCircleIcon />}
            <span>{bookingFeedback.message}</span>
          </div>
        )}
      </section>
    </div>
  );
}
