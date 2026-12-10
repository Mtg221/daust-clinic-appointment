import type { Appointment } from "./domain/Appointment";
import { CashPayment } from "./domain/CashPayment";
import { Doctor } from "./domain/Doctor";
import { EmergencyVisit } from "./domain/EmergencyVisit";
import { GeneralConsultation } from "./domain/GeneralConsultation";
import { InsuredPatient } from "./domain/InsuredPatient";
import { MobileMoneyPayment } from "./domain/MobileMoneyPayment";
import type { Patient } from "./domain/Patient";
import { SpecialistConsultation } from "./domain/SpecialistConsultation";
import { StandardPatient } from "./domain/StandardPatient";
import { ClinicService } from "./services/ClinicService";
import { InMemoryRepository } from "./storage/InMemoryRepository";

const doctors = new InMemoryRepository<Doctor>();
const patients = new InMemoryRepository<Patient>();
const appointments = new InMemoryRepository<Appointment>();
const clinic = new ClinicService(doctors, patients, appointments);

console.log("=== Clinic Appointment System — Headless Demo ===\n");

// Use Case 1: Register Doctors (including duplicate ID refusal — R7)
console.log("1. Registering doctors:");
const drDiop = new Doctor("D1", "Dr. Aminata Diop", "General Medicine");
const drNdiaye = new Doctor("D2", "Dr. Cheikh Ndiaye", "Cardiology");
console.log(`  Register D1 (${drDiop.getName()}): ${clinic.registerDoctor(drDiop)}`);
console.log(`  Register D2 (${drNdiaye.getName()}): ${clinic.registerDoctor(drNdiaye)}`);
console.log(
  `  Duplicate D1 refused (R7): ${clinic.registerDoctor(new Doctor("D1", "Dr. Duplicate", "ENT"))}`,
);

// Seed patients (Standard & Insured)
const awa = new StandardPatient("P1", "Awa Ba");
const moussa = new InsuredPatient("P2", "Moussa Fall", "IPM-2026-88");
patients.save(awa);
patients.save(moussa);
console.log(`\nRegistered patients:\n  - ${awa.describe()}\n  - ${moussa.describe()}`);

// Use Case 2: Book Appointments (polymorphic types + double-booking refusal — R1)
console.log("\n2. Booking appointments:");
const b1 = clinic.bookAppointment(
  "P1",
  "D1",
  "2026-12-11 09:00",
  (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
);
console.log(`  Book A1 (General): ${b1.ok ? b1.appointment.describe() : b1.reason}`);

const doubleBook = clinic.bookAppointment(
  "P2",
  "D1",
  "2026-12-11 09:00",
  (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
);
console.log(`  Double-book D1 at 09:00 (R1): ${doubleBook.ok ? "OK" : `REFUSED — ${doubleBook.reason}`}`);

const b2 = clinic.bookAppointment(
  "P2",
  "D2",
  "2026-12-11 10:00",
  (id, patient, doctor, slot) =>
    new SpecialistConsultation(id, patient, doctor, slot, "Persistent chest pain"),
);
console.log(`  Book A2 (Specialist): ${b2.ok ? b2.appointment.describe() : b2.reason}`);

const b3 = clinic.bookAppointment(
  "P2",
  "D1",
  "2026-12-11 11:00",
  (id, patient, doctor, slot) => new EmergencyVisit(id, patient, doctor, slot, "RED"),
);
console.log(`  Book A3 (Emergency): ${b3.ok ? b3.appointment.describe() : b3.reason}`);

// Use Case 3: Complete Consultations (Standard 100% vs Insured 50%)
console.log("\n3. Completing consultations:");
const c1 = clinic.completeConsultation("A1", "Seasonal flu; prescribed paracetamol and rest.");
console.log(
  `  Complete A1 (Standard patient): ${c1.ok ? `charged ${c1.patientCost} FCFA` : c1.reason}`,
);

const c2 = clinic.completeConsultation("A2", "ECG performed; blood pressure medication adjusted.");
console.log(
  `  Complete A2 (Insured 50%): ${c2.ok ? `charged ${c2.patientCost} FCFA` : c2.reason}`,
);

// Unpaid balance blocks new booking (R3)
const blockedByBalance = clinic.bookAppointment(
  "P1",
  "D1",
  "2026-12-11 14:00",
  (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
);
console.log(
  `  Book for P1 with unpaid balance (R3): ${
    blockedByBalance.ok ? "OK" : `REFUSED — ${blockedByBalance.reason}`
  }`,
);

// Use Case 4: Pay Invoices (cash underpayment refusal — R5 + Mobile Money settlement)
console.log("\n4. Paying invoices:");
const cashRefused = clinic.payInvoice("P1", 10000, new CashPayment(5000));
console.log(
  `  P1 cash underpayment (R5): ${cashRefused.ok ? cashRefused.receipt : `REFUSED — ${cashRefused.reason}`}`,
);

const cashPaid = clinic.payInvoice("P1", 10000, new CashPayment(15000));
console.log(`  P1 cash payment: ${cashPaid.ok ? cashPaid.receipt : cashPaid.reason}`);

const mobilePaid = clinic.payInvoice(
  "P2",
  12500,
  new MobileMoneyPayment("Wave", "WV-2026-9941"),
);
console.log(`  P2 mobile money payment: ${mobilePaid.ok ? mobilePaid.receipt : mobilePaid.reason}`);

// Use Case 5: Polymorphic Search
console.log("\n5. Searching appointments ('triage: red'):");
for (const match of clinic.searchAppointments("triage: red")) {
  console.log(`  Match: ${match.describe()}`);
}

// Use Case 6: Patient Appointment History
console.log("\n6. Appointments of Moussa Fall (P2):");
for (const appt of clinic.getAppointmentsOf("P2")) {
  console.log(`  - ${appt.describe()}`);
}

// Use Case 7: Cancel Appointment -> Releases Slot -> Re-booking Succeeds (R6)
console.log("\n7. Cancelling A3 and re-booking released slot:");
const cancelled = clinic.cancelAppointment("A3");
console.log(`  Cancel A3: ${cancelled.ok ? "CANCELLED (slot released)" : cancelled.reason}`);

const rebooked = clinic.bookAppointment(
  "P1",
  "D1",
  "2026-12-11 11:00",
  (id, patient, doctor, slot) => new GeneralConsultation(id, patient, doctor, slot),
);
console.log(`  Re-book D1 at 11:00 for P1: ${rebooked.ok ? rebooked.appointment.describe() : rebooked.reason}`);

console.log("\n=== Demo completed successfully ===");
