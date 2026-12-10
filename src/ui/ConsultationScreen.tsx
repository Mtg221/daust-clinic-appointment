import { useState } from "react";
import type { FormEvent } from "react";
import { clinic } from "../app";
import { CashPayment } from "../domain/CashPayment";
import { MobileMoneyPayment } from "../domain/MobileMoneyPayment";
import type { Payment } from "../domain/Payment";
import {
  CheckCircleIcon,
  ClipboardCheckIcon,
  DoctorAvatar,
  SmartphoneIcon,
  WalletIcon,
  XCircleIcon,
} from "./icons";

interface ConsultationScreenProps {
  onChange: () => void;
}

type PaymentMethod = "cash" | "mobile";

interface Feedback {
  ok: boolean;
  message: string;
}

const NOTE_TEMPLATES = [
  "Vitals normal. Prescribed rest and hydration.",
  "ECG reviewed. Follow-up in 2 weeks.",
  "Stabilized in triage. Observation completed.",
];

export function ConsultationScreen({ onChange }: ConsultationScreenProps) {
  const appointments = clinic.getAllAppointments();
  const patients = clinic.getPatients();

  // Complete Consultation form state
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(
    appointments[0]?.getId() ?? "",
  );
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [completeFeedback, setCompleteFeedback] = useState<Feedback | null>(null);

  // Pay Clinic Invoice form state
  const [selectedPatientId, setSelectedPatientId] = useState(
    patients[0]?.getId() ?? "",
  );
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [amountGiven, setAmountGiven] = useState("");
  const [provider, setProvider] = useState("Wave");
  const [reference, setReference] = useState("");
  const [paymentFeedback, setPaymentFeedback] = useState<Feedback | null>(null);

  function handleCompleteConsultation(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const result = clinic.completeConsultation(
      selectedAppointmentId,
      clinicalNotes,
    );
    if (result.ok) {
      setCompleteFeedback({
        ok: true,
        message: `Completed. Patient cost charged: ${result.patientCost.toLocaleString()} FCFA`,
      });
      setClinicalNotes("");
      onChange();
    } else {
      setCompleteFeedback({
        ok: false,
        message: result.reason,
      });
    }
  }

  function handlePayInvoice(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const amount = Number(paymentAmount);
    const payment: Payment =
      paymentMethod === "cash"
        ? new CashPayment(Number(amountGiven))
        : new MobileMoneyPayment(provider, reference);

    const result = clinic.payInvoice(selectedPatientId, amount, payment);
    if (result.ok) {
      setPaymentFeedback({
        ok: true,
        message: `Payment accepted — ${result.receipt}`,
      });
      setPaymentAmount("");
      setAmountGiven("");
      setReference("");
      onChange();
    } else {
      setPaymentFeedback({
        ok: false,
        message: result.reason,
      });
    }
  }

  return (
    <div className="screen-grid">
      <section className="card">
        <div className="card-header">
          <div className="card-title-group">
            <span className="card-icon">
              <ClipboardCheckIcon />
            </span>
            <h2>Complete Consultation</h2>
          </div>
          <span className="actor-pill">Doctor</span>
        </div>

        <form onSubmit={handleCompleteConsultation} className="form-stack">
          <label className="field">
            <span>Appointment</span>
            <select
              value={selectedAppointmentId}
              onChange={(e) => setSelectedAppointmentId(e.target.value)}
            >
              {appointments.map((appointment) => (
                <option key={appointment.getId()} value={appointment.getId()}>
                  {appointment.describe()}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Clinical Notes</span>
            <textarea
              rows={3}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Enter diagnosis, prescription, or follow-up notes..."
            />
            <div className="chip-row">
              {NOTE_TEMPLATES.map((template) => (
                <button
                  key={template}
                  type="button"
                  className="quick-chip"
                  onClick={() => setClinicalNotes(template)}
                >
                  {template}
                </button>
              ))}
            </div>
          </label>

          <button type="submit" className="btn-primary">
            <CheckCircleIcon className="icon-sm" />
            Complete Consultation
          </button>
        </form>

        {completeFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={
              completeFeedback.ok
                ? "banner banner-success"
                : "banner banner-error"
            }
          >
            {completeFeedback.ok ? <CheckCircleIcon /> : <XCircleIcon />}
            <span>{completeFeedback.message}</span>
          </div>
        )}

        <div className="sublist">
          <div className="sublist-head">
            <h3>Appointment Queue ({appointments.length})</h3>
            <span className="sublist-hint">Click any row to select</span>
          </div>
          <ul className="item-list">
            {appointments.map((appointment) => {
              const isSelected = appointment.getId() === selectedAppointmentId;
              return (
                <li
                  key={appointment.getId()}
                  className={
                    isSelected
                      ? "list-item selectable-row is-selected"
                      : "list-item selectable-row"
                  }
                  onClick={() => setSelectedAppointmentId(appointment.getId())}
                >
                  <div className="list-item-main">
                    <div className="person-cell">
                      <DoctorAvatar
                        doctorId={appointment.getDoctor().getId()}
                        name={appointment.getDoctor().getName()}
                        size="sm"
                      />
                      <span>{appointment.describe()}</span>
                    </div>
                    <span
                      className={`badge badge-${appointment.getStatus().toLowerCase()}`}
                    >
                      {appointment.getStatus()}
                    </span>
                  </div>
                  {appointment.getNotes() !== "" && (
                    <p className="notes-line">Notes: {appointment.getNotes()}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title-group">
            <span className="card-icon">
              <WalletIcon />
            </span>
            <h2>Pay Clinic Invoice</h2>
          </div>
          <span className="actor-pill">Receptionist</span>
        </div>

        <form onSubmit={handlePayInvoice} className="form-stack">
          <label className="field">
            <span>Patient</span>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
            >
              {patients.map((patient) => (
                <option key={patient.getId()} value={patient.getId()}>
                  [{patient.getId()}] {patient.describe()} — Unpaid:{" "}
                  {patient.getUnpaidBalance().toLocaleString()} FCFA
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Amount to Pay (FCFA)</span>
            <input
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="e.g. 10000"
            />
          </label>

          <div className="field">
            <span>Payment Method</span>
            <div className="segmented-control" role="radiogroup" aria-label="Payment Method">
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === "cash"}
                className={
                  paymentMethod === "cash" ? "segment-btn active" : "segment-btn"
                }
                onClick={() => setPaymentMethod("cash")}
              >
                <WalletIcon className="icon-sm" />
                Cash
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === "mobile"}
                className={
                  paymentMethod === "mobile"
                    ? "segment-btn active"
                    : "segment-btn"
                }
                onClick={() => setPaymentMethod("mobile")}
              >
                <SmartphoneIcon className="icon-sm" />
                Mobile Money
              </button>
            </div>
          </div>

          {paymentMethod === "cash" ? (
            <label className="field">
              <span>Amount Given (FCFA)</span>
              <input
                type="number"
                value={amountGiven}
                onChange={(e) => setAmountGiven(e.target.value)}
                placeholder="e.g. 15000"
              />
            </label>
          ) : (
            <div className="field-row-2">
              <label className="field">
                <span>Provider</span>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                >
                  <option value="Wave">Wave</option>
                  <option value="Orange Money">Orange Money</option>
                </select>
              </label>
              <label className="field">
                <span>Transaction Reference</span>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. WV-2026-8841"
                />
              </label>
            </div>
          )}

          <button type="submit" className="btn-primary">
            <WalletIcon className="icon-sm" />
            Pay Invoice
          </button>
        </form>

        {paymentFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={
              paymentFeedback.ok
                ? "banner banner-success"
                : "banner banner-error"
            }
          >
            {paymentFeedback.ok ? <CheckCircleIcon /> : <XCircleIcon />}
            <span>{paymentFeedback.message}</span>
          </div>
        )}

        <div className="sublist">
          <div className="sublist-head">
            <h3>Patient Balances</h3>
            <span className="sublist-hint">Click a patient to fill amount</span>
          </div>
          <ul className="item-list">
            {patients.map((patient) => {
              const owed = patient.getUnpaidBalance();
              const isSelected = patient.getId() === selectedPatientId;
              return (
                <li
                  key={patient.getId()}
                  className={
                    isSelected
                      ? "list-item selectable-row is-selected"
                      : "list-item selectable-row"
                  }
                  onClick={() => {
                    setSelectedPatientId(patient.getId());
                    if (owed > 0) {
                      setPaymentAmount(String(owed));
                    }
                  }}
                >
                  <div className="list-item-main">
                    <strong>
                      [{patient.getId()}] {patient.getName()}
                    </strong>
                    <span
                      className={
                        owed > 0
                          ? "balance-tag balance-tag-owed"
                          : "balance-tag balance-tag-clear"
                      }
                    >
                      {owed.toLocaleString()} FCFA
                    </span>
                  </div>
                  <span className="muted">{patient.describe()}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
