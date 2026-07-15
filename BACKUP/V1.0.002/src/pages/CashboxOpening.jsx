import { useEffect, useState } from "react";

import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/firebase";
const FINANCIAL_START_DATE = "2026-07-12";


function CashboxOpening() {
  const [cashboxes, setCashboxes] = useState([]);
  const [openingEntries, setOpeningEntries] = useState([]);

  const [selectedCashboxId, setSelectedCashboxId] =
    useState("");

  const [openingDate, setOpeningDate] = useState(
    FINANCIAL_START_DATE
  );

  const [openingAmount, setOpeningAmount] = useState("");
  const [openingNote, setOpeningNote] = useState("");

  const [saving, setSaving] = useState(false);
  const [firebaseError, setFirebaseError] = useState("");

  useEffect(() => {
    const cashboxesQuery = query(
      collection(db, "cashboxes"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(
      cashboxesQuery,
      (snapshot) => {
        const cashboxList = snapshot.docs.map(
          (cashboxDoc) => ({
            id: cashboxDoc.id,
            ...cashboxDoc.data(),
          })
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

  useEffect(() => {
    const openingQuery = query(
      collection(db, "cashboxTransactions"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      openingQuery,
      (snapshot) => {
        const openingList = snapshot.docs
          .map((transactionDoc) => ({
            id: transactionDoc.id,
            ...transactionDoc.data(),
          }))
          .filter(
            (transaction) =>
              transaction.type === "opening"
          );

        setOpeningEntries(openingList);
        setFirebaseError("");
      },
      (error) => {
        console.error(
          "Kasa açılış fişleri alınamadı:",
          error
        );

        setFirebaseError(
          `FİŞ HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const saveOpeningEntry = async () => {
    if (saving) {
      return;
    }

    if (
      !selectedCashboxId ||
      !openingDate ||
      !openingAmount
    ) {
      alert("Lütfen zorunlu alanları doldurun.");
      return;
    }

   

    const amount = Number(openingAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Açılış tutarı 0'dan büyük olmalıdır.");
      return;
    }

    const selectedCashbox = cashboxes.find(
      (cashbox) =>
        cashbox.id === selectedCashboxId
    );

    if (!selectedCashbox) {
      alert("Seçilen kasa bulunamadı.");
      return;
    }

    const cashboxHasOpeningEntry = openingEntries.some(
      (entry) =>
        entry.cashboxId === selectedCashboxId
    );

    if (cashboxHasOpeningEntry) {
      alert(
        "Bu kasa için daha önce açılış fişi girilmiş."
      );

      return;
    }

    try {
      setSaving(true);
      setFirebaseError("");

      await addDoc(
        collection(db, "cashboxTransactions"),
        {
          type: "opening",
          direction: "in",
          cashboxId: selectedCashbox.id,
          cashboxName: selectedCashbox.name,
          transactionDate: openingDate,
          amount,
          note: openingNote.trim(),
          financialIncluded: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      setSelectedCashboxId("");
      setOpeningDate(FINANCIAL_START_DATE);
      setOpeningAmount("");
      setOpeningNote("");
    } catch (error) {
      console.error(
        "Kasa açılış fişi kaydedilemedi:",
        error
      );

      setFirebaseError(
        `KAYIT HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const totalOpeningAmount = openingEntries.reduce(
    (total, entry) =>
      total + Number(entry.amount || 0),
    0
  );

  return (
    <main className="page cashbox-opening-page">
      <div className="cashbox-opening-header">
        <div>
          <h1>KASA AÇILIŞ FİŞİ</h1>
          <p>
            STUDIO AMISOS / KASALAR / AÇILIŞ FİŞİ
          </p>
        </div>

        <div className="cashbox-opening-stat">
          <strong>
            {formatMoney(totalOpeningAmount)} TL
          </strong>

          <span>TOPLAM AÇILIŞ</span>
        </div>
      </div>

      <section className="cashbox-opening-form">
        <div className="cashbox-opening-form-grid">
          <select
            value={selectedCashboxId}
            onChange={(event) =>
              setSelectedCashboxId(event.target.value)
            }
            disabled={saving}
          >
            <option value="">Kasa Seçin *</option>

            {cashboxes
              .filter(
                (cashbox) =>
                  cashbox.status === "active"
              )
              .map((cashbox) => (
                <option
                  key={cashbox.id}
                  value={cashbox.id}
                >
                  {cashbox.name}
                </option>
              ))}
          </select>

          <input
            type="date"
            value={openingDate}
            onChange={(event) =>
              setOpeningDate(event.target.value)
            }
            
            disabled={saving}
            title="Fiş Tarihi"
          />

          <input
            type="number"
            value={openingAmount}
            onChange={(event) =>
              setOpeningAmount(event.target.value)
            }
            placeholder="Açılış Tutarı *"
            min="0"
            disabled={saving}
          />

          <input
            type="text"
            value={openingNote}
            onChange={(event) =>
              setOpeningNote(event.target.value)
            }
            placeholder="Açıklama / Not"
            disabled={saving}
          />
        </div>

        <button
          type="button"
          className="cashbox-opening-add-button"
          onClick={saveOpeningEntry}
          disabled={saving}
        >
          {saving
            ? "KAYDEDİLİYOR..."
            : "+ KASA AÇILIŞ FİŞİ"}
        </button>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}

      <section className="cashbox-opening-list">
        <div className="cashbox-opening-table">
          <div className="cashbox-opening-table-header">
            <span>KASA</span>
            <span>TARİH</span>
            <span>TUTAR</span>
            <span>AÇIKLAMA</span>
          </div>

          {openingEntries.length === 0 ? (
            <div className="cashbox-opening-empty">
              HENÜZ KASA AÇILIŞ FİŞİ YOK
            </div>
          ) : (
            openingEntries.map((entry) => (
              <div
                className="cashbox-opening-table-row"
                key={entry.id}
              >
                <strong>{entry.cashboxName}</strong>

                <span>{entry.transactionDate}</span>

                <span>
                  {formatMoney(entry.amount)} TL
                </span>

                <span>{entry.note || "-"}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default CashboxOpening;