# Class Diagram — DAUST Clinic Appointment System

The diagram below covers all **15 classes and interfaces** across `src/domain/`, `src/services/`, and `src/storage/`. UI components (`src/ui/`) are intentionally omitted. Every class name, field, visibility (`-` / `+`), parameter type, and return type matches the TypeScript code in `src/`.

```mermaid
classDiagram
    direction TB

    class ClinicService {
        <<service>>
        -doctors: Repository~Doctor~
        -patients: Repository~Patient~
        -appointments: Repository~Appointment~
        +registerDoctor(doctor: Doctor) boolean
        +bookAppointment(patientId: string, doctorId: string, slot: string, createAppointment: AppointmentFactory) BookResult
        +completeConsultation(appointmentId: string, notes: string) CompleteResult
        +payInvoice(patientId: string, amount: number, payment: Payment) PayResult
        +searchAppointments(text: string) Appointment[]
        +getAppointmentsOf(patientId: string) Appointment[]
        +cancelAppointment(appointmentId: string) CancelResult
        +getDoctors() Doctor[]
        +getPatients() Patient[]
        +getAllAppointments() Appointment[]
    }

    class Repository~T~ {
        <<interface>>
        +save(entity: T) void
        +findById(id: string) T | undefined
        +findAll() T[]
    }

    class InMemoryRepository~T~ {
        -entities: Map~string, T~
        +save(entity: T) void
        +findById(id: string) T | undefined
        +findAll() T[]
    }

    class LocalStorageRepository~T~ {
        -storageKey: string
        -entities: Map~string, T~
        -serialize: Function
        -deserialize: Function
        -storage: Storage | undefined
        +save(entity: T) void
        +findById(id: string) T | undefined
        +findAll() T[]
    }

    class Doctor {
        -id: string
        -name: string
        -specialty: string
        -bookedSlots: Set~string~
        +getId() string
        +getName() string
        +getSpecialty() string
        +isSlotBooked(slot: string) boolean
        +reserveSlot(slot: string) boolean
        +releaseSlot(slot: string) void
        +getBookedSlots() string[]
    }

    class Patient {
        <<abstract>>
        -id: string
        -name: string
        -appointments: Appointment[]
        -unpaidBalance: number
        +getId() string
        +getName() string
        +getUnpaidBalance() number
        +getAppointments() Appointment[]
        +getActiveAppointments() Appointment[]
        +canBook() boolean
        +addAppointment(appointment: Appointment) void
        +calculatePatientCost(baseFee: number) number
        +chargeBalance(amount: number) void
        +payBalance(amount: number, payment: Payment) string | undefined
        +getMaxActiveAppointments()* number
        +getCoverageRate()* number
        +describe()* string
    }

    class StandardPatient {
        +getMaxActiveAppointments() number
        +getCoverageRate() number
        +describe() string
    }

    class InsuredPatient {
        -insuranceCode: string
        +getInsuranceCode() string
        +getMaxActiveAppointments() number
        +getCoverageRate() number
        +describe() string
    }

    class Appointment {
        <<abstract>>
        -id: string
        -patient: Patient
        -doctor: Doctor
        -slot: string
        -status: AppointmentStatus
        -notes: string
        +getId() string
        +getPatient() Patient
        +getDoctor() Doctor
        +getSlot() string
        +getStatus() AppointmentStatus
        +getNotes() string
        +isScheduled() boolean
        +complete(notes: string) number | undefined
        +cancel() boolean
        +restorePersistedState(status: AppointmentStatus, notes: string) void
        +getDurationMinutes()* number
        +getBaseFee()* number
        +describe()* string
    }

    class GeneralConsultation {
        +getDurationMinutes() number
        +getBaseFee() number
        +describe() string
    }

    class SpecialistConsultation {
        -referralReason: string
        +getReferralReason() string
        +getDurationMinutes() number
        +getBaseFee() number
        +describe() string
    }

    class EmergencyVisit {
        -triageLevel: string
        +getTriageLevel() string
        +getDurationMinutes() number
        +getBaseFee() number
        +describe() string
    }

    class Payment {
        <<interface>>
        +pay(amount: number) string | undefined
    }

    class CashPayment {
        -amountGiven: number
        +pay(amount: number) string | undefined
    }

    class MobileMoneyPayment {
        -provider: string
        -reference: string
        +pay(amount: number) string | undefined
    }

    Patient <|-- StandardPatient
    Patient <|-- InsuredPatient
    Appointment <|-- GeneralConsultation
    Appointment <|-- SpecialistConsultation
    Appointment <|-- EmergencyVisit
    Payment <|.. CashPayment
    Payment <|.. MobileMoneyPayment
    Repository <|.. InMemoryRepository
    Repository <|.. LocalStorageRepository
    Patient "1" o-- "0..*" Appointment : appointments
    Appointment "0..*" --> "1" Doctor : doctor
    ClinicService "1" --> "3" Repository : doctors, patients, appointments
    ClinicService ..> Appointment : creates via factory
    Patient ..> Payment : uses
```

> In standard UML, abstract class names and abstract operations are shown in *italics*. `<<abstract>>` and `*` are Mermaid's notation for them. Union/type aliases (`AppointmentStatus`, `AppointmentFactory`, `BookResult`, `CompleteResult`, `PayResult`, `CancelResult`) and the `Identifiable` constraint interface on `Repository<T extends Identifiable>` are omitted as boxes to keep the diagram focused on classes and core interfaces.

---

## Relationships Explained

| Relationship | UML Kind & Multiplicity | Why this relationship and multiplicity |
|---|---|---|
| `StandardPatient`, `InsuredPatient` → `Patient` | Generalization (`<\|--`) | Both are kinds of `Patient` (**is-a**). `Patient` holds shared state and rules (`canBook()`, `calculatePatientCost()`, `payBalance()`), while each subclass overrides only its booking cap, coverage rate, and description. |
| `GeneralConsultation`, `SpecialistConsultation`, `EmergencyVisit` → `Appointment` | Generalization (`<\|--`) | Each is a kind of `Appointment` (**is-a**). `Appointment` enforces the lifecycle rules (`complete()`, `cancel()`), while each subclass defines its own duration, base fee, and description. |
| `CashPayment`, `MobileMoneyPayment` → `Payment` | Realization (`<\|..`) | Cash and mobile money share **no** fields and **no** implementation code — only the `pay(amount)` contract — so `Payment` is an interface rather than an abstract class. |
| `InMemoryRepository`, `LocalStorageRepository` → `Repository` | Realization (`<\|..`) | Both implement the generic `Repository<T>` contract. `ClinicService` depends only on the interface, allowing the browser app to use `LocalStorageRepository` while tests and `demo.ts` use `InMemoryRepository` with zero service changes. |
| `Patient` ◇— `Appointment` | Aggregation (`1` to `0..*`) | A patient holds their list of appointments (`Patient.appointments`), and each appointment references its patient (`Appointment.patient`), so the link is bidirectional. It is aggregation rather than composition because appointments also live independently in the appointments repository and remain archived after completion or cancellation. |
| `Appointment` → `Doctor` | Association (`0..*` to `1`) | Each appointment is assigned to exactly one doctor (`Appointment.doctor`), while a doctor handles many appointments over time. Only `Appointment` holds a reference to `Doctor` (to release its slot on cancel); `Doctor` only tracks reserved slot strings. |
| `ClinicService` → `Repository` | Association (`1` to `3`) | One `ClinicService` instance holds references to exactly three repositories: `doctors`, `patients`, and `appointments`. |
| `ClinicService` ⇢ `Appointment` | Dependency (`..>`) | `ClinicService.bookAppointment` creates `Appointment` instances through the injected `AppointmentFactory` callback and delegates to them, without holding a direct field of type `Appointment`. |
| `Patient` ⇢ `Payment` | Dependency (`..>`) | `Patient.payBalance(amount, payment)` receives a `Payment` strategy as a method parameter, invokes `payment.pay(amount)`, and does not store the payment object as a field. |
