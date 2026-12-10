import { Patient } from "./Patient";

export class StandardPatient extends Patient {
  constructor(id: string, name: string) {
    super(id, name);
  }

  getMaxActiveAppointments(): number {
    return 2;
  }

  getCoverageRate(): number {
    return 0;
  }

  describe(): string {
    return `${this.getName()} (Standard, max 2 active)`;
  }
}
