import { Appointment } from "./Appointment";
import type { Doctor } from "./Doctor";
import type { Patient } from "./Patient";

export class GeneralConsultation extends Appointment {
  constructor(id: string, patient: Patient, doctor: Doctor, slot: string) {
    super(id, patient, doctor, slot);
  }

  getDurationMinutes(): number {
    return 30;
  }

  getBaseFee(): number {
    return 10000;
  }

  describe(): string {
    return `General Consultation [${this.getId()}] — ${this.getPatient().getName()} with ${this.getDoctor().getName()} (${this.getDoctor().getSpecialty()}) (${this.getSlot()}) [${this.getStatus()}]`;
  }
}
