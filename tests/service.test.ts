import { describe, expect, it, vi } from "vitest";
import { CashPayment } from "../src/domain/CashPayment";
import { Doctor } from "../src/domain/Doctor";
import { EmergencyVisit } from "../src/domain/EmergencyVisit";
import { GeneralConsultation } from "../src/domain/GeneralConsultation";
import { InsuredPatient } from "../src/domain/InsuredPatient";
import { MobileMoneyPayment } from "../src/domain/MobileMoneyPayment";
import { SpecialistConsultation } from "../src/domain/SpecialistConsultation";
import { StandardPatient } from "../src/domain/StandardPatient";
import type { Appointment } from "../src/domain/Appointment";
import type { Patient } from "../src/domain/Patient";
import { ClinicService } from "../src/services/ClinicService";
import { InMemoryRepository } from "../src/storage/InMemoryRepository";

function createTestContext() {
  const doctors = new InMemoryRepository<Doctor>();
  const patients = new InMemoryRepository<Patient>();
  const appointments = new InMemoryRepository<Appointment>();
  const service = new ClinicService(doctors, patients, appointments);

  const drDiop = new Doctor("D1", "Dr. Diop", "General Medicine");
  const drNdiaye = new Doctor("D2", "Dr. Ndiaye", "Cardiology");
  service.registerDoctor(drDiop);
  service.registerDoctor(drNdiaye);

  const standardPatient = new StandardPatient("P1", "Awa Ba");
  const insuredPatient = new InsuredPatient("P2", "Moussa Fall", "IPM-2026-01");
  patients.save(standardPatient);
  patients.save(insuredPatient);

  return {
    doctors,
    patients,
    appointments,
    service,
    drDiop,
    drNdiaye,
    standardPatient,
    insuredPatient,
  };
}

describe("ClinicService", () => {
  describe("Use Case 1 — registerDoctor (Rule R7)", () => {
    it("registers a new doctor and persists it", () => {
      const doctors = new InMemoryRepository<Doctor>();
      const patients = new InMemoryRepository<Patient>();
      const appointments = new InMemoryRepository<Appointment>();
      const saveSpy = vi.spyOn(doctors, "save");
      const service = new ClinicService(doctors, patients, appointments);

      const doctor = new Doctor("D10", "Dr. Sow", "Pediatrics");
      expect(service.registerDoctor(doctor)).toBe(true);
      expect(saveSpy).toHaveBeenCalledWith(doctor);
      expect(service.getDoctors()).toEqual([doctor]);
    });

    it("refuses duplicate doctor IDs, untrimmed duplicate IDs, and blank ID/name/specialty", () => {
      const { service } = createTestContext();

      expect(service.registerDoctor(new Doctor("D1", "Dr. Clone", "Surgery"))).toBe(false);
      expect(service.registerDoctor(new Doctor(" D1 ", "Dr. Padded", "Surgery"))).toBe(false);
      expect(service.registerDoctor(new Doctor("", "Dr. Blank", "ENT"))).toBe(false);
      expect(service.registerDoctor(new Doctor("   ", "Dr. Spaces", "ENT"))).toBe(false);
      expect(service.registerDoctor(new Doctor("D9", "", "ENT"))).toBe(false);
      expect(service.registerDoctor(new Doctor("D9", "   ", "ENT"))).toBe(false);
      expect(service.registerDoctor(new Doctor("D9", "Dr. NoSpec", ""))).toBe(false);
      expect(service.registerDoctor(new Doctor("D9", "Dr. NoSpec", "   "))).toBe(false);
      expect(service.getDoctors()).toHaveLength(2);
    });
  });

  describe("Use Case 2 — bookAppointment (Rules R1, R2, R3)", () => {
    it("books polymorphic appointments, trims slots, generates sequential IDs, and saves all 3 repos", () => {
      const { service, doctors, patients, appointments } = createTestContext();
      const saveDoctor = vi.spyOn(doctors, "save");
      const savePatient = vi.spyOn(patients, "save");
      const saveAppointment = vi.spyOn(appointments, "save");

      const r1 = service.bookAppointment(
        "P1",
        "D1",
        "  2026-12-11 09:00  ",
        (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
      );
      expect(r1.ok).toBe(true);
      if (r1.ok) {
        expect(r1.appointment.getId()).toBe("A1");
        expect(r1.appointment.getSlot()).toBe("2026-12-11 09:00");
        expect(r1.appointment.getBaseFee()).toBe(10000);
      }

      expect(saveDoctor).toHaveBeenCalledTimes(1);
      expect(savePatient).toHaveBeenCalledTimes(1);
      expect(saveAppointment).toHaveBeenCalledTimes(1);

      const r2 = service.bookAppointment(
        "P2",
        "D2",
        "2026-12-11 10:00",
        (id, patient, doctor, slot) =>
          new SpecialistConsultation(id, patient, doctor, slot, "Chest pain"),
      );
      expect(r2.ok).toBe(true);
      if (r2.ok) {
        expect(r2.appointment.getId()).toBe("A2");
        expect(r2.appointment.getBaseFee()).toBe(25000);
      }

      const r3 = service.bookAppointment(
        "P2",
        "D1",
        "2026-12-11 11:00",
        (id, patient, doctor, slot) => new EmergencyVisit(id, patient, doctor, slot, "RED"),
      );
      expect(r3.ok).toBe(true);
      if (r3.ok) {
        expect(r3.appointment.getId()).toBe("A3");
        expect(r3.appointment.getBaseFee()).toBe(20000);
      }

      expect(service.getAllAppointments()).toHaveLength(3);
    });

    it("skips already-taken appointment IDs when generating a new ID", () => {
      const { service, appointments, standardPatient, drDiop } = createTestContext();
      appointments.save(
        new GeneralConsultation("A2", standardPatient, drDiop, "2026-12-10 08:00"),
      );

      const result = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
      );
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.appointment.getId()).toBe("A3");
      }
    });

    it("refuses blank slot, unknown patient ID, and unknown doctor ID", () => {
      const { service } = createTestContext();
      const factory = (id: string, p: Patient, d: Doctor, s: string) =>
        new GeneralConsultation(id, p, d, s);

      const emptySlot = service.bookAppointment("P1", "D1", "   ", factory);
      expect(emptySlot.ok).toBe(false);

      const badPatient = service.bookAppointment("P999", "D1", "2026-12-11 09:00", factory);
      expect(badPatient).toEqual({ ok: false, reason: "Unknown patient ID" });

      const badDoctor = service.bookAppointment("P1", "D999", "2026-12-11 09:00", factory);
      expect(badDoctor).toEqual({ ok: false, reason: "Unknown doctor ID" });
    });

    it("refuses double-booking the same doctor at the same slot (Rule R1)", () => {
      const { service } = createTestContext();
      const factory = (id: string, p: Patient, d: Doctor, s: string) =>
        new GeneralConsultation(id, p, d, s);

      const first = service.bookAppointment("P1", "D1", "2026-12-11 09:00", factory);
      expect(first.ok).toBe(true);

      const conflict = service.bookAppointment("P2", "D1", "2026-12-11 09:00", factory);
      expect(conflict).toEqual({
        ok: false,
        reason: "This doctor is already booked for that time slot",
      });

      const otherDoctor = service.bookAppointment("P2", "D2", "2026-12-11 09:00", factory);
      expect(otherDoctor.ok).toBe(true);
    });

    it("enforces active appointment limits per patient type (Rule R2)", () => {
      const { service } = createTestContext();
      const factory = (id: string, p: Patient, d: Doctor, s: string) =>
        new GeneralConsultation(id, p, d, s);

      // StandardPatient max = 2
      expect(service.bookAppointment("P1", "D1", "2026-12-11 09:00", factory).ok).toBe(true);
      expect(service.bookAppointment("P1", "D1", "2026-12-11 10:00", factory).ok).toBe(true);
      const third = service.bookAppointment("P1", "D1", "2026-12-11 11:00", factory);
      expect(third).toEqual({
        ok: false,
        reason: "Booking refused: active appointment limit reached or unpaid balance exists",
      });

      // InsuredPatient max = 5
      for (let i = 1; i <= 5; i += 1) {
        expect(service.bookAppointment("P2", "D2", `2026-12-12 0${i}:00`, factory).ok).toBe(true);
      }
      const sixth = service.bookAppointment("P2", "D2", "2026-12-12 16:00", factory);
      expect(sixth).toEqual({
        ok: false,
        reason: "Booking refused: active appointment limit reached or unpaid balance exists",
      });
    });

    it("refuses booking when patient has an unpaid balance (Rule R3)", () => {
      const { service } = createTestContext();
      const factory = (id: string, p: Patient, d: Doctor, s: string) =>
        new GeneralConsultation(id, p, d, s);

      const booked = service.bookAppointment("P1", "D1", "2026-12-11 09:00", factory);
      expect(booked.ok).toBe(true);
      if (!booked.ok) return;

      const completed = service.completeConsultation(booked.appointment.getId(), "Flu prescribed");
      expect(completed).toEqual({ ok: true, patientCost: 10000 });

      const blocked = service.bookAppointment("P1", "D1", "2026-12-11 10:00", factory);
      expect(blocked).toEqual({
        ok: false,
        reason: "Booking refused: active appointment limit reached or unpaid balance exists",
      });
    });
  });

  describe("Use Case 3 — completeConsultation (Rules R4 & R5)", () => {
    it("completes consultation for Standard & Insured patients and persists appointments and patients", () => {
      const { service, appointments, patients, standardPatient, insuredPatient } =
        createTestContext();

      const b1 = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      const b2 = service.bookAppointment(
        "P2",
        "D2",
        "2026-12-11 10:00",
        (id, p, d, s) => new SpecialistConsultation(id, p, d, s, "Hypertension"),
      );
      expect(b1.ok && b2.ok).toBe(true);
      if (!b1.ok || !b2.ok) return;

      const saveAppointment = vi.spyOn(appointments, "save");
      const savePatient = vi.spyOn(patients, "save");

      const c1 = service.completeConsultation(b1.appointment.getId(), "Rest and hydration");
      expect(c1).toEqual({ ok: true, patientCost: 10000 });
      expect(standardPatient.getUnpaidBalance()).toBe(10000);
      expect(b1.appointment.getStatus()).toBe("COMPLETED");

      const c2 = service.completeConsultation(b2.appointment.getId(), "ECG normal, follow-up");
      expect(c2).toEqual({ ok: true, patientCost: 12500 });
      expect(insuredPatient.getUnpaidBalance()).toBe(12500);

      expect(saveAppointment).toHaveBeenCalledTimes(2);
      expect(savePatient).toHaveBeenCalledTimes(2);
    });

    it("refuses unknown appointment, empty notes, and non-scheduled appointments", () => {
      const { service } = createTestContext();
      const b1 = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      expect(b1.ok).toBe(true);
      if (!b1.ok) return;

      expect(service.completeConsultation("A999", "Notes")).toEqual({
        ok: false,
        reason: "Unknown appointment ID",
      });
      expect(service.completeConsultation(b1.appointment.getId(), "   ")).toEqual({
        ok: false,
        reason: "Clinical notes are required to complete a consultation",
      });

      expect(service.completeConsultation(b1.appointment.getId(), "Done").ok).toBe(true);
      expect(service.completeConsultation(b1.appointment.getId(), "Done again")).toEqual({
        ok: false,
        reason: "Only scheduled appointments can be completed",
      });
    });
  });

  describe("Use Case 4 — payInvoice (Rule R6)", () => {
    it("accepts CashPayment and MobileMoneyPayment, saves patient, and unblocks booking when settled", () => {
      const { service, patients, standardPatient } = createTestContext();
      const b1 = service.bookAppointment(
        "P1",
        "D2",
        "2026-12-11 09:00",
        (id, p, d, s) => new SpecialistConsultation(id, p, d, s, "Migraine"),
      );
      expect(b1.ok).toBe(true);
      if (!b1.ok) return;

      service.completeConsultation(b1.appointment.getId(), "Neurology review");
      expect(standardPatient.getUnpaidBalance()).toBe(25000);

      const savePatient = vi.spyOn(patients, "save");

      const partialCash = service.payInvoice("P1", 10000, new CashPayment(15000));
      expect(partialCash).toEqual({
        ok: true,
        receipt: "Cash: 10000 FCFA, change 5000 FCFA",
      });
      expect(standardPatient.getUnpaidBalance()).toBe(15000);

      const finalMobile = service.payInvoice("P1", 15000, new MobileMoneyPayment("Wave", "WV-123"));
      expect(finalMobile).toEqual({
        ok: true,
        receipt: "Wave: 15000 FCFA, ref WV-123",
      });
      expect(standardPatient.getUnpaidBalance()).toBe(0);
      expect(savePatient).toHaveBeenCalledTimes(2);

      // Unblocked for new booking
      const next = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-12 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      expect(next.ok).toBe(true);
    });

    it("refuses unknown patient, invalid amount, insufficient cash, and missing reference", () => {
      const { service } = createTestContext();
      const b1 = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      expect(b1.ok).toBe(true);
      if (!b1.ok) return;
      service.completeConsultation(b1.appointment.getId(), "Routine");

      expect(service.payInvoice("P999", 5000, new CashPayment(5000))).toEqual({
        ok: false,
        reason: "Unknown patient ID",
      });

      const expectedError = {
        ok: false,
        reason: "Payment refused: invalid amount, insufficient cash, or missing reference",
      };
      expect(service.payInvoice("P1", 0, new CashPayment(10000))).toEqual(expectedError);
      expect(service.payInvoice("P1", 15000, new CashPayment(15000))).toEqual(expectedError);
      expect(service.payInvoice("P1", 10000, new CashPayment(5000))).toEqual(expectedError);
      expect(service.payInvoice("P1", 10000, new MobileMoneyPayment("Orange Money", "   "))).toEqual(
        expectedError,
      );
    });
  });

  describe("Use Case 5 & 6 — searchAppointments & getAppointmentsOf", () => {
    it("searches polymorphically via describe() case-insensitively and returns patient appointments", () => {
      const { service } = createTestContext();
      service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      service.bookAppointment(
        "P2",
        "D2",
        "2026-12-11 10:00",
        (id, p, d, s) => new SpecialistConsultation(id, p, d, s, "Arrhythmia"),
      );
      service.bookAppointment(
        "P2",
        "D1",
        "2026-12-11 11:00",
        (id, p, d, s) => new EmergencyVisit(id, p, d, s, "RED"),
      );

      expect(service.searchAppointments("  arrhythmia  ")).toHaveLength(1);
      expect(service.searchAppointments("cardiology")).toHaveLength(1);
      expect(service.searchAppointments("triage: red")).toHaveLength(1);
      expect(service.searchAppointments("DR. DIOP")).toHaveLength(2);
      expect(service.searchAppointments("")).toHaveLength(3);
      expect(service.searchAppointments("nonexistent-term")).toHaveLength(0);

      expect(service.getAppointmentsOf("P1")).toHaveLength(1);
      expect(service.getAppointmentsOf("P2")).toHaveLength(2);
      expect(service.getAppointmentsOf("P999")).toEqual([]);
    });
  });

  describe("Use Case 7 — cancelAppointment (Rule R5)", () => {
    it("cancels scheduled appointment, releases doctor slot for re-booking, and saves all 3 repos", () => {
      const { service, doctors, patients, appointments } = createTestContext();
      const booked = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      expect(booked.ok).toBe(true);
      if (!booked.ok) return;

      const saveDoctor = vi.spyOn(doctors, "save");
      const savePatient = vi.spyOn(patients, "save");
      const saveAppointment = vi.spyOn(appointments, "save");

      const cancelResult = service.cancelAppointment(booked.appointment.getId());
      expect(cancelResult).toEqual({ ok: true });
      expect(booked.appointment.getStatus()).toBe("CANCELLED");
      expect(saveDoctor).toHaveBeenCalledTimes(1);
      expect(savePatient).toHaveBeenCalledTimes(1);
      expect(saveAppointment).toHaveBeenCalledTimes(1);

      // Slot is released and can be re-booked by another patient
      const rebooked = service.bookAppointment(
        "P2",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      expect(rebooked.ok).toBe(true);
    });

    it("refuses unknown appointment and cancelling completed or already cancelled appointments", () => {
      const { service } = createTestContext();
      const b1 = service.bookAppointment(
        "P1",
        "D1",
        "2026-12-11 09:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      const b2 = service.bookAppointment(
        "P2",
        "D2",
        "2026-12-11 10:00",
        (id, p, d, s) => new GeneralConsultation(id, p, d, s),
      );
      expect(b1.ok && b2.ok).toBe(true);
      if (!b1.ok || !b2.ok) return;

      expect(service.cancelAppointment("A999")).toEqual({
        ok: false,
        reason: "Unknown appointment ID",
      });

      service.completeConsultation(b1.appointment.getId(), "Completed");
      expect(service.cancelAppointment(b1.appointment.getId())).toEqual({
        ok: false,
        reason: "Only scheduled appointments can be cancelled",
      });

      expect(service.cancelAppointment(b2.appointment.getId())).toEqual({ ok: true });
      expect(service.cancelAppointment(b2.appointment.getId())).toEqual({
        ok: false,
        reason: "Only scheduled appointments can be cancelled",
      });
    });
  });

  describe("Read-only helpers", () => {
    it("returns registered doctors, patients, and appointments", () => {
      const { service } = createTestContext();
      expect(service.getDoctors()).toHaveLength(2);
      expect(service.getPatients()).toHaveLength(2);
      expect(service.getAllAppointments()).toHaveLength(0);
    });
  });
});
