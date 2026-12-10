export interface Payment {
  pay(amount: number): string | undefined;
}
