# Use Cases — DAUST Clinic Appointment System

## 1. Overview & Team Ownership

The clinic appointment system is split into **three non-overlapping areas, one per group member**. Each member owns the use-case diagram of their area, one Lecture-8 use-case description, and the matching sequence diagram in [`sequence-diagrams.md`](sequence-diagrams.md). Together, the three diagrams cover all 7 use cases of the application, and no use case appears in two diagrams.

| Member | Area | Actor(s) | Use Cases | Sequence Diagram |
|---|---|---|---|---|
| **Makhemout** | Scheduling & Booking | `Receptionist` | Register doctor, Book appointment | [1. Book appointment](sequence-diagrams.md#1-book-appointment--owner-makhemout-scheduling--booking) |
| **Bachir** | Consultations & Billing | `Doctor`, `Receptionist` | Complete consultation, Pay clinic invoice | [2. Complete consultation](sequence-diagrams.md#2-complete-consultation--owner-bachir-consultations--billing) |
| **Fally** | Patient Services | `Patient` | Search appointments, View my appointments, Cancel appointment | [3. Search appointments](sequence-diagrams.md#3-search-appointments--owner-fally-patient-services) |

---

## 2. Use-Case Diagrams

### 2.1 Makhemout — Scheduling & Booking

![Use-case diagram: Scheduling and Booking](assets/uc-booking.svg)

Mermaid `usecase-beta` source:

```text
usecase-beta
direction LR
actor Receptionist
systemBoundary "Clinic Appointment: Scheduling & Booking"
  Register("Register doctor")
  Book("Book appointment")
end
Receptionist --- Register
Receptionist --- Book
```

### 2.2 Bachir — Consultations & Billing

![Use-case diagram: Consultations and Billing](assets/uc-consultations.svg)

Mermaid `usecase-beta` source:

```text
usecase-beta
direction LR
actor Doctor
actor Receptionist
systemBoundary "Clinic Appointment: Consultations & Billing"
  Complete("Complete consultation")
  Pay("Pay clinic invoice")
end
Doctor --- Complete
Receptionist --- Pay
```

### 2.3 Fally — Patient Services

![Use-case diagram: Patient Services](assets/uc-patient.svg)

Mermaid `usecase-beta` source:

```text
usecase-beta
direction LR
actor Patient
systemBoundary "Clinic Appointment: Patient Services"
  Search("Search appointments")
  View("View my appointments")
  Cancel("Cancel appointment")
end
Patient --- Search
Patient --- View
Patient --- Cancel
```

---

## 3. Choices Worth Explaining at the Presentation

- **Why these three areas:** Each area represents a distinct part of the clinic's daily workflow: scheduling doctors and booking slots at the front desk (*Scheduling & Booking*), running consultations and collecting payment (*Consultations & Billing*), and self-service lookup or cancellation by patients (*Patient Services*). Every feature in the UI belongs to exactly one diagram.
- **Why `StandardPatient` and `InsuredPatient` are one actor (`Patient`):** Both kinds of patients have the exact same goals (*Search appointments*, *View my appointments*, *Cancel appointment*). They differ only in their booking limit (**R2**: 2 vs. 5 active appointments) and insurance coverage rate (**R4/R5**: 0% vs. 50%), which are business rules enforced in the domain classes (`StandardPatient` and `InsuredPatient` override `getMaxActiveAppointments()` and `getCoverageRate()`), not different actor goals.
- **Why there is no "Log in" use case:** "Log in", "Open tab", or "Click button" are UI screens or steps, not user goals. The use-case diagrams intentionally capture only domain goals named with a verb.
- **Why `Receptionist` books appointments and collects payments instead of `Patient`:** In this clinic workflow, booking slots and settling invoices happen at the reception desk, so `Receptionist` is the primary actor for *Book appointment* and *Pay clinic invoice*, even though the appointment and balance belong to a `Patient`.

---

## 4. Use-Case Descriptions

One Lecture-8 use-case description per member, matching the use case illustrated in their sequence diagram.

### 4.1 Book appointment *(Makhemout)*

| | |
|---|---|
| **Primary actor** | Receptionist |
| **Preconditions** | The patient and the doctor are already registered in the system. |
| **Main success scenario** | 1. The receptionist selects a patient, a doctor, an appointment type (General, Specialist with referral reason, or Emergency with triage level), and enters a date/time slot.<br>2. The system verifies that the slot is non-empty and locates the patient and the doctor.<br>3. The system checks that the patient is eligible to book — below their active appointment limit (**R2**) and with zero unpaid balance (**R3**).<br>4. The system checks that the doctor is free for that slot and reserves it (**R1**).<br>5. The system creates the appointment with status `"SCHEDULED"`, links it to the patient, saves all updated records, and displays the appointment summary. |
| **Extensions** | **2a.** Empty time slot, unknown patient ID, or unknown doctor ID: the system refuses with a message. The use case ends.<br>**3a.** Patient has reached their active limit (**R2**) or has an unpaid balance (**R3**): the system refuses with `"Booking refused: active appointment limit reached or unpaid balance exists"`. The use case ends.<br>**4a.** Doctor already has that slot reserved (**R1**): the system refuses with `"This doctor is already booked for that time slot"`. The use case ends. |
| **Postconditions** | The doctor's slot is reserved, the new `"SCHEDULED"` appointment is stored and linked to the patient, and changes are persisted to `localStorage`. |

### 4.2 Complete consultation *(Bachir)*

| | |
|---|---|
| **Primary actor** | Doctor |
| **Preconditions** | The appointment exists in the system and has status `"SCHEDULED"`. |
| **Main success scenario** | 1. The doctor selects the appointment and enters clinical notes.<br>2. The system locates the appointment and verifies that clinical notes are non-empty.<br>3. The system marks the appointment `"COMPLETED"` (**R5**) and stores the clinical notes.<br>4. The system computes the patient's net fee using the appointment's polymorphic base fee (**R4**) and the patient's coverage rate (`0%` for `StandardPatient`, `50%` for `InsuredPatient`).<br>5. If the net cost is greater than `0`, the system adds it to the patient's unpaid balance.<br>6. The system saves the updated appointment and patient, and displays the charged patient cost in FCFA. |
| **Extensions** | **2a.** Unknown appointment ID or blank clinical notes: the system refuses with a message. The use case ends.<br>**3a.** The appointment is already `"COMPLETED"` or `"CANCELLED"` (**R5**): the system refuses with `"Only scheduled appointments can be completed"`. The use case ends. |
| **Postconditions** | The appointment status is `"COMPLETED"` with saved clinical notes, and the patient's unpaid balance includes the net consultation fee (ready to be settled via *Pay clinic invoice*). |

### 4.3 Search appointments *(Fally)*

| | |
|---|---|
| **Primary actor** | Patient |
| **Preconditions** | None. |
| **Main success scenario** | 1. The patient types a search query (for example a doctor name, patient name, appointment type, triage level, referral reason, time slot, or status).<br>2. The system retrieves all appointments from the appointment repository.<br>3. For each appointment, the system calls its polymorphic `describe()` method (**R4**) and checks whether the description matches the query (case-insensitive).<br>4. The system displays the list of matching appointments with their status badges. |
| **Extensions** | **4a.** No appointment description matches the query: the system displays an empty list with the message `"No appointments match that search."`. |
| **Postconditions** | Nothing changes in the system state. |
