# DAUST Clinic Appointment System

**DAUST Clinic Appointment System** is a TypeScript web application that lets clinic receptionists register doctors, book general, specialist, or emergency appointments, and collect invoice payments in cash or via mobile money. Doctors complete scheduled consultations with clinical notes, while patients search appointments, review their appointment history, and cancel scheduled visits. The system enforces all clinic scheduling, billing, and lifecycle rules inside a pure object-oriented domain layer backed by `localStorage` persistence.

---

## Group Members & Owned Areas

| Member | Owned Area | Primary Actor(s) | Use Cases |
|---|---|---|---|
| **Makhemout** | Scheduling & Booking | `Receptionist` | Register doctor, Book appointment |
| **Bachir** | Consultations & Billing | `Doctor`, `Receptionist` | Complete consultation, Pay clinic invoice |
| **Fally** | Patient Services | `Patient` | Search appointments, View my appointments, Cancel appointment |

---

## Business Rules Enforced (R1–R7)

| # | Rule | Enforced In |
|---|---|---|
| **R1** | A doctor cannot be double-booked for the same date/time slot | `Doctor.reserveSlot(slot)` (`Set<string>`) |
| **R2** | A `StandardPatient` can have at most **2** scheduled appointments; an `InsuredPatient` can have at most **5** | `Patient.canBook()` → `getMaxActiveAppointments()` |
| **R3** | A patient with an unpaid balance (`> 0`) cannot book a new appointment | `Patient.canBook()` |
| **R4** | Each appointment kind defines its own duration, base fee, and description:<br>• `GeneralConsultation`: 30 min, 10,000 FCFA<br>• `SpecialistConsultation`: 45 min, 25,000 FCFA (includes referral reason)<br>• `EmergencyVisit`: 15 min, 20,000 FCFA (includes triage level) | Polymorphic overrides in `GeneralConsultation`, `SpecialistConsultation`, `EmergencyVisit` |
| **R5** | An appointment can only be completed or cancelled while `"SCHEDULED"`. Completing requires clinical notes and charges the patient's net fee (`0%` coverage for Standard, `50%` for Insured); cancelling releases the doctor's slot | `Appointment.complete(notes)`, `Appointment.cancel()` |
| **R6** | A payment must be `> 0` and `<= unpaidBalance`. `CashPayment` requires `amountGiven >= amount`; `MobileMoneyPayment` requires a non-empty provider and transaction reference | `Patient.payBalance()`, `CashPayment.pay()`, `MobileMoneyPayment.pay()` |
| **R7** | Two doctors cannot share the same ID | `ClinicService.registerDoctor()` |

---

## How to Install & Run

Prerequisites: **Node.js 18+** and **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (opens the React + Vite web app)
npm run dev

# 3. Type-check and build for production (must succeed with 0 errors)
npm run build

# 4. Run the automated unit & persistence test suite (Vitest)
npm test

# 5. Run the headless end-to-end verification scenario
npx tsx src/demo.ts
```

When the app opens for the first time, it automatically seeds sample doctors (`D1`–`D3`), patients (`P1`–`P3`, both standard and insured), and initial appointments (`A1`–`A3`), and persists all changes in browser `localStorage`.

---

## Screenshots

### Scheduling & Booking

![Scheduling & Booking](docs/assets/screenshot-booking.png)

### Consultations & Billing

![Consultations & Billing](docs/assets/screenshot-consultations.jpg)

### Patient Services

![Patient Services](docs/assets/screenshot-patient.png)

---

## Documentation & UML Diagrams

- [Use Cases & Diagrams](docs/use-cases.md) — Team split, 3 UML use-case diagrams (SVG + Mermaid `usecase-beta` source), and 3 Lecture-8 use-case descriptions
- [Class Diagram](docs/class-diagram.md) — Full UML class diagram (15 classes & interfaces across `domain/`, `services/`, `storage/`) and relationship justifications
- [Sequence Diagrams](docs/sequence-diagrams.md) — 3 UML sequence diagrams (*Book appointment*, *Complete consultation*, *Search appointments*) with exact code references and fragments (`break`, `opt`, `loop`)
- [Architecture](docs/architecture.md) — 4-layer architecture diagram, layer boundaries, and the end-to-end path of one user click
- [OOP Principles (P1–P7)](docs/oop-principles.md) — Mapping of every OOP principle to exact `src/...:line` references and design rationale
