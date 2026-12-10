import type { Payment } from "./Payment";

export class CashPayment implements Payment {
  private amountGiven: number;

  constructor(amountGiven: number) {
    this.amountGiven = amountGiven;
  }

  pay(amount: number): string | undefined {
    if (!Number.isFinite(amount) || !Number.isFinite(this.amountGiven) || amount <= 0 || this.amountGiven < amount) {
      return undefined;
    }
    return `Cash: ${amount} FCFA, change ${this.amountGiven - amount} FCFA`;
  }
}
