import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const FINANCIAL_START_DATE = "2026-07-12";
const today = new Date();

const currentDate = today.toLocaleDateString("tr-TR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
}).toUpperCase("tr-TR");
function Dashboard() {
    const [jobs, setJobs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
    useEffect(() => {
    const jobsRef = collection(db, "jobs");

    const unsubscribe = onSnapshot(
      jobsRef,
      (snapshot) => {
        const jobList = snapshot.docs.map((jobDocument) => ({
          id: jobDocument.id,
          ...jobDocument.data(),
        }));

        setJobs(jobList);
      },
      (error) => {
        console.error("Dashboard işleri alınamadı:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const paymentsRef = collection(db, "payments");

    const unsubscribe = onSnapshot(
      paymentsRef,
      (snapshot) => {
        const paymentList = snapshot.docs.map(
          (paymentDocument) => ({
            id: paymentDocument.id,
            ...paymentDocument.data(),
          })
        );

        setPayments(paymentList);
      },
      (error) => {
        console.error("Dashboard tahsilatları alınamadı:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const expensesRef = collection(db, "expenses");

    const unsubscribe = onSnapshot(
      expensesRef,
      (snapshot) => {
        const expenseList = snapshot.docs.map(
          (expenseDocument) => ({
            id: expenseDocument.id,
            ...expenseDocument.data(),
          })
        );

        setExpenses(expenseList);
      },
      (error) => {
        console.error("Dashboard giderleri alınamadı:", error);
      }
    );

    return () => unsubscribe();
  }, []);
    const totalTurnover = jobs
    .filter(
      (job) =>
        job.status === "completed" &&
        job.financialIncluded === true
    )
    .reduce(
      (total, job) => total + Number(job.price || 0),
      0
    );

  const totalPayments = payments
    .filter(
      (payment) => payment.financialIncluded === true
    )
    .reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

  const totalExpenses = expenses
    .filter(
      (expense) => expense.financialIncluded === true
    )
    .reduce(
      (total, expense) =>
        total + Number(expense.amount || 0),
      0
    );

  const remainingReceivable =
    totalTurnover - totalPayments;

  const netCash =
    totalPayments - totalExpenses;

  const activeJobs = jobs.filter(
    
    (job) =>
      job.status === "planned" &&
      job.jobDate >= FINANCIAL_START_DATE
  ).length;
  const todayString = new Date().toISOString().slice(0, 10);

const todayJobs = jobs.filter(
  (job) =>
    job.status === "planned" &&
    job.jobDate === todayString
).length;

  const formatMoney = (value) =>
    value.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " TL";
   const stats = [
    {
      title: "İŞ CİROSU",
      value: formatMoney(totalTurnover),
    },
    {
      title: "TAHSİLAT",
      value: formatMoney(totalPayments),
    },
    {
      title: "KALAN ALACAK",
      value: formatMoney(remainingReceivable),
    },
    {
      title: "GİDER",
      value: formatMoney(totalExpenses),
    },
    {
      title: "NET NAKİT",
      value: formatMoney(netCash),
    },
    {
      title: "AKTİF İŞ",
      value: String(activeJobs),
    },
   {
  title: "BUGÜNKÜ İŞ",
  value: String(todayJobs),
}, 
  ];
const upcomingJobs = jobs
  .filter(
    (job) =>
      job.status === "planned" &&
      job.jobDate >= new Date().toISOString().slice(0, 10)
  )
  .sort((a, b) => a.jobDate.localeCompare(b.jobDate))
  .slice(0, 5);
 return (
  <main className="page">
    <header className="topbar">
      <div>
        <h1>STUDIO AMISOS</h1>
        <span>YÖNETİM SİSTEMİ</span>
      </div>

      <div className="user-info">
        <strong>{currentDate}</strong>
        <span>OSMAN TAŞKIN</span>
      </div>
    </header>

    <section className="page-heading">
      <h2>ANA SAYFA</h2>
      <span>STUDIO AMISOS / ANA SAYFA</span>
    </section>

    <div className="financial-start">
      FİNANSAL BAŞLANGIÇ: 12.07.2026
    </div>

    <section className="stats-grid">
      {stats.map((stat) => (
        <div className="stat-card" key={stat.title}>
          <div className="stat-title">{stat.title}</div>
          <div className="stat-value">{stat.value}</div>
        </div>
      ))}
    </section>

    <section className="upcoming">
      <div className="section-title">
        YAKLAŞAN İŞLER
      </div>

      <div className="table-header">
        <span>TARİH</span>
        <span>MÜŞTERİ / ÇİFT</span>
        <span>CARİ</span>
        <span>HİZMET</span>
        <span>SAAT</span>
      </div>

      {upcomingJobs.length === 0 ? (
        <div className="table-row">
          <span>-</span>
          <span>Yaklaşan rezervasyon yok</span>
          <span>-</span>
          <span>-</span>
          <span>-</span>
        </div>
      ) : (
        upcomingJobs.map((job) => (
          <div className="table-row" key={job.id}>
            <span>
              {new Date(job.jobDate).toLocaleDateString("tr-TR")}
            </span>

            <span>{job.companyName}</span>

            <span>STUDIO AMISOS</span>

            <span>{job.serviceName}</span>

            <span>-</span>
          </div>
        ))
      )}
    </section>
  </main>
);
}

export default Dashboard;