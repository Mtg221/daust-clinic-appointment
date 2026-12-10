import { Patient } from "./Patient";

export class InsuredPatient extends Patient {
  private insuranceCode: string;

  constructor(id: string, name: string, insuranceCode: string) {
    super(id, name);
    this.insuranceCode = insuranceCode;
  }

  getInsuranceCode(): string {
    return this.insuranceCode;
  }

  getMaxActiveAppointments(): number {
    return 5;
  }

  getCoverageRate(): number {
    return 0.5;
  }

  describe(): string {
    return `${this.getName()} (Insured ${this.insuranceCode}, 50% coverage)`;
  }
}
