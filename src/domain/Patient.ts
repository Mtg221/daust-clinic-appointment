import type { Appointment } from "./Appointment";
import type { Payment } from "./Payment";

export abstract class Patient {
  private id: string;
  private name: string;
  private appointments: Appointment[];
  private unpaidBalance: number;

  constructor(id: string, name: string) {
    this.id = id;
    this.name = name;
    this.appointments = [];
    this.unpaidBalance = 0;
  }

  getId(): string {
    return this.id;
  }

  getName(): string {
    return this.name;
  }

  getUnpaidBalance(): number {
    return this.unpaidBalance;
  }

  getAppointments(): Appointment[] {
    return [...this.appointments];
  }

  getActiveAppointments(): Appointment[] {
    return this.appointments.filter((appointment) => appointment.isScheduled());
  }

  canBook(): boolean {
    return (
      this.getActiveAppointments().length < this.getMaxActiveAppointments() &&
      this.unpaidBalance === 0
    );
  }

  addAppointment(appointment: Appointment): void {
    this.appointments.push(appointment);
  }

  calculatePatientCost(baseFee: number): number {
    return Math.round(baseFee * (1 - this.getCoverageRate()));
  }

  chargeBalance(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) {
      return;
    }
    this.unpaidBalance += amount;
  }

  payBalance(amount: number, payment: Payment): string | undefined {
    if (!Number.isFinite(amount) || amount <= 0 || amount > this.unpaidBalance) {
      return undefined;
    }
    const receipt = payment.pay(amount);
    if (receipt === undefined) {
      return undefined;
    }
    this.unpaidBalance -= amount;
    return receipt;
  }

  abstract getMaxActiveAppointments(): number;
  abstract getCoverageRate(): number;
  abstract describe(): string;
}
