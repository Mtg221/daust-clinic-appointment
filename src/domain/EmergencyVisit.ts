import { Appointment } from "./Appointment";
import type { Doctor } from "./Doctor";
import type { Patient } from "./Patient";

export class EmergencyVisit extends Appointment {
  private triageLevel: string;

  constructor(
    id: string,
    patient: Patient,
    doctor: Doctor,
    slot: string,
    triageLevel: string,
  ) {
    super(id, patient, doctor, slot);
    this.triageLevel = triageLevel;
  }

  getTriageLevel(): string {
    return this.triageLevel;
  }

  getDurationMinutes(): number {
    return 15;
  }

  getBaseFee(): number {
    return 20000;
  }

  describe(): string {
    return `Emergency Visit [${this.getId()}] (Triage: ${this.triageLevel}) — ${this.getPatient().getName()} with ${this.getDoctor().getName()} (${this.getDoctor().getSpecialty()}) (${this.getSlot()}) [${this.getStatus()}]`;
  }
}
