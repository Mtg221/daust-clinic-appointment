import type { Payment } from "./Payment";

export class MobileMoneyPayment implements Payment {
  private provider: string;
  private reference: string;

  constructor(provider: string, reference: string) {
    this.provider = provider;
    this.reference = reference;
  }

  pay(amount: number): string | undefined {
    if (amount <= 0 || this.reference.trim() === "" || this.provider.trim() === "") {
      return undefined;
    }
    return `${this.provider}: ${amount} FCFA, ref ${this.reference.trim()}`;
  }
}
