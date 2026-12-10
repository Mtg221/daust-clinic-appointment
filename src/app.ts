import type { Appointment, AppointmentStatus } from "./domain/Appointment";
import { Doctor } from "./domain/Doctor";
import { EmergencyVisit } from "./domain/EmergencyVisit";
import { GeneralConsultation } from "./domain/GeneralConsultation";
import { InsuredPatient } from "./domain/InsuredPatient";
import type { Patient } from "./domain/Patient";
import { SpecialistConsultation } from "./domain/SpecialistConsultation";
import { StandardPatient } from "./domain/StandardPatient";
import { ClinicService } from "./services/ClinicService";
import { LocalStorageRepository } from "./storage/LocalStorageRepository";

const DOCTORS_STORAGE_KEY = "daust_clinic_doctors";
const PATIENTS_STORAGE_KEY = "daust_clinic_patients";
const APPOINTMENTS_STORAGE_KEY = "daust_clinic_appointments";

function isInsuredPatient(patient: Patient): patient is InsuredPatient {
  return "getInsuranceCode" in patient;
}

function isSpecialistConsultation(
  appointment: Appointment,
): appointment is SpecialistConsultation {
  return "getReferralReason" in appointment;
}

function isEmergencyVisit(appointment: Appointment): appointment is EmergencyVisit {
  return "getTriageLevel" in appointment;
}

function parseAppointmentStatus(value: unknown): AppointmentStatus {
  if (value === "COMPLETED" || value === "CANCELLED") {
    return value;
  }
  return "SCHEDULED";
}

function serializeDoctor(doctor: Doctor): Record<string, unknown> {
  return {
    id: doctor.getId(),
    name: doctor.getName(),
    specialty: doctor.getSpecialty(),
    bookedSlots: doctor.getBookedSlots(),
  };
}

function deserializeDoctor(raw: Record<string, unknown>): Doctor {
  const doctor = new Doctor(String(raw.id), String(raw.name), String(raw.specialty));
  if (Array.isArray(raw.bookedSlots)) {
    for (const slot of raw.bookedSlots) {
      doctor.reserveSlot(String(slot));
    }
  }
  return doctor;
}

function serializePatient(patient: Patient): Record<string, unknown> {
  if (isInsuredPatient(patient)) {
    return {
      kind: "insured",
      id: patient.getId(),
      name: patient.getName(),
      unpaidBalance: patient.getUnpaidBalance(),
      insuranceCode: patient.getInsuranceCode(),
    };
  }
  return {
    kind: "standard",
    id: patient.getId(),
    name: patient.getName(),
    unpaidBalance: patient.getUnpaidBalance(),
  };
}

function deserializePatient(raw: Record<string, unknown>): Patient {
  const id = String(raw.id);
  const name = String(raw.name);
  const patient: Patient =
    raw.kind === "insured"
      ? new InsuredPatient(id, name, String(raw.insuranceCode ?? ""))
      : new StandardPatient(id, name);

  const unpaidBalance = Number(raw.unpaidBalance ?? 0);
  if (Number.isFinite(unpaidBalance) && unpaidBalance > 0) {
    patient.chargeBalance(unpaidBalance);
  }
  return patient;
}

function serializeAppointment(appointment: Appointment): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: appointment.getId(),
    patientId: appointment.getPatient().getId(),
    doctorId: appointment.getDoctor().getId(),
    slot: appointment.getSlot(),
    status: appointment.getStatus(),
    notes: appointment.getNotes(),
  };

  if (isSpecialistConsultation(appointment)) {
    return {
      ...base,
      kind: "specialist",
      referralReason: appointment.getReferralReason(),
    };
  }

  if (isEmergencyVisit(appointment)) {
    return {
      ...base,
      kind: "emergency",
      triageLevel: appointment.getTriageLevel(),
    };
  }

  return {
    ...base,
    kind: "general",
  };
}

export function createPersistentClinic(storage?: Storage): ClinicService {
  const doctors = new LocalStorageRepository<Doctor>(
    DOCTORS_STORAGE_KEY,
    serializeDoctor,
    deserializeDoctor,
    storage,
  );

  const patients = new LocalStorageRepository<Patient>(
    PATIENTS_STORAGE_KEY,
    serializePatient,
    deserializePatient,
    storage,
  );

  const appointments = new LocalStorageRepository<Appointment>(
    APPOINTMENTS_STORAGE_KEY,
    serializeAppointment,
    (raw: Record<string, unknown>): Appointment => {
      const patient = patients.findById(String(raw.patientId));
      const doctor = doctors.findById(String(raw.doctorId));
      if (patient === undefined || doctor === undefined) {
        throw new Error("Persisted appointment references missing patient or doctor");
      }

      const id = String(raw.id);
      const slot = String(raw.slot);
      let appointment: Appointment;

      if (raw.kind === "specialist") {
        appointment = new SpecialistConsultation(
          id,
          patient,
          doctor,
          slot,
          String(raw.referralReason ?? ""),
        );
      } else if (raw.kind === "emergency") {
        appointment = new EmergencyVisit(
          id,
          patient,
          doctor,
          slot,
          String(raw.triageLevel ?? ""),
        );
      } else {
        appointment = new GeneralConsultation(id, patient, doctor, slot);
      }

      appointment.restorePersistedState(
        parseAppointmentStatus(raw.status),
        String(raw.notes ?? ""),
      );
      patient.addAppointment(appointment);
      return appointment;
    },
    storage,
  );

  const service = new ClinicService(doctors, patients, appointments);

  if (doctors.findAll().length === 0 && patients.findAll().length === 0) {
    service.registerDoctor(new Doctor("D1", "Dr. Aminata Diallo", "General Medicine"));
    service.registerDoctor(new Doctor("D2", "Dr. Cheikh Ndiaye", "Cardiology"));
    service.registerDoctor(new Doctor("D3", "Dr. Fatou Sall", "Emergency Medicine"));

    patients.save(new StandardPatient("P1", "Mamadou Ba"));
    patients.save(new InsuredPatient("P2", "Awa Seck", "INS-DAUST-2026"));
    patients.save(new StandardPatient("P3", "Ibrahima Fall"));

    service.bookAppointment(
      "P1",
      "D1",
      "2026-12-15 09:00",
      (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
    );
    service.bookAppointment(
      "P2",
      "D2",
      "2026-12-15 10:30",
      (id, patient, doctor, slot) =>
        new SpecialistConsultation(id, patient, doctor, slot, "Routine ECG check"),
    );
    service.bookAppointment(
      "P3",
      "D3",
      "2026-12-15 14:00",
      (id, patient, doctor, slot) =>
        new EmergencyVisit(id, patient, doctor, slot, "Urgent"),
    );
  }

  return service;
}

export const clinic: ClinicService = createPersistentClinic();
