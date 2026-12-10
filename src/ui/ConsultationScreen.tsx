import { useState } from "react";
import type { FormEvent } from "react";
import { clinic } from "../app";
import { CashPayment } from "../domain/CashPayment";
import { MobileMoneyPayment } from "../domain/MobileMoneyPayment";
import type { Payment } from "../domain/Payment";

interface ConsultationScreenProps {
  onChange: () => void;
}

type PaymentMethod = "cash" | "mobile";

interface Feedback {
  ok: boolean;
  message: string;
}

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
        message: `Completed. Patient cost charged: ${result.patientCost} FCFA`,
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
          <h2>Complete Consultation</h2>
          <span className="pill">Doctor</span>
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
          </label>

          <button type="submit" className="btn-primary">
            Complete Consultation
          </button>
        </form>

        {completeFeedback && (
          <div
            className={
              completeFeedback.ok ? "banner banner-success" : "banner banner-error"
            }
          >
            {completeFeedback.message}
          </div>
        )}

        <div className="sublist">
          <h3>All Appointments ({appointments.length})</h3>
          <ul className="item-list">
            {appointments.map((appointment) => (
              <li key={appointment.getId()} className="list-item">
                <div className="list-item-main">
                  <span>{appointment.describe()}</span>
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
            ))}
          </ul>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Pay Clinic Invoice</h2>
          <span className="pill">Receptionist</span>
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
                  {patient.getUnpaidBalance()} FCFA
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

          <label className="field">
            <span>Payment Method</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            >
              <option value="cash">Cash</option>
              <option value="mobile">Mobile Money</option>
            </select>
          </label>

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
            <>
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
            </>
          )}

          <button type="submit" className="btn-primary">
            Pay Invoice
          </button>
        </form>

        {paymentFeedback && (
          <div
            className={
              paymentFeedback.ok ? "banner banner-success" : "banner banner-error"
            }
          >
            {paymentFeedback.message}
          </div>
        )}

        <div className="sublist">
          <h3>Patient Balances</h3>
          <ul className="item-list">
            {patients.map((patient) => (
              <li key={patient.getId()} className="list-item">
                <div className="list-item-main">
                  <strong>
                    [{patient.getId()}] {patient.getName()}
                  </strong>
                  <span className="balance-tag">
                    {patient.getUnpaidBalance()} FCFA
                  </span>
                </div>
                <span className="muted">{patient.describe()}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
