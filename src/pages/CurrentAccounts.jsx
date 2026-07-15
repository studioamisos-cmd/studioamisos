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

const ACCOUNT_TYPES = [
  "BORÇ VEREN",
  "ÇEKİM EKİBİ",
  "TEDARİKÇİ",
  "DİĞER",
];

function CurrentAccounts({ setActivePage }) {
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");

  const [saving, setSaving] = useState(false);
  const [firebaseError, setFirebaseError] = useState("");

  useEffect(() => {
    const accountsQuery = query(
      collection(db, "currentAccounts"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(
      accountsQuery,
      (snapshot) => {
        const accountList = snapshot.docs.map(
          (accountDoc) => ({
            id: accountDoc.id,
            ...accountDoc.data(),
          })
        );

        setAccounts(accountList);
        setFirebaseError("");
      },
      (error) => {
        console.error(
          "Cari hesaplar alınamadı:",
          error
        );

        setFirebaseError(
          `CARİ HATASI | Kod: ${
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
    const transactionsQuery = query(
      collection(db, "currentAccountTransactions"),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(
      transactionsQuery,
      (snapshot) => {
        const transactionList = snapshot.docs.map(
          (transactionDoc) => ({
            id: transactionDoc.id,
            ...transactionDoc.data(),
          })
        );

        setTransactions(transactionList);
      },
      (error) => {
        console.error(
          "Cari hareketler alınamadı:",
          error
        );

        setFirebaseError(
          `CARİ HAREKET HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const saveAccount = async () => {
    const cleanAccountName = accountName.trim();

    if (
      !cleanAccountName ||
      !accountType ||
      saving
    ) {
      return;
    }

    const accountExists = accounts.some(
      (account) =>
        account.name
          ?.trim()
          .toLocaleLowerCase("tr-TR") ===
        cleanAccountName.toLocaleLowerCase("tr-TR")
    );

    if (accountExists) {
      alert("Bu isimde bir cari hesap zaten var.");
      return;
    }

    try {
      setSaving(true);
      setFirebaseError("");

      await addDoc(
        collection(db, "currentAccounts"),
        {
          name: cleanAccountName,
          type: accountType,
          phone: phone.trim(),
          note: note.trim(),
          status: "active",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );

      setAccountName("");
      setAccountType("");
      setPhone("");
      setNote("");
    } catch (error) {
      console.error(
        "Cari hesap kaydedilemedi:",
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

  const toggleAccountStatus = async (account) => {
    try {
      setFirebaseError("");

      const newStatus =
        account.status === "active"
          ? "passive"
          : "active";

      await updateDoc(
        doc(db, "currentAccounts", account.id),
        {
          status: newStatus,
          updatedAt: serverTimestamp(),
        }
      );
    } catch (error) {
      console.error(
        "Cari durumu değiştirilemedi:",
        error
      );

      setFirebaseError(
        `DURUM HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    }
  };

  const activeAccountCount = accounts.filter(
    (account) => account.status === "active"
  ).length;
  const getAccountBalance = (accountId) => {
  return transactions
    .filter(
      (transaction) =>
        transaction.accountId === accountId
    )
    .reduce(
      (total, transaction) =>
        total +
        Number(transaction.amount || 0) *
          Number(transaction.balanceEffect || 0),
      0
    );
};

  return (
    <main className="page current-accounts-page">
      <div className="current-accounts-header">
        <div>
          <h1>CARİ HESAPLAR</h1>
          <p>STUDIO AMISOS / CARİ HESAPLAR</p>
        </div>

       <div className="current-accounts-header-actions">
  <button
    type="button"
    className="current-account-transaction-button"
    onClick={() =>
      setActivePage("CARİ HAREKET FİŞİ")
    }
  >
    CARİ HAREKET FİŞİ
  </button>

  <div className="current-accounts-stat">
    <strong>{activeAccountCount}</strong>
    <span>AKTİF CARİ</span>
  </div>
</div>
      </div>

      <section className="current-account-form">
        <div className="current-account-form-grid">
          <input
            type="text"
            value={accountName}
            onChange={(event) =>
              setAccountName(event.target.value)
            }
            placeholder="Cari Hesap Adı *"
            disabled={saving}
          />

          <select
            value={accountType}
            onChange={(event) =>
              setAccountType(event.target.value)
            }
            disabled={saving}
          >
            <option value="">Cari Türü Seçin *</option>

            {ACCOUNT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={phone}
            onChange={(event) =>
              setPhone(event.target.value)
            }
            placeholder="Telefon"
            disabled={saving}
          />

          <input
            type="text"
            value={note}
            onChange={(event) =>
              setNote(event.target.value)
            }
            placeholder="Açıklama / Not"
            disabled={saving}
          />
        </div>

        <button
          type="button"
          className="current-account-add-button"
          onClick={saveAccount}
          disabled={
            saving ||
            !accountName.trim() ||
            !accountType
          }
        >
          {saving
            ? "KAYDEDİLİYOR..."
            : "+ YENİ CARİ HESAP"}
        </button>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}

      <section className="current-account-list">
        <div className="current-account-table">
          <div className="current-account-table-header">
  <span>CARİ HESAP</span>
  <span>TÜR</span>
  <span>TELEFON</span>
  <span>BAKİYE</span>
  <span>DURUM</span>
</div>

          {accounts.length === 0 ? (
            <div className="current-account-empty">
              HENÜZ CARİ HESAP AÇILMADI
            </div>
          ) : (
            accounts.map((account) => (
              <div
                className="current-account-table-row"
                key={account.id}
              >
                <strong>{account.name}</strong>

                <span>{account.type}</span>

                <span>{account.phone || "-"}</span>
                <strong>
  {getAccountBalance(account.id).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}{" "}
  TL
</strong>

                <button
                  type="button"
                  className={`current-account-status-button ${
                    account.status === "active"
                      ? "active"
                      : "passive"
                  }`}
                  onClick={() =>
                    toggleAccountStatus(account)
                  }
                >
                  {account.status === "active"
                    ? "AKTİF"
                    : "PASİF"}
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default CurrentAccounts;