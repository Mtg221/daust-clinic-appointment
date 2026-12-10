import { useState } from "react";
import type { FormEvent } from "react";
import { clinic } from "../app";
import { Doctor } from "../domain/Doctor";
import { EmergencyVisit } from "../domain/EmergencyVisit";
import { GeneralConsultation } from "../domain/GeneralConsultation";
import { SpecialistConsultation } from "../domain/SpecialistConsultation";
import type { AppointmentFactory } from "../services/ClinicService";

interface BookingScreenProps {
  onChange: () => void;
}

type AppointmentKind = "general" | "specialist" | "emergency";

interface Feedback {
  ok: boolean;
  message: string;
}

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
        message: "Doctor ID, name, and specialty are required, and ID must be unique",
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
          <h2>Register Doctor</h2>
          <span className="pill">Receptionist</span>
        </div>
        <form onSubmit={handleRegisterDoctor} className="form-stack">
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
            <span>Full Name</span>
            <input
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="e.g. Dr. Ousmane Diop"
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
          <button type="submit" className="btn-primary">
            Register Doctor
          </button>
        </form>

        {registerFeedback && (
          <div
            className={
              registerFeedback.ok ? "banner banner-success" : "banner banner-error"
            }
          >
            {registerFeedback.message}
          </div>
        )}

        <div className="sublist">
          <h3>Registered Doctors ({doctors.length})</h3>
          <ul className="item-list">
            {doctors.map((doctor) => {
              const bookedSlots = doctor.getBookedSlots();
              return (
                <li key={doctor.getId()} className="list-item">
                  <div className="list-item-main">
                    <strong>
                      [{doctor.getId()}] {doctor.getName()}
                    </strong>
                    <span className="muted">{doctor.getSpecialty()}</span>
                  </div>
                  <div className="slots-row">
                    {bookedSlots.length === 0 ? (
                      <span className="muted">No booked slots</span>
                    ) : (
                      bookedSlots.map((bookedSlot) => (
                        <span key={bookedSlot} className="slot-chip">
                          {bookedSlot}
                        </span>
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
          <h2>Book Appointment</h2>
          <span className="pill">Receptionist</span>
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
                  {patient.getUnpaidBalance()} FCFA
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

          <label className="field">
            <span>Appointment Type</span>
            <select
              value={appointmentKind}
              onChange={(e) =>
                setAppointmentKind(e.target.value as AppointmentKind)
              }
            >
              <option value="general">
                General Consultation (30 min — 10,000 FCFA)
              </option>
              <option value="specialist">
                Specialist Consultation (45 min — 25,000 FCFA)
              </option>
              <option value="emergency">
                Emergency Visit (15 min — 20,000 FCFA)
              </option>
            </select>
          </label>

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
          </label>

          <button type="submit" className="btn-primary">
            Book Appointment
          </button>
        </form>

        {bookingFeedback && (
          <div
            className={
              bookingFeedback.ok ? "banner banner-success" : "banner banner-error"
            }
          >
            {bookingFeedback.message}
          </div>
        )}
      </section>
    </div>
  );
}
