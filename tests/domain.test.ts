import { describe, expect, it } from "vitest";
import { Doctor } from "../src/domain/Doctor";
import { CashPayment } from "../src/domain/CashPayment";
import { MobileMoneyPayment } from "../src/domain/MobileMoneyPayment";
import type { Payment } from "../src/domain/Payment";
import { Patient } from "../src/domain/Patient";
import { StandardPatient } from "../src/domain/StandardPatient";
import { InsuredPatient } from "../src/domain/InsuredPatient";
import { Appointment } from "../src/domain/Appointment";
import { GeneralConsultation } from "../src/domain/GeneralConsultation";
import { SpecialistConsultation } from "../src/domain/SpecialistConsultation";
import { EmergencyVisit } from "../src/domain/EmergencyVisit";

describe("Doctor (R1: slot reservation and release)", () => {
  it("stores basic metadata and reserves trimmed slots uniquely", () => {
    const doctor = new Doctor("D1", "Dr. Amina Diallo", "General Medicine");
    expect(doctor.getId()).toBe("D1");
    expect(doctor.getName()).toBe("Dr. Amina Diallo");
    expect(doctor.getSpecialty()).toBe("General Medicine");

    expect(doctor.reserveSlot("  2026-06-15 09:00  ")).toBe(true);
    expect(doctor.isSlotBooked("2026-06-15 09:00")).toBe(true);
    expect(doctor.isSlotBooked(" 2026-06-15 09:00 ")).toBe(true);
    expect(doctor.reserveSlot("2026-06-15 09:00")).toBe(false);
    expect(doctor.getBookedSlots()).toEqual(["2026-06-15 09:00"]);
  });

  it("refuses empty or whitespace-only slots", () => {
    const doctor = new Doctor("D2", "Dr. Jean Kouassi", "Cardiology");
    expect(doctor.reserveSlot("")).toBe(false);
    expect(doctor.reserveSlot("   ")).toBe(false);
    expect(doctor.getBookedSlots()).toEqual([]);
  });

  it("releases a slot so it can be booked again and returns a defensive copy", () => {
    const doctor = new Doctor("D3", "Dr. Fatou Sow", "Emergency");
    doctor.reserveSlot("2026-06-15 10:00");

    const copy = doctor.getBookedSlots();
    copy.push("2026-06-15 11:00");
    expect(doctor.getBookedSlots()).toEqual(["2026-06-15 10:00"]);

    doctor.releaseSlot(" 2026-06-15 10:00 ");
    expect(doctor.isSlotBooked("2026-06-15 10:00")).toBe(false);
    expect(doctor.reserveSlot("2026-06-15 10:00")).toBe(true);
  });
});

describe("Payments (R6: CashPayment and MobileMoneyPayment)", () => {
  it("CashPayment validates positive amount and sufficient cash given", () => {
    const cash = new CashPayment(15000);
    expect(cash.pay(0)).toBeUndefined();
    expect(cash.pay(-500)).toBeUndefined();
    expect(cash.pay(20000)).toBeUndefined();
    expect(cash.pay(10000)).toBe("Cash: 10000 FCFA, change 5000 FCFA");
    expect(cash.pay(15000)).toBe("Cash: 15000 FCFA, change 0 FCFA");
  });

  it("MobileMoneyPayment validates positive amount, non-blank provider and reference", () => {
    const valid = new MobileMoneyPayment("MTN MoMo", "  TXN-9981  ");
    expect(valid.pay(0)).toBeUndefined();
    expect(valid.pay(-100)).toBeUndefined();
    expect(valid.pay(12500)).toBe("MTN MoMo: 12500 FCFA, ref TXN-9981");

    expect(new MobileMoneyPayment("   ", "TXN-1").pay(5000)).toBeUndefined();
    expect(new MobileMoneyPayment("Orange Money", "   ").pay(5000)).toBeUndefined();
  });

  it("refuses NaN and Infinity in CashPayment and MobileMoneyPayment", () => {
    const cash = new CashPayment(15000);
    expect(cash.pay(Number.NaN)).toBeUndefined();
    expect(cash.pay(Number.POSITIVE_INFINITY)).toBeUndefined();
    expect(new CashPayment(Number.NaN).pay(5000)).toBeUndefined();
    expect(new CashPayment(Number.POSITIVE_INFINITY).pay(5000)).toBeUndefined();

    const mobile = new MobileMoneyPayment("Wave", "WV-99");
    expect(mobile.pay(Number.NaN)).toBeUndefined();
    expect(mobile.pay(Number.POSITIVE_INFINITY)).toBeUndefined();
  });

  it("dispatches polymorphically through the Payment interface", () => {
    const payments: Payment[] = [
      new CashPayment(10000),
      new MobileMoneyPayment("Wave", "WV-42"),
    ];
    const receipts = payments.map((p) => p.pay(10000));
    expect(receipts).toEqual([
      "Cash: 10000 FCFA, change 0 FCFA",
      "Wave: 10000 FCFA, ref WV-42",
    ]);
  });
});

describe("Patient hierarchy (R2, R3, R6, polymorphic coverage)", () => {
  it("enforces max 2 active appointments for StandardPatient (R2)", () => {
    const patient = new StandardPatient("P1", "Kofi Mensah");
    const doctor = new Doctor("D1", "Dr. Amina", "General");

    expect(patient.getMaxActiveAppointments()).toBe(2);
    expect(patient.getCoverageRate()).toBe(0);
    expect(patient.describe()).toBe("Kofi Mensah (Standard, max 2 active)");
    expect(patient.canBook()).toBe(true);

    const a1 = new GeneralConsultation("A1", patient, doctor, "2026-06-15 09:00");
    const a2 = new GeneralConsultation("A2", patient, doctor, "2026-06-15 10:00");
    patient.addAppointment(a1);
    expect(patient.canBook()).toBe(true);
    patient.addAppointment(a2);
    expect(patient.getActiveAppointments()).toHaveLength(2);
    expect(patient.canBook()).toBe(false);

    // Cancelling one frees a slot for booking
    expect(a1.cancel()).toBe(true);
    expect(patient.getActiveAppointments()).toHaveLength(1);
    expect(patient.canBook()).toBe(true);

    // Defensive copy on getAppointments
    const appts = patient.getAppointments();
    appts.pop();
    expect(patient.getAppointments()).toHaveLength(2);
  });

  it("enforces max 5 active appointments and 50% coverage for InsuredPatient (R2)", () => {
    const patient = new InsuredPatient("P2", "Awa Ndiaye", "INS-2026");
    const doctor = new Doctor("D1", "Dr. Amina", "General");

    expect(patient.getInsuranceCode()).toBe("INS-2026");
    expect(patient.getMaxActiveAppointments()).toBe(5);
    expect(patient.getCoverageRate()).toBe(0.5);
    expect(patient.describe()).toBe("Awa Ndiaye (Insured INS-2026, 50% coverage)");
    expect(patient.calculatePatientCost(25000)).toBe(12500);
    expect(patient.calculatePatientCost(10001)).toBe(5001);

    for (let i = 1; i <= 5; i++) {
      expect(patient.canBook()).toBe(true);
      patient.addAppointment(
        new GeneralConsultation(`A${i}`, patient, doctor, `2026-06-15 0${i}:00`),
      );
    }
    expect(patient.canBook()).toBe(false);
  });

  it("blocks booking when unpaidBalance > 0 (R3) and settles balance via payBalance (R6)", () => {
    const patient = new StandardPatient("P3", "Moussa Traore");
    patient.chargeBalance(0);
    patient.chargeBalance(-1000);
    patient.chargeBalance(Number.NaN);
    patient.chargeBalance(Number.POSITIVE_INFINITY);
    expect(patient.getUnpaidBalance()).toBe(0);
    expect(patient.canBook()).toBe(true);

    patient.chargeBalance(10000);
    expect(patient.getUnpaidBalance()).toBe(10000);
    expect(patient.canBook()).toBe(false);

    // Refuses invalid amounts or insufficient payment without mutating balance
    expect(patient.payBalance(0, new CashPayment(10000))).toBeUndefined();
    expect(patient.payBalance(-500, new CashPayment(10000))).toBeUndefined();
    expect(patient.payBalance(Number.NaN, new CashPayment(10000))).toBeUndefined();
    expect(patient.payBalance(Number.POSITIVE_INFINITY, new CashPayment(10000))).toBeUndefined();
    expect(patient.payBalance(12000, new CashPayment(15000))).toBeUndefined();
    expect(patient.payBalance(10000, new CashPayment(5000))).toBeUndefined();
    expect(patient.getUnpaidBalance()).toBe(10000);

    // Partial payment succeeds, still blocked until balance reaches 0
    const partial = patient.payBalance(4000, new CashPayment(5000));
    expect(partial).toBe("Cash: 4000 FCFA, change 1000 FCFA");
    expect(patient.getUnpaidBalance()).toBe(6000);
    expect(patient.canBook()).toBe(false);

    // Remaining payment clears balance and restores booking eligibility
    const finalReceipt = patient.payBalance(
      6000,
      new MobileMoneyPayment("Orange Money", "OM-77"),
    );
    expect(finalReceipt).toBe("Orange Money: 6000 FCFA, ref OM-77");
    expect(patient.getUnpaidBalance()).toBe(0);
    expect(patient.canBook()).toBe(true);
  });

  it("dispatches Patient methods polymorphically", () => {
    const patients: Patient[] = [
      new StandardPatient("P1", "Kofi"),
      new InsuredPatient("P2", "Awa", "AXA-9"),
    ];
    expect(patients.map((p) => p.calculatePatientCost(20000))).toEqual([20000, 10000]);
    expect(patients.map((p) => p.getMaxActiveAppointments())).toEqual([2, 5]);
  });
});

describe("Appointment hierarchy (R5 lifecycle, slot release, polymorphic dispatch)", () => {
  it("completes a scheduled appointment, trims notes, charges patient, and rejects invalid transitions", () => {
    const doctor = new Doctor("D1", "Dr. Amina", "Cardiology");
    const insured = new InsuredPatient("P2", "Awa Ndiaye", "CNAM-1");
    doctor.reserveSlot("2026-06-15 14:00");

    const appt = new SpecialistConsultation(
      "A10",
      insured,
      doctor,
      "2026-06-15 14:00",
      "Chest pain follow-up",
    );
    expect(appt.getReferralReason()).toBe("Chest pain follow-up");
    expect(appt.getDurationMinutes()).toBe(45);
    expect(appt.getBaseFee()).toBe(25000);
    expect(appt.getStatus()).toBe("SCHEDULED");
    expect(appt.isScheduled()).toBe(true);
    expect(appt.describe()).toBe(
      "Specialist Consultation [A10] (Chest pain follow-up) — Awa Ndiaye with Dr. Amina (Cardiology) (2026-06-15 14:00) [SCHEDULED]",
    );

    // Blank notes refused
    expect(appt.complete("")).toBeUndefined();
    expect(appt.complete("   ")).toBeUndefined();
    expect(appt.getStatus()).toBe("SCHEDULED");
    expect(insured.getUnpaidBalance()).toBe(0);

    // Valid completion charges 50% of 25000 = 12500
    const cost = appt.complete("  ECG normal, follow up in 3 months  ");
    expect(cost).toBe(12500);
    expect(appt.getStatus()).toBe("COMPLETED");
    expect(appt.isScheduled()).toBe(false);
    expect(appt.getNotes()).toBe("ECG normal, follow up in 3 months");
    expect(insured.getUnpaidBalance()).toBe(12500);

    // Cannot complete or cancel again (R5)
    expect(appt.complete("Second note")).toBeUndefined();
    expect(appt.cancel()).toBe(false);
    expect(insured.getUnpaidBalance()).toBe(12500);
  });

  it("cancels a scheduled appointment, releases doctor slot, and blocks subsequent transitions", () => {
    const doctor = new Doctor("D2", "Dr. Fatou", "Emergency");
    const standard = new StandardPatient("P1", "Kofi Mensah");
    doctor.reserveSlot("2026-06-15 16:00");

    const appt = new EmergencyVisit("A11", standard, doctor, "2026-06-15 16:00", "HIGH");
    expect(appt.getTriageLevel()).toBe("HIGH");
    expect(appt.getDurationMinutes()).toBe(15);
    expect(appt.getBaseFee()).toBe(20000);
    expect(appt.describe()).toBe(
      "Emergency Visit [A11] (Triage: HIGH) — Kofi Mensah with Dr. Fatou (Emergency) (2026-06-15 16:00) [SCHEDULED]",
    );

    expect(appt.cancel()).toBe(true);
    expect(appt.getStatus()).toBe("CANCELLED");
    expect(appt.isScheduled()).toBe(false);
    expect(doctor.isSlotBooked("2026-06-15 16:00")).toBe(false);

    // Cannot cancel or complete a cancelled appointment
    expect(appt.cancel()).toBe(false);
    expect(appt.complete("Late notes")).toBeUndefined();
    expect(standard.getUnpaidBalance()).toBe(0);
  });

  it("restorePersistedState restores status and notes without charging the patient", () => {
    const doctor = new Doctor("D1", "Dr. Amina", "General");
    const patient = new StandardPatient("P1", "Kofi");
    const appt = new GeneralConsultation("A12", patient, doctor, "2026-06-15 08:00");

    appt.restorePersistedState("COMPLETED", "Restored from storage");
    expect(appt.getStatus()).toBe("COMPLETED");
    expect(appt.getNotes()).toBe("Restored from storage");
    expect(patient.getUnpaidBalance()).toBe(0);
  });

  it("dispatches Appointment methods polymorphically across all three subclasses", () => {
    const doctor = new Doctor("D1", "Dr. Amina", "Multi");
    const patient = new StandardPatient("P1", "Kofi");

    const appointments: Appointment[] = [
      new GeneralConsultation("A1", patient, doctor, "2026-06-15 09:00"),
      new SpecialistConsultation("A2", patient, doctor, "2026-06-15 10:00", "Dermatology"),
      new EmergencyVisit("A3", patient, doctor, "2026-06-15 11:00", "CRITICAL"),
    ];

    expect(appointments.map((a) => a.getDurationMinutes())).toEqual([30, 45, 15]);
    expect(appointments.map((a) => a.getBaseFee())).toEqual([10000, 25000, 20000]);
    expect(appointments.map((a) => a.describe())).toEqual([
      "General Consultation [A1] — Kofi with Dr. Amina (Multi) (2026-06-15 09:00) [SCHEDULED]",
      "Specialist Consultation [A2] (Dermatology) — Kofi with Dr. Amina (Multi) (2026-06-15 10:00) [SCHEDULED]",
      "Emergency Visit [A3] (Triage: CRITICAL) — Kofi with Dr. Amina (Multi) (2026-06-15 11:00) [SCHEDULED]",
    ]);
  });
});
