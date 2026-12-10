import { Appointment } from "./Appointment";
import type { Doctor } from "./Doctor";
import type { Patient } from "./Patient";

export class SpecialistConsultation extends Appointment {
  private referralReason: string;

  constructor(
    id: string,
    patient: Patient,
    doctor: Doctor,
    slot: string,
    referralReason: string,
  ) {
    super(id, patient, doctor, slot);
    this.referralReason = referralReason;
  }

  getReferralReason(): string {
    return this.referralReason;
  }

  getDurationMinutes(): number {
    return 45;
  }

  getBaseFee(): number {
    return 25000;
  }

  describe(): string {
    return `Specialist Consultation [${this.getId()}] (${this.referralReason}) — ${this.getPatient().getName()} with ${this.getDoctor().getName()} (${this.getDoctor().getSpecialty()}) (${this.getSlot()}) [${this.getStatus()}]`;
  }
}
