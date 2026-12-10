import type { Payment } from "./Payment";

export class MobileMoneyPayment implements Payment {
  private provider: string;
  private reference: string;

  constructor(provider: string, reference: string) {
    this.provider = provider;
    this.reference = reference;
  }

  pay(amount: number): string | undefined {
    if (!Number.isFinite(amount) || amount <= 0 || this.provider.trim() === "" || this.reference.trim() === "") {
      return undefined;
    }
    return `${this.provider}: ${amount} FCFA, ref ${this.reference.trim()}`;
  }
}
