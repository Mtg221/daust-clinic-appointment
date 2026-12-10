import { describe, expect, it } from "vitest";
import { createPersistentClinic } from "../src/app";
import { CashPayment } from "../src/domain/CashPayment";
import { EmergencyVisit } from "../src/domain/EmergencyVisit";
import { GeneralConsultation } from "../src/domain/GeneralConsultation";
import { InsuredPatient } from "../src/domain/InsuredPatient";
import { SpecialistConsultation } from "../src/domain/SpecialistConsultation";
import { StandardPatient } from "../src/domain/StandardPatient";

class MockStorage implements Storage {
  private store: Map<string, string>;

  constructor() {
    this.store = new Map<string, string>();
  }

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    const keys = [...this.store.keys()];
    return keys[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe("createPersistentClinic persistence & rehydration", () => {
  it("seeds sample doctors, patients, and appointments on empty Storage", () => {
    const storage = new MockStorage();
    const clinic = createPersistentClinic(storage);

    const doctors = clinic.getDoctors();
    expect(doctors).toHaveLength(3);
    expect(doctors.map((d) => `${d.getId()}:${d.getName()}:${d.getSpecialty()}`)).toEqual([
      "D1:Dr. Aminata Diallo:General Medicine",
      "D2:Dr. Cheikh Ndiaye:Cardiology",
      "D3:Dr. Fatou Sall:Emergency Medicine",
    ]);

    const patients = clinic.getPatients();
    expect(patients).toHaveLength(3);
    expect(patients[0]).toBeInstanceOf(StandardPatient);
    expect(patients[0]?.getId()).toBe("P1");
    expect(patients[0]?.getName()).toBe("Mamadou Ba");

    expect(patients[1]).toBeInstanceOf(InsuredPatient);
    expect(patients[1]?.getId()).toBe("P2");
    expect(patients[1]?.getName()).toBe("Awa Seck");
    expect((patients[1] as InsuredPatient).getInsuranceCode()).toBe("INS-DAUST-2026");

    expect(patients[2]).toBeInstanceOf(StandardPatient);
    expect(patients[2]?.getId()).toBe("P3");
    expect(patients[2]?.getName()).toBe("Ibrahima Fall");

    const appointments = clinic.getAllAppointments();
    expect(appointments).toHaveLength(3);
    expect(appointments[0]).toBeInstanceOf(GeneralConsultation);
    expect(appointments[0]?.getSlot()).toBe("2026-12-15 09:00");
    expect(appointments[1]).toBeInstanceOf(SpecialistConsultation);
    expect(appointments[1]?.getSlot()).toBe("2026-12-15 10:30");
    expect((appointments[1] as SpecialistConsultation).getReferralReason()).toBe(
      "Routine ECG check",
    );
    expect(appointments[2]).toBeInstanceOf(EmergencyVisit);
    expect(appointments[2]?.getSlot()).toBe("2026-12-15 14:00");
    expect((appointments[2] as EmergencyVisit).getTriageLevel()).toBe("Urgent");

    // Verify exact storage keys are populated
    expect(storage.getItem("daust_clinic_doctors")).not.toBeNull();
    expect(storage.getItem("daust_clinic_patients")).not.toBeNull();
    expect(storage.getItem("daust_clinic_appointments")).not.toBeNull();

    // Verify doctor slots and patient links were persisted
    expect(doctors[0]?.isSlotBooked("2026-12-15 09:00")).toBe(true);
    expect(doctors[1]?.isSlotBooked("2026-12-15 10:30")).toBe(true);
    expect(doctors[2]?.isSlotBooked("2026-12-15 14:00")).toBe(true);
    expect(clinic.getAppointmentsOf("P1")).toHaveLength(1);
    expect(clinic.getAppointmentsOf("P2")).toHaveLength(1);
    expect(clinic.getAppointmentsOf("P3")).toHaveLength(1);
  });

  it("preserves doctor bookedSlots, patient subclass/balance/appointments, and appointment subclass/status/notes across reload", () => {
    const storage = new MockStorage();
    const instance1 = createPersistentClinic(storage);

    // Book a SpecialistConsultation for InsuredPatient P2 with Cardiology doctor D2
    const booking = instance1.bookAppointment(
      "P2",
      "D2",
      "2026-12-16 11:00",
      (id, patient, doctor, slot) =>
        new SpecialistConsultation(id, patient, doctor, slot, "Follow-up echocardiogram"),
    );
    expect(booking.ok).toBe(true);
    if (!booking.ok) {
      throw new Error("Expected booking to succeed");
    }
    const appointmentId = booking.appointment.getId();

    // Complete it (base fee 25000, P2 has 50% coverage -> 12500 FCFA)
    const completion = instance1.completeConsultation(
      appointmentId,
      "Normal sinus rhythm, follow up in 6 months",
    );
    expect(completion).toEqual({ ok: true, patientCost: 12500 });

    // Pay partial balance (5000 out of 12500 -> remaining 7500 FCFA)
    const payment = instance1.payInvoice("P2", 5000, new CashPayment(5000));
    expect(payment.ok).toBe(true);

    // Reload from the same Storage into a brand new ClinicService instance
    const instance2 = createPersistentClinic(storage);

    // No duplicate seeding
    expect(instance2.getDoctors()).toHaveLength(3);
    expect(instance2.getPatients()).toHaveLength(3);
    expect(instance2.getAllAppointments()).toHaveLength(4);

    // Doctor bookedSlots preserved
    const reloadedD2 = instance2.getDoctors().find((d) => d.getId() === "D2");
    expect(reloadedD2).toBeDefined();
    expect(reloadedD2?.getBookedSlots()).toContain("2026-12-15 10:30");
    expect(reloadedD2?.getBookedSlots()).toContain("2026-12-16 11:00");

    // Patient subclass, unpaidBalance, and re-linked appointments preserved
    const reloadedP2 = instance2.getPatients().find((p) => p.getId() === "P2");
    expect(reloadedP2).toBeInstanceOf(InsuredPatient);
    expect((reloadedP2 as InsuredPatient).getInsuranceCode()).toBe("INS-DAUST-2026");
    expect(reloadedP2?.getUnpaidBalance()).toBe(7500);
    expect(reloadedP2?.canBook()).toBe(false); // unpaid balance > 0

    const p2Appointments = instance2.getAppointmentsOf("P2");
    expect(p2Appointments).toHaveLength(2);

    // Appointment subclass, referralReason, status, and notes preserved
    const reloadedAppt = p2Appointments.find((a) => a.getId() === appointmentId);
    expect(reloadedAppt).toBeInstanceOf(SpecialistConsultation);
    expect((reloadedAppt as SpecialistConsultation).getReferralReason()).toBe(
      "Follow-up echocardiogram",
    );
    expect(reloadedAppt?.getStatus()).toBe("COMPLETED");
    expect(reloadedAppt?.getNotes()).toBe("Normal sinus rhythm, follow up in 6 months");

    // Also verify seeded EmergencyVisit and GeneralConsultation rehydrated with proper subclasses
    const allAppts = instance2.getAllAppointments();
    expect(allAppts.find((a) => a.getId() === "A1")).toBeInstanceOf(GeneralConsultation);
    const reloadedA3 = allAppts.find((a) => a.getId() === "A3");
    expect(reloadedA3).toBeInstanceOf(EmergencyVisit);
    expect((reloadedA3 as EmergencyVisit).getTriageLevel()).toBe("Urgent");
  });
});
