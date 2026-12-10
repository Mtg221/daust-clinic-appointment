# Architecture — DAUST Clinic Appointment System

## 1. Layered Architecture

The application is organized into **four strict layers**. Each layer has a single responsibility and only depends on layers below it — nothing in `domain/` or `storage/` ever imports from `services/` or `ui/`.

```mermaid
flowchart TB
    subgraph UI["ui/ (React + TypeScript)"]
        APP[App.tsx]
        BS[BookingScreen.tsx]
        CS[ConsultationScreen.tsx]
        PS[PatientScreen.tsx]
    end
    subgraph SV["services/"]
        SVC["ClinicService<br/>one method per use case"]
    end
    subgraph DOM["domain/ (Plain TypeScript)"]
        D["Doctor<br/>Patient, StandardPatient, InsuredPatient<br/>Appointment, GeneralConsultation, SpecialistConsultation, EmergencyVisit<br/>Payment, CashPayment, MobileMoneyPayment"]
    end
    subgraph ST["storage/"]
        REPO["Repository&lt;T&gt; interface<br/>InMemoryRepository&lt;T&gt;<br/>LocalStorageRepository&lt;T&gt;"]
    end

    UI -->|calls| SV
    SV -->|uses| DOM
    SV -->|uses| ST
```

`src/app.ts` is the composition root: it instantiates the three `LocalStorageRepository<T>` instances (one for `Doctor`, one for `Patient`, one for `Appointment`), seeds initial sample data on first load, and wires them into a single shared `clinic: ClinicService` instance imported by the UI screens.

---

## 2. Layer Responsibilities

| Layer | Folder | Its job | It must not |
|---|---|---|---|
| **UI** | `src/ui/` | Render data; read form input; call **one** `ClinicService` method per user action; display the success banner or refusal reason. | Enforce a clinic rule on its own, mutate any field of a domain object, or access `localStorage` directly. |
| **Services** | `src/services/` | Expose one method per use case; look up entities from repositories; orchestrate domain methods in use-case order; persist updated entities; return structured result objects (`{ ok: true, ... }` or `{ ok: false, reason }`). | Duplicate rules that belong to a single domain object, or import React/DOM or concrete storage classes. |
| **Domain** | `src/domain/` | Hold the clinic's entities, polymorphism, and **all entity invariants (R1–R6)** in plain TypeScript. | Import anything from `src/ui/`, `src/storage/`, React, or browser APIs. |
| **Storage** | `src/storage/` | Store and retrieve entities by ID behind the generic `Repository<T>` interface (`InMemoryRepository<T>` for tests/demo, `LocalStorageRepository<T>` for browser persistence). | Contain any clinic business rule or domain validation logic. |

---

## 3. Path of One Click: *Book Appointment*

Tracing what happens when the receptionist books a `SpecialistConsultation` for patient `P1` with doctor `D2` at `"2026-12-16 09:00"`:

1. **UI (`src/ui/BookingScreen.tsx:86-108`):** The form submit handler `handleBookAppointment` builds an `AppointmentFactory` closure for the selected appointment kind and calls `clinic.bookAppointment("P1", "D2", "2026-12-16 09:00", factory)`. The component performs zero rule checks.
2. **Service (`src/services/ClinicService.ts:57-90`):** `ClinicService.bookAppointment` validates that the slot is non-empty, retrieves `patient` (`P1`) and `doctor` (`D2`) via `Repository.findById`, and asks the domain objects to enforce their rules:
   - `patient.canBook()` (`src/domain/Patient.ts:37`) checks **R2** (active appointments `< getMaxActiveAppointments()`) and **R3** (`unpaidBalance === 0`).
   - `doctor.reserveSlot("2026-12-16 09:00")` (`src/domain/Doctor.ts:30`) checks **R1** against `bookedSlots: Set<string>` and reserves the slot atomically.
3. **Domain (`src/services/ClinicService.ts:98-99`):** If both checks pass, the service creates the `SpecialistConsultation` via the factory closure and calls `patient.addAppointment(appointment)`.
4. **Storage (`src/services/ClinicService.ts:101-103`):** The service calls `save()` on `doctors`, `patients`, and `appointments`. In the browser app, `LocalStorageRepository.save()` (`src/storage/LocalStorageRepository.ts:44`) updates the in-memory `Map` and serializes the collection to `localStorage`.
5. **Back to UI (`src/ui/BookingScreen.tsx:110-121`):** `ClinicService` returns `{ ok: true, appointment }` (or `{ ok: false, reason }` if any rule refused). `BookingScreen` displays either `"Booked! Specialist Consultation [A4]..."` via `appointment.describe()` or the refusal banner, and triggers `onChange()` to refresh the screen.

**Why this layering pays off:** Deleting `src/ui/` leaves every rule (R1–R7) intact and runnable from `src/demo.ts` and Vitest (`npm test`). Swapping `InMemoryRepository<T>` for `LocalStorageRepository<T>` required zero changes in `src/domain/` or `src/services/` — only wiring in `src/app.ts`.
