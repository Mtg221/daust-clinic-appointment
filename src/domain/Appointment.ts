import type { Doctor } from "./Doctor";
import type { Patient } from "./Patient";

export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export abstract class Appointment {
  private id: string;
  private patient: Patient;
  private doctor: Doctor;
  private slot: string;
  private status: AppointmentStatus;
  private notes: string;

  constructor(id: string, patient: Patient, doctor: Doctor, slot: string) {
    this.id = id;
    this.patient = patient;
    this.doctor = doctor;
    this.slot = slot;
    this.status = "SCHEDULED";
    this.notes = "";
  }

  getId(): string {
    return this.id;
  }

  getPatient(): Patient {
    return this.patient;
  }

  getDoctor(): Doctor {
    return this.doctor;
  }

  getSlot(): string {
    return this.slot;
  }

  getStatus(): AppointmentStatus {
    return this.status;
  }

  getNotes(): string {
    return this.notes;
  }

  isScheduled(): boolean {
    return this.status === "SCHEDULED";
  }

  complete(notes: string): number | undefined {
    const trimmedNotes = notes.trim();
    if (!this.isScheduled() || trimmedNotes === "") {
      return undefined;
    }
    this.status = "COMPLETED";
    this.notes = trimmedNotes;
    const cost = this.patient.calculatePatientCost(this.getBaseFee());
    if (cost > 0) {
      this.patient.chargeBalance(cost);
    }
    return cost;
  }

  cancel(): boolean {
    if (!this.isScheduled()) {
      return false;
    }
    this.status = "CANCELLED";
    this.doctor.releaseSlot(this.slot);
    return true;
  }

  restorePersistedState(status: AppointmentStatus, notes: string): void {
    this.status = status;
    this.notes = notes;
  }

  abstract getDurationMinutes(): number;
  abstract getBaseFee(): number;
  abstract describe(): string;
}
