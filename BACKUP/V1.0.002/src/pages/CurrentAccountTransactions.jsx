import { useEffect, useMemo, useState } from "react";

import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

const TRANSACTION_TYPES = [
    {
        value: "borrowed",
        label: "BORÇ ALINDI",
        balanceEffect: 1,
        cashEffect: 1,
    },
    {
        value: "debt_payment",
        label: "BORÇ ÖDENDİ",
        balanceEffect: -1,
        cashEffect: -1,
    },
    {
        value: "receivable",
        label: "CARİYE BORÇ VERİLDİ",
        balanceEffect: -1,
        cashEffect: -1,
    },
    {
        value: "receivable_collection",
        label: "CARİDEN TAHSİLAT",
        balanceEffect: 1,
        cashEffect: 1,
    },
];

function CurrentAccountTransactions() {
  const [accounts, setAccounts] = useState([]);
  const [cashboxes, setCashboxes] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [cashboxTransactions, setCashboxTransactions] = useState([]);
  const [deletingId, setDeletingId] = useState("");

  const [selectedAccountId, setSelectedAccountId] =
    useState("");

  const [transactionType, setTransactionType] =
    useState("");

  const [transactionDate, setTransactionDate] =
    useState("");

  const [transactionAmount, setTransactionAmount] =
    useState("");

  const [selectedCashboxId, setSelectedCashboxId] =
    useState("");

  const [transactionNote, setTransactionNote] =
    useState("");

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
      },
      (error) => {
        console.error("Cari hesaplar alınamadı:", error);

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
    const transactionsQuery = query(
      collection(db, "currentAccountTransactions"),
      orderBy("createdAt", "desc")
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
        console.error("Cari hareketler alınamadı:", error);

        setFirebaseError(
          `HAREKET HATASI | Kod: ${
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
  const selectedTransactionType = useMemo(
    () =>
      TRANSACTION_TYPES.find(
        (type) => type.value === transactionType
      ),
    [transactionType]
  );

  const requiresCashbox =
    selectedTransactionType?.cashEffect !== 0;

  const saveTransaction = async () => {
  const amount = Number(transactionAmount);

  if (
    !selectedAccountId ||
    !selectedTransactionType ||
    !transactionDate ||
    !amount ||
    amount <= 0 ||
    saving
  ) {
    return;
  }

  if (requiresCashbox && !selectedCashboxId) {
    alert("Bu hareket için kasa seçmelisiniz.");
    return;
  }

  const selectedAccount = accounts.find(
    (account) => account.id === selectedAccountId
  );

  if (!selectedAccount) {
    alert("Cari hesap bulunamadı.");
    return;
  }

  const selectedCashbox = cashboxes.find(
    (cashbox) => cashbox.id === selectedCashboxId
  );

  if (requiresCashbox && !selectedCashbox) {
    alert("Seçilen kasa bulunamadı.");
    return;
  }

  try {
    setSaving(true);
    setFirebaseError("");

    const batch = writeBatch(db);

    const currentAccountTransactionRef = doc(
      collection(db, "currentAccountTransactions")
    );

    batch.set(currentAccountTransactionRef, {
      accountId: selectedAccount.id,
      accountName: selectedAccount.name,

      transactionType: selectedTransactionType.value,
      transactionTypeLabel: selectedTransactionType.label,

      transactionDate,

      amount,

      balanceEffect: selectedTransactionType.balanceEffect,
      cashEffect: selectedTransactionType.cashEffect,

      cashboxId: selectedCashbox?.id || "",
      cashboxName: selectedCashbox?.name || "",

      note: transactionNote.trim(),

      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (
      requiresCashbox &&
      selectedCashbox &&
      selectedTransactionType.cashEffect !== 0
    ) {
      const cashboxTransactionRef = doc(
        collection(db, "cashboxTransactions")
      );

      batch.set(cashboxTransactionRef, {
        cashboxId: selectedCashbox.id,
        cashboxName: selectedCashbox.name,

        transactionDate,

        transactionType:
          selectedTransactionType.cashEffect > 0
            ? "current_account_collection"
            : "current_account_payment",

        transactionTypeLabel:
          selectedTransactionType.cashEffect > 0
            ? "CARİ KASA GİRİŞİ"
            : "CARİ KASA ÇIKIŞI",

        amount,

        cashEffect: selectedTransactionType.cashEffect,

        sourceType: "currentAccountTransaction",
        sourceId: currentAccountTransactionRef.id,

        accountId: selectedAccount.id,
        accountName: selectedAccount.name,

        description: `${selectedTransactionType.label} - ${selectedAccount.name}`,

        note: transactionNote.trim(),

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    setTransactionType("");
    setTransactionDate("");
    setTransactionAmount("");
    setSelectedCashboxId("");
    setTransactionNote("");
  } catch (error) {
    console.error("Cari hareket kaydedilemedi:", error);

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
const deleteTransaction = async (transaction) => {
  if (deletingId || saving) {
    return;
  }

  const confirmed = window.confirm(
    `${transaction.transactionTypeLabel || "Bu cari hareket"} kaydını silmek istiyor musun?`
  );

  if (!confirmed) {
    return;
  }

  try {
    setDeletingId(transaction.id);
    setFirebaseError("");

    const relatedCashboxTransactions =
      cashboxTransactions.filter(
        (cashboxTransaction) =>
          cashboxTransaction.sourceType ===
            "currentAccountTransaction" &&
          cashboxTransaction.sourceId === transaction.id
      );

    const batch = writeBatch(db);

    batch.delete(
      doc(
        db,
        "currentAccountTransactions",
        transaction.id
      )
    );

    relatedCashboxTransactions.forEach(
      (cashboxTransaction) => {
        batch.delete(
          doc(
            db,
            "cashboxTransactions",
            cashboxTransaction.id
          )
        );
      }
    );

    await batch.commit();
  } catch (error) {
    console.error(
      "Cari hareket silinemedi:",
      error
    );

    setFirebaseError(
      `CARİ HAREKET SİLME HATASI | Kod: ${
        error.code || "YOK"
      } | Mesaj: ${
        error.message || "Bilinmeyen hata"
      }`
    );
  } finally {
    setDeletingId("");
  }
};
  return (
    <main className="page current-transactions-page">
      <div className="current-transactions-header">
        <div>
          <h1>CARİ HAREKET FİŞİ</h1>

          <p>
            STUDIO AMISOS / CARİ HESAPLAR / HAREKET FİŞİ
          </p>
        </div>
      </div>

      <section className="current-transaction-form">
        <div className="current-transaction-form-grid">
          <select
            value={selectedAccountId}
            onChange={(event) =>
              setSelectedAccountId(event.target.value)
            }
            disabled={saving}
          >
            <option value="">Cari Hesap Seçin *</option>

            {accounts
              .filter(
                (account) => account.status === "active"
              )
              .map((account) => (
                <option
                  key={account.id}
                  value={account.id}
                >
                  {account.name}
                </option>
              ))}
          </select>

          <select
            value={transactionType}
            onChange={(event) => {
              setTransactionType(event.target.value);
              setSelectedCashboxId("");
            }}
            disabled={saving}
          >
            <option value="">Hareket Türü Seçin *</option>

            {TRANSACTION_TYPES.map((type) => (
              <option
                key={type.value}
                value={type.value}
              >
                {type.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={transactionDate}
            onChange={(event) =>
              setTransactionDate(event.target.value)
            }
            disabled={saving}
          />

          <input
            type="number"
            value={transactionAmount}
            onChange={(event) =>
              setTransactionAmount(event.target.value)
            }
            placeholder="Tutar *"
            min="0"
            disabled={saving}
          />

          <select
            value={selectedCashboxId}
            onChange={(event) =>
              setSelectedCashboxId(event.target.value)
            }
            disabled={
              saving || !requiresCashbox
            }
          >
            <option value="">
              {requiresCashbox
                ? "Kasa Seçin *"
                : "Kasa Hareketi Yok"}
            </option>

            {cashboxes
              .filter(
                (cashbox) => cashbox.status === "active"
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
            type="text"
            value={transactionNote}
            onChange={(event) =>
              setTransactionNote(event.target.value)
            }
            placeholder="Açıklama / Not"
            disabled={saving}
          />
        </div>

        <button
          type="button"
          className="current-transaction-add-button"
          onClick={saveTransaction}
          disabled={
            saving ||
            !selectedAccountId ||
            !transactionType ||
            !transactionDate ||
            !transactionAmount ||
            (requiresCashbox && !selectedCashboxId)
          }
        >
          {saving
            ? "KAYDEDİLİYOR..."
            : "+ CARİ HAREKET KAYDET"}
        </button>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}

      <section className="current-transaction-list">
        <div className="current-transaction-table">
          <div className="current-transaction-table-header">
            <span>CARİ HESAP</span>
            <span>TARİH</span>
            <span>HAREKET</span>
            <span>KASA</span>
            <span>TUTAR</span>
            <span>İŞLEM</span>
          </div>

          {transactions.length === 0 ? (
            <div className="current-transaction-empty">
              HENÜZ CARİ HAREKET YOK
            </div>
          ) : (
            transactions.map((transaction) => (
              <div
                className="current-transaction-table-row"
                key={transaction.id}
              >
                <strong>
                  {transaction.accountName}
                </strong>

                <span>
                  {transaction.transactionDate}
                </span>

                <span>
                  {transaction.transactionTypeLabel}
                </span>

                <span>
                  {transaction.cashboxName || "-"}
                </span>

                <span>
                  {Number(
                    transaction.amount || 0
                  ).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  TL
                </span>
                <button
  type="button"
  className="current-transaction-delete-button"
  onClick={() => deleteTransaction(transaction)}
  disabled={deletingId === transaction.id}
>
  {deletingId === transaction.id
    ? "SİLİNİYOR..."
    : "SİL"}
</button>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

export default CurrentAccountTransactions;