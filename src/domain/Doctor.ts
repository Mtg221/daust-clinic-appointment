export class Doctor {
  private id: string;
  private name: string;
  private specialty: string;
  private bookedSlots: Set<string>;

  constructor(id: string, name: string, specialty: string) {
    this.id = id;
    this.name = name;
    this.specialty = specialty;
    this.bookedSlots = new Set<string>();
  }

  getId(): string {
    return this.id;
  }

  getName(): string {
    return this.name;
  }

  getSpecialty(): string {
    return this.specialty;
  }

  isSlotBooked(slot: string): boolean {
    return this.bookedSlots.has(slot.trim());
  }

  reserveSlot(slot: string): boolean {
    const trimmed = slot.trim();
    if (trimmed === "" || this.bookedSlots.has(trimmed)) {
      return false;
    }
    this.bookedSlots.add(trimmed);
    return true;
  }

  releaseSlot(slot: string): void {
    this.bookedSlots.delete(slot.trim());
  }

  getBookedSlots(): string[] {
    return [...this.bookedSlots];
  }
}
