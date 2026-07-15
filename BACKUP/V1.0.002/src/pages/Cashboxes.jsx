import { useEffect, useState } from "react";

import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function Cashboxes({ setActivePage }) {
  const [cashboxes, setCashboxes] = useState([]);
  const [cashboxTransactions, setCashboxTransactions] = useState([]);
  const [cashboxName, setCashboxName] = useState("");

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
        setFirebaseError("");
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

  const saveCashbox = async () => {
    const cleanCashboxName = cashboxName.trim();

    if (!cleanCashboxName || saving) {
      return;
    }

    const cashboxExists = cashboxes.some(
      (cashbox) =>
        cashbox.name?.trim().toLocaleLowerCase("tr-TR") ===
        cleanCashboxName.toLocaleLowerCase("tr-TR")
    );

    if (cashboxExists) {
      alert("Bu isimde bir kasa zaten var.");
      return;
    }

    try {
      setSaving(true);
      setFirebaseError("");

      await addDoc(collection(db, "cashboxes"), {
        name: cleanCashboxName,
        status: "active",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCashboxName("");
    } catch (error) {
      console.error("Kasa kaydedilemedi:", error);

      setFirebaseError(
        `KAYIT HATASI | Kod: ${error.code || "YOK"} | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleCashboxStatus = async (cashbox) => {
    try {
      setFirebaseError("");

      const newStatus =
        cashbox.status === "active" ? "passive" : "active";

      await updateDoc(doc(db, "cashboxes", cashbox.id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Kasa durumu değiştirilemedi:", error);

      setFirebaseError(
        `DURUM HATASI | Kod: ${error.code || "YOK"} | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    }
  };

  const activeCashboxCount = cashboxes.filter(
    (cashbox) => cashbox.status === "active"
  ).length;
  const getCashboxBalance = (cashboxId) => {
  return cashboxTransactions
    .filter(
      (transaction) =>
        transaction.cashboxId === cashboxId
    )
    .reduce(
      (total, transaction) =>
        total +
        Number(transaction.amount || 0) *
          Number(transaction.cashEffect || 0),
      0
    );
};

  return (
    <main className="page cashboxes-page">
      <div className="cashboxes-header">
        <div>
          <h1>KASALAR</h1>
          <p>STUDIO AMISOS / KASALAR</p>
        </div>

        <div className="cashboxes-header-actions">
  <button
    type="button"
    className="cashbox-opening-button"
    onClick={() =>
      setActivePage("KASA AÇILIŞ FİŞİ")
    }
  >
    KASA AÇILIŞ FİŞİ
  </button>

  <div className="cashboxes-stat">
    <strong>{activeCashboxCount}</strong>
    <span>AKTİF KASA</span>
  </div>
</div>
      </div>

      <section className="cashbox-form">
        <div className="cashbox-form-grid">
          <input
            type="text"
            value={cashboxName}
            onChange={(event) =>
              setCashboxName(event.target.value)
            }
            placeholder="Kasa Adı"
            disabled={saving}
          />
        </div>

        <button
          type="button"
          className="cashbox-add-button"
          onClick={saveCashbox}
          disabled={saving || !cashboxName.trim()}
        >
          {saving ? "KAYDEDİLİYOR..." : "+ YENİ KASA"}
        </button>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}

      <section className="cashbox-list">
        <div className="cashbox-table">
         <div className="cashbox-table-header">
  <span>KASA ADI</span>
  <span>BAKİYE</span>
  <span>DURUM</span>
  <span>İŞLEM</span>
</div> 

          {cashboxes.length === 0 ? (
            <div className="cashbox-empty">
              HENÜZ KASA AÇILMADI
            </div>
          ) : (
            cashboxes.map((cashbox) => (
              <div
                className="cashbox-table-row"
                key={cashbox.id}
              >
                <strong>{cashbox.name}</strong>
               <strong>
  {getCashboxBalance(cashbox.id).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}{" "}
  TL
</strong> 

                <button
                  type="button"
                  className={`cashbox-status-button ${
                    cashbox.status === "active"
                      ? "active"
                      : "passive"
                  }`}
                  onClick={() =>
                    toggleCashboxStatus(cashbox)
                  }
                >
                  {cashbox.status === "active"
                    ? "AKTİF"
                    : "PASİF"}
                </button>

                <span>-</span>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default Cashboxes;