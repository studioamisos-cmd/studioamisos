import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const FINANCIAL_START_DATE = "2026-07-12";

function Reports() {
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [cashboxes, setCashboxes] = useState([]);
  const [cashboxTransactions, setCashboxTransactions] =
    useState([]);

  useEffect(() => {
    const unsubscribePayments = onSnapshot(
      collection(db, "payments"),
      (snapshot) => {
        setPayments(
          snapshot.docs.map((paymentDoc) => ({
            id: paymentDoc.id,
            ...paymentDoc.data(),
          }))
        );
      }
    );

    const unsubscribeExpenses = onSnapshot(
      collection(db, "expenses"),
      (snapshot) => {
        setExpenses(
          snapshot.docs.map((expenseDoc) => ({
            id: expenseDoc.id,
            ...expenseDoc.data(),
          }))
        );
      }
    );

    const unsubscribeCashboxes = onSnapshot(
      collection(db, "cashboxes"),
      (snapshot) => {
        setCashboxes(
          snapshot.docs.map((cashboxDoc) => ({
            id: cashboxDoc.id,
            ...cashboxDoc.data(),
          }))
        );
      }
    );

    const unsubscribeCashboxTransactions = onSnapshot(
      collection(db, "cashboxTransactions"),
      (snapshot) => {
        setCashboxTransactions(
          snapshot.docs.map((transactionDoc) => ({
            id: transactionDoc.id,
            ...transactionDoc.data(),
          }))
        );
      }
    );

    return () => {
      unsubscribePayments();
      unsubscribeExpenses();
      unsubscribeCashboxes();
      unsubscribeCashboxTransactions();
    };
  }, []);

  const financialPayments = payments.filter(
    (payment) =>
      payment.financialIncluded === true &&
      payment.paymentDate >= FINANCIAL_START_DATE
  );

  const financialExpenses = expenses.filter(
    (expense) =>
      expense.financialIncluded === true &&
      expense.expenseDate >= FINANCIAL_START_DATE
  );

  const totalPayments = financialPayments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  );

  const totalExpenses = financialExpenses.reduce(
    (total, expense) =>
      total + Number(expense.amount || 0),
    0
  );

  const netCashFlow = totalPayments - totalExpenses;

 const totalCashboxBalance = cashboxTransactions.reduce(
  (total, transaction) =>
    total +
    Number(transaction.amount || 0) *
      Number(transaction.cashEffect || 0),
  0
);

const totalCashIn = cashboxTransactions
  .filter((transaction) => transaction.cashEffect === 1)
  .reduce(
    (total, transaction) =>
      total + Number(transaction.amount || 0),
    0
  );

const totalCashOut = cashboxTransactions
  .filter((transaction) => transaction.cashEffect === -1)
  .reduce(
    (total, transaction) =>
      total + Number(transaction.amount || 0),
    0
  ); 
  const cashboxBalances = cashboxes.map((cashbox) => {
    const balance = cashboxTransactions
      .filter(
        (transaction) =>
          transaction.cashboxId === cashbox.id
      )
      .reduce(
        (total, transaction) =>
          total +
          Number(transaction.amount || 0) *
            Number(transaction.cashEffect || 0),
        0
      );

    return {
      ...cashbox,
      balance,
    };
  });
  return (
    <main className="page reports-page">
      <section className="reports-header">
        <div>
          <h1>RAPORLAR</h1>
          <span>
            STUDIO AMISOS / FİNANSAL RAPORLAR
          </span>
        </div>
      </section>

      <section className="reports-summary">
        <div className="report-card">
          <span>TOPLAM TAHSİLAT</span>

          <strong>
            {totalPayments.toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            TL
          </strong>
        </div>

        <div className="report-card">
          <span>TOPLAM GİDER</span>

          <strong>
            {totalExpenses.toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            TL
          </strong>
        </div>

        <div className="report-card">
          <span>NET NAKİT AKIŞI</span>

          <strong>
            {netCashFlow.toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            TL
          </strong>
        </div>

        <div className="report-card">
          <span>TOPLAM KASA BAKİYESİ</span>

          <strong>
            {totalCashboxBalance.toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{" "}
            TL
          </strong>
        </div>
      </section>
            <section className="reports-cashboxes">
        <div className="reports-section-title">
          <h2>KASA BAKİYELERİ</h2>
          <span>STUDIO AMISOS / AKTİF KASALAR</span>
        </div>

        <div className="reports-cashbox-grid">
          {cashboxBalances.map((cashbox) => (
            <div
              className="report-cashbox-card"
              key={cashbox.id}
            >
              <span>{cashbox.name}</span>

              <strong>
                {cashbox.balance.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                TL
              </strong>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Reports;