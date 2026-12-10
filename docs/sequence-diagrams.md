# Sequence Diagrams — DAUST Clinic Appointment System

Each group member owns one sequence diagram corresponding to a use case from their own use-case diagram. Every message between software objects matches an exact method name in `src/`.

---

## 1. Book appointment — *owner: Makhemout (Scheduling & Booking)*

**Use case:** [Book appointment](use-cases.md#41-book-appointment-makhemout)
**Code:** `ClinicService.bookAppointment` in [`src/services/ClinicService.ts`](../src/services/ClinicService.ts) (lines 52–101), called by `handleBookAppointment` in [`src/ui/BookingScreen.tsx`](../src/ui/BookingScreen.tsx) (lines 67–103).

```mermaid
sequenceDiagram
    actor Rec as Receptionist
    participant UI as screen: BookingScreen
    participant S as clinic: ClinicService
    participant P as patient: StandardPatient
    participant D as doctor: Doctor

    Rec->>UI: selects P1, D2, Specialist, slot, clicks "Book Appointment"
    UI->>S: bookAppointment("P1", "D2", "2026-12-16 09:00", factory)
    Note over S: finds patient P1 and doctor D2 in repositories
    S->>P: canBook()
    P->>P: getActiveAppointments()
    P->>P: getMaxActiveAppointments()
    P-->>S: allowed
    break patient cannot book (R2 or R3)
        S-->>UI: { ok: false, reason }
        UI-->>Rec: shows refusal banner
    end
    S->>D: reserveSlot("2026-12-16 09:00")
    D-->>S: reserved
    break doctor already booked for slot (R1)
        S-->>UI: { ok: false, reason }
        UI-->>Rec: shows refusal banner
    end
    create participant A as appointment: SpecialistConsultation
    S->>A: new SpecialistConsultation("A4", patient, doctor, slot, reason)
    S->>P: addAppointment(appointment)
    Note over S: saves doctor, patient, and appointment to repositories
    S-->>UI: { ok: true, appointment }
    UI->>A: describe()
    A-->>UI: summary text
    UI-->>Rec: shows "Booked! Specialist Consultation [A4]..."
```

**How to explain it:** `BookingScreen` enforces no business rules; it builds an `AppointmentFactory` closure and calls `clinic.bookAppointment(...)`. `ClinicService` asks `patient.canBook()` (**R2** active cap + **R3** unpaid balance) and `doctor.reserveSlot(slot)` (**R1** no double-booking). Each `break` fragment matches an early `return { ok: false, reason }` in `ClinicService.bookAppointment`. Only after both domain checks succeed is `SpecialistConsultation` instantiated, linked to the patient, persisted, and described back to the receptionist.

---

## 2. Complete consultation — *owner: Bachir (Consultations & Billing)*

**Use case:** [Complete consultation](use-cases.md#42-complete-consultation-bachir)
**Code:** `ClinicService.completeConsultation` in [`src/services/ClinicService.ts`](../src/services/ClinicService.ts) (lines 103–128) and `Appointment.complete` in [`src/domain/Appointment.ts`](../src/domain/Appointment.ts) (lines 51–63), called by `handleCompleteConsultation` in [`src/ui/ConsultationScreen.tsx`](../src/ui/ConsultationScreen.tsx) (lines 41–60).

```mermaid
sequenceDiagram
    actor Doc as Doctor
    participant UI as screen: ConsultationScreen
    participant S as clinic: ClinicService
    participant A as appointment: SpecialistConsultation
    participant P as patient: InsuredPatient

    Doc->>UI: selects A2, enters clinical notes, clicks "Complete Consultation"
    UI->>S: completeConsultation("A2", "ECG normal, follow-up in 30 days")
    Note over S: finds appointment A2 and checks notes are non-empty
    S->>A: complete("ECG normal, follow-up in 30 days")
    A->>A: isScheduled()
    break appointment is not SCHEDULED (R5)
        A-->>S: undefined
        S-->>UI: { ok: false, reason: "Only scheduled appointments can be completed" }
        UI-->>Doc: shows refusal banner
    end
    A->>A: getBaseFee()
    A->>P: calculatePatientCost(25000)
    P->>P: getCoverageRate()
    P-->>A: 12500
    opt cost > 0
        A->>P: chargeBalance(12500)
    end
    A-->>S: 12500
    Note over S: saves appointment and patient to repositories
    S-->>UI: { ok: true, patientCost: 12500 }
    UI-->>Doc: shows "Completed. Patient cost charged: 12500 FCFA"
```

**How to explain it:** `ClinicService` follows *Tell, Don't Ask* — it tells `appointment.complete(notes)` to perform the transition instead of computing fees itself. The `break` fragment shows **R5** refusing completion on an already completed or cancelled appointment. Inside `Appointment.complete`, `getBaseFee()` is polymorphic (returning `25000` for `SpecialistConsultation`) and `patient.calculatePatientCost(25000)` calls polymorphic `getCoverageRate()` (`0.5` for `InsuredPatient`, yielding `12500`). The `opt` fragment matches `if (cost > 0)` before calling `patient.chargeBalance(cost)`.

---

## 3. Search appointments — *owner: Fally (Patient Services)*

**Use case:** [Search appointments](use-cases.md#43-search-appointments-fally)
**Code:** `ClinicService.searchAppointments` in [`src/services/ClinicService.ts`](../src/services/ClinicService.ts) (lines 148–157), called during render in [`src/ui/PatientScreen.tsx`](../src/ui/PatientScreen.tsx) (line 22).

```mermaid
sequenceDiagram
    actor Pat as Patient
    participant UI as screen: PatientScreen
    participant S as clinic: ClinicService
    participant R as appointments: LocalStorageRepository
    participant A as appointment: Appointment

    Pat->>UI: types "cardiology" in search input
    UI->>S: searchAppointments("cardiology")
    S->>R: findAll()
    R-->>S: all appointments
    loop for each appointment
        S->>A: describe()
        A-->>S: description text
        opt description contains query (case-insensitive)
            Note over S: pushes appointment to results
        end
    end
    S-->>UI: matching appointments
    UI-->>Pat: renders matching appointment cards
```

**How to explain it:** The `loop` fragment matches `for (const appointment of this.appointments.findAll())` in `ClinicService.searchAppointments`. At each iteration, `appointment: Appointment` may be a `GeneralConsultation`, `SpecialistConsultation`, or `EmergencyVisit`, and `appointment.describe()` dispatches polymorphically with zero `if` checks on the subtype and zero `instanceof`. The `opt` fragment matches `if (appointment.describe().toLowerCase().includes(query))`.

---

## UML Fragments Used Across the Three Diagrams

| Fragment | Diagrams | Matching Code Construct |
|---|---|---|
| `break` | Diagram 1 (*Book appointment*), Diagram 2 (*Complete consultation*) | Early `return { ok: false, reason }` / `return undefined` when a domain rule (**R1**, **R2/R3**, **R5**) refuses the action |
| `opt` | Diagram 2 (*Complete consultation*), Diagram 3 (*Search appointments*) | Conditional `if (cost > 0)` in `Appointment.complete` and `if (appointment.describe().toLowerCase().includes(query))` in `ClinicService.searchAppointments` |
| `loop` | Diagram 3 (*Search appointments*) | `for (const appointment of this.appointments.findAll())` in `ClinicService.searchAppointments` |
