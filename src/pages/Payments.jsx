import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const FINANCIAL_START_DATE = "2026-07-12";

function Payments() {
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [payments, setPayments] = useState([]);

  const [cashboxes, setCashboxes] = useState([]);
const [selectedCashboxId, setSelectedCashboxId] = useState("");
const [cashboxTransactions, setCashboxTransactions] = useState([]);

  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [amount, setAmount] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [firebaseError, setFirebaseError] = useState("");

  useEffect(() => {
    const companiesRef = collection(db, "companies");

    const companiesQuery = query(
      companiesRef,
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      companiesQuery,
      (snapshot) => {
        const companyList = snapshot.docs.map((companyDocument) => ({
          id: companyDocument.id,
          ...companyDocument.data(),
        }));

        setCompanies(companyList);
      },
      (error) => {
        console.error("Firmalar alınamadı:", error);

        setFirebaseError(
          `FİRMA OKUMA HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const jobsRef = collection(db, "jobs");

    const jobsQuery = query(
      jobsRef,
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      jobsQuery,
      (snapshot) => {
        const jobList = snapshot.docs.map((jobDocument) => ({
          id: jobDocument.id,
          ...jobDocument.data(),
        }));

        setJobs(jobList);
      },
      (error) => {
        console.error("İşler alınamadı:", error);

        setFirebaseError(
          `İŞ OKUMA HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, []);
    useEffect(() => {
    const paymentsRef = collection(db, "payments");

    const paymentsQuery = query(
      paymentsRef,
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      paymentsQuery,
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
        console.error("Tahsilatlar alınamadı:", error);

        setFirebaseError(
          `TAHSİLAT OKUMA HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, []);
  useEffect(() => {
  const cashboxTransactionsQuery = query(
    collection(db, "cashboxTransactions"),
    orderBy("createdAt", "asc")
  );

  const unsubscribe = onSnapshot(
    cashboxTransactionsQuery,
    (snapshot) => {
      const transactionList = snapshot.docs.map(
        (transactionDoc) => ({
          id: transactionDoc.id,
          ...transactionDoc.data(),
        })
      );

      setCashboxTransactions(transactionList);
    },
    (error) => {
      console.error(
        "Kasa hareketleri alınamadı:",
        error
      );

      setFirebaseError(
        `KASA HAREKET HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    }
  );

  return () => unsubscribe();
}, []);
  const companyJobs = jobs.filter(
    (job) =>
      job.companyId === selectedCompanyId &&
      job.status !== "cancelled"
  );
    const selectedJob = jobs.find(
    (job) => job.id === selectedJobId
  );

  const selectedJobPayments = payments.filter(
    (payment) =>
      payment.jobId === selectedJobId &&
      payment.financialIncluded === true
  );

  const selectedJobPaidAmount = selectedJobPayments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  );

  const selectedJobPrice = Number(selectedJob?.price || 0);

  const selectedJobRemaining =
    selectedJobPrice - selectedJobPaidAmount;
  const deletePayment = async (payment) => {
    if (deletingId || saving) {
      return;
    }

    const confirmed = window.confirm(
      `${payment.companyName || "Bu firma"} tahsilat kaydını silmek istiyor musun?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(payment.id);
      setFirebaseError("");

     const relatedCashboxTransactions =
  cashboxTransactions.filter(
    (transaction) =>
      transaction.sourceType === "payment" &&
      transaction.sourceId === payment.id
  );

const batch = writeBatch(db);

batch.delete(doc(db, "payments", payment.id));

relatedCashboxTransactions.forEach((transaction) => {
  batch.delete(
    doc(db, "cashboxTransactions", transaction.id)
  );
});

await batch.commit();
    } catch (error) {
      console.error("Tahsilat silinemedi:", error);

      setFirebaseError(
        `TAHSİLAT SİLME HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setDeletingId("");
    }
  };
  useEffect(() => {
  const cashboxesQuery = query(
    collection(db, "cashboxes"),
    orderBy("createdAt", "asc")
  );

  const unsubscribe = onSnapshot(
    cashboxesQuery,
    (snapshot) => {
      const cashboxList = snapshot.docs
        .map((cashboxDoc) => ({
          id: cashboxDoc.id,
          ...cashboxDoc.data(),
        }))
        .filter(
          (cashbox) => cashbox.status === "active"
        );

      setCashboxes(cashboxList);
    },
    (error) => {
      console.error("Kasalar alınamadı:", error);

      setFirebaseError(
        `KASA HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    }
  );

  return () => unsubscribe();
}, []);
  const savePayment = async () => {
   if (
  !selectedCompanyId ||
  !selectedJobId ||
  !paymentDate ||
  !amount ||
  !selectedCashboxId ||
  saving
) {
  return;
} 
    const paymentAmount = Number(amount);

    if (
      paymentAmount <= 0 ||
      paymentAmount > selectedJobRemaining
    ) {
      setFirebaseError(
        `TAHSİLAT TUTARI HATALI | Bu iş için kalan alacak ${selectedJobRemaining.toLocaleString(
          "tr-TR",
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }
        )} TL`
      );

      return;
    }
    const selectedCompany = companies.find(
      (company) => company.id === selectedCompanyId
    );

    const selectedJob = jobs.find(
      (job) => job.id === selectedJobId
    );
    const selectedCashbox = cashboxes.find(
  (cashbox) => cashbox.id === selectedCashboxId
);

    if (
  !selectedCompany ||
  !selectedJob ||
  !selectedCashbox
) {
  return;
}

    try {
      setSaving(true);
      setFirebaseError("");

     const batch = writeBatch(db);

const paymentRef = doc(
  collection(db, "payments")
);

batch.set(paymentRef, {
  companyId: selectedCompany.id,
  companyName: selectedCompany.name,
  jobId: selectedJob.id,
  jobName: selectedJob.serviceName,
  paymentDate,
  amount: paymentAmount,
  cashboxId: selectedCashbox.id,
  cashboxName: selectedCashbox.name,
  financialIncluded:
    paymentDate >= FINANCIAL_START_DATE,
  createdAt: serverTimestamp(),
});

const cashboxTransactionRef = doc(
  collection(db, "cashboxTransactions")
);

batch.set(cashboxTransactionRef, {
  cashboxId: selectedCashbox.id,
  cashboxName: selectedCashbox.name,

  transactionDate: paymentDate,

  transactionType: "payment_collection",
  transactionTypeLabel: "TAHSİLAT GİRİŞİ",

  amount: paymentAmount,
  cashEffect: 1,

  sourceType: "payment",
  sourceId: paymentRef.id,

  companyId: selectedCompany.id,
  companyName: selectedCompany.name,

  jobId: selectedJob.id,
  jobName: selectedJob.serviceName,

  description: `TAHSİLAT - ${selectedCompany.name}`,

  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

await batch.commit();

      setSelectedCompanyId("");
setSelectedJobId("");
setPaymentDate("");
setAmount("");
setSelectedCashboxId("");
    } catch (error) {
      console.error("Tahsilat kaydedilemedi:", error);

      setFirebaseError(
        `TAHSİLAT KAYIT HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page payments-page">
      <section className="payments-header">
        <div>
          <h1>TAHSİLATLAR</h1>
          <span>STUDIO AMISOS / TAHSİLAT GİRİŞ</span>
        </div>
      </section>

      <section className="payment-form">
        <div className="payment-form-grid">
          <select
            value={selectedCompanyId}
            onChange={(event) => {
              setSelectedCompanyId(event.target.value);
              setSelectedJobId("");
            }}
            disabled={saving}
          >
            <option value="">Firma seçin</option>

            {companies.map((company) => (
              <option
                key={company.id}
                value={company.id}
              >
                {company.name}
              </option>
            ))}
          </select>

          <select
            value={selectedJobId}
            onChange={(event) =>
              setSelectedJobId(event.target.value)
            }
            disabled={saving || !selectedCompanyId}
          >
            <option value="">İş seçin</option>

            {companyJobs.map((job) => (
              <option
                key={job.id}
                value={job.id}
              >
                {job.serviceName} / {job.jobDate}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={paymentDate}
            onChange={(event) =>
              setPaymentDate(event.target.value)
            }
            disabled={saving}
          />

          <input
            type="number"
            value={amount}
            onChange={(event) =>
              setAmount(event.target.value)
            }
            placeholder="Tahsilat tutarı"
            min="0"
            disabled={saving}
          />

          <select
  value={selectedCashboxId}
  onChange={(event) =>
    setSelectedCashboxId(event.target.value)
  }
  disabled={saving}
>
  <option value="">Kasa seçin *</option>

  {cashboxes.map((cashbox) => (
    <option
      key={cashbox.id}
      value={cashbox.id}
    >
      {cashbox.name}
    </option>
  ))}
</select>
        </div>

        {selectedJob && (
          <div className="payment-job-summary">
            <div>
              <span>İŞ FİYATI</span>
              <strong>
                {selectedJobPrice.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                TL
              </strong>
            </div>

            <div>
              <span>TAHSİL EDİLEN</span>
              <strong>
                {selectedJobPaidAmount.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                TL
              </strong>
            </div>

            <div>
              <span>KALAN</span>
              <strong>
                {selectedJobRemaining.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                TL
              </strong>
            </div>
          </div>
        )}
        <div className="payment-form-actions">
          <button
            type="button"
            className="payment-add-button"
            onClick={savePayment}
           disabled={
  saving ||
  !selectedCompanyId ||
  !selectedJobId ||
  !paymentDate ||
  !amount ||
  !selectedCashboxId
}
          >
            {saving
              ? "KAYDEDİLİYOR..."
              : "+ TAHSİLAT KAYDET"}
          </button>
        </div>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}
            <section className="payments-list">
        <div className="payments-table-header">
          <span>FİRMA</span>
          <span>İŞ</span>
          <span>TAHSİLAT TARİHİ</span>
          <span>TUTAR</span>
          <span>İŞLEM</span>
        </div>

        {payments.length === 0 && (
          <div className="payments-empty">
            Henüz tahsilat kaydı yok.
          </div>
        )}

        {payments.map((payment) => (
          <div
            className="payment-row"
            key={payment.id}
          >
            <strong>{payment.companyName || "-"}</strong>

            <span>{payment.jobName || "-"}</span>

            <span>{payment.paymentDate || "-"}</span>

            <span>
              {Number(payment.amount || 0).toLocaleString(
                "tr-TR",
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}{" "}
              TL
            </span>
            <button
  type="button"
  className="payment-delete-button"
  onClick={() => deletePayment(payment)}
  disabled={deletingId === payment.id}
>
  {deletingId === payment.id
    ? "SİLİNİYOR..."
    : "SİL"}
</button>
          </div>
        ))}
      </section>
    </main>
  );
}

export default Payments;