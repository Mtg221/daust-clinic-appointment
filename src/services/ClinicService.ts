import type { Appointment } from "../domain/Appointment";
import type { Doctor } from "../domain/Doctor";
import type { Patient } from "../domain/Patient";
import type { Payment } from "../domain/Payment";
import type { Repository } from "../storage/Repository";

export type AppointmentFactory = (
  id: string,
  patient: Patient,
  doctor: Doctor,
  slot: string,
) => Appointment;

export type BookResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; reason: string };

export type CompleteResult =
  | { ok: true; patientCost: number }
  | { ok: false; reason: string };

export type PayResult =
  | { ok: true; receipt: string }
  | { ok: false; reason: string };

export type CancelResult = { ok: true } | { ok: false; reason: string };

export class ClinicService {
  private doctors: Repository<Doctor>;
  private patients: Repository<Patient>;
  private appointments: Repository<Appointment>;

  constructor(
    doctors: Repository<Doctor>,
    patients: Repository<Patient>,
    appointments: Repository<Appointment>,
  ) {
    this.doctors = doctors;
    this.patients = patients;
    this.appointments = appointments;
  }

  registerDoctor(doctor: Doctor): boolean {
    const id = doctor.getId().trim();
    if (
      id === "" ||
      doctor.getName().trim() === "" ||
      doctor.getSpecialty().trim() === "" ||
      this.doctors.findById(id) !== undefined
    ) {
      return false;
    }
    this.doctors.save(doctor);
    return true;
  }

  bookAppointment(
    patientId: string,
    doctorId: string,
    slot: string,
    createAppointment: AppointmentFactory,
  ): BookResult {
    const trimmedSlot = slot.trim();
    if (trimmedSlot === "") {
      return { ok: false, reason: "Time slot is required" };
    }

    const patient = this.patients.findById(patientId);
    if (patient === undefined) {
      return { ok: false, reason: "Unknown patient ID" };
    }

    const doctor = this.doctors.findById(doctorId);
    if (doctor === undefined) {
      return { ok: false, reason: "Unknown doctor ID" };
    }

    if (!patient.canBook()) {
      return {
        ok: false,
        reason: "Booking refused: active appointment limit reached or unpaid balance exists",
      };
    }

    if (!doctor.reserveSlot(trimmedSlot)) {
      return {
        ok: false,
        reason: "This doctor is already booked for that time slot",
      };
    }

    let nextNumber = this.appointments.findAll().length + 1;
    while (this.appointments.findById(`A${nextNumber}`) !== undefined) {
      nextNumber += 1;
    }
    const id = `A${nextNumber}`;

    const appointment = createAppointment(id, patient, doctor, trimmedSlot);
    patient.addAppointment(appointment);

    this.doctors.save(doctor);
    this.patients.save(patient);
    this.appointments.save(appointment);

    return { ok: true, appointment };
  }

  completeConsultation(appointmentId: string, notes: string): CompleteResult {
    const appointment = this.appointments.findById(appointmentId);
    if (appointment === undefined) {
      return { ok: false, reason: "Unknown appointment ID" };
    }

    if (notes.trim() === "") {
      return {
        ok: false,
        reason: "Clinical notes are required to complete a consultation",
      };
    }

    const patientCost = appointment.complete(notes);
    if (patientCost === undefined) {
      return {
        ok: false,
        reason: "Only scheduled appointments can be completed",
      };
    }

    this.appointments.save(appointment);
    this.patients.save(appointment.getPatient());

    return { ok: true, patientCost };
  }

  payInvoice(patientId: string, amount: number, payment: Payment): PayResult {
    const patient = this.patients.findById(patientId);
    if (patient === undefined) {
      return { ok: false, reason: "Unknown patient ID" };
    }

    const receipt = patient.payBalance(amount, payment);
    if (receipt === undefined) {
      return {
        ok: false,
        reason: "Payment refused: invalid amount, insufficient cash, or missing reference",
      };
    }

    this.patients.save(patient);
    return { ok: true, receipt };
  }

  searchAppointments(text: string): Appointment[] {
    const query = text.trim().toLowerCase();
    const results: Appointment[] = [];
    for (const appointment of this.appointments.findAll()) {
      if (appointment.describe().toLowerCase().includes(query)) {
        results.push(appointment);
      }
    }
    return results;
  }

  getAppointmentsOf(patientId: string): Appointment[] {
    const patient = this.patients.findById(patientId);
    return patient === undefined ? [] : patient.getAppointments();
  }

  cancelAppointment(appointmentId: string): CancelResult {
    const appointment = this.appointments.findById(appointmentId);
    if (appointment === undefined) {
      return { ok: false, reason: "Unknown appointment ID" };
    }

    if (!appointment.cancel()) {
      return {
        ok: false,
        reason: "Only scheduled appointments can be cancelled",
      };
    }

    this.doctors.save(appointment.getDoctor());
    this.patients.save(appointment.getPatient());
    this.appointments.save(appointment);

    return { ok: true };
  }

  getDoctors(): Doctor[] {
    return this.doctors.findAll();
  }

  getPatients(): Patient[] {
    return this.patients.findAll();
  }

  getAllAppointments(): Appointment[] {
    return this.appointments.findAll();
  }
}
