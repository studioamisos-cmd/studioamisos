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

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [cashboxTransactions, setCashboxTransactions] = useState([]);

  const [cashboxes, setCashboxes] = useState([]);
const [selectedCashboxId, setSelectedCashboxId] = useState("");

  const [expenseDate, setExpenseDate] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [firebaseError, setFirebaseError] = useState("");

  useEffect(() => {
    const expensesRef = collection(db, "expenses");

    const expensesQuery = query(
      expensesRef,
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      expensesQuery,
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
        console.error("Giderler alınamadı:", error);

        setFirebaseError(
          `GİDER OKUMA HATASI | Kod: ${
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
  const deleteExpense = async (expense) => {
    if (deletingId || saving) {
      return;
    }

    const confirmed = window.confirm(
      `${expense.description || "Bu gider"} kaydını silmek istiyor musun?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(expense.id);
      setFirebaseError("");

     const relatedCashboxTransactions =
  cashboxTransactions.filter(
    (transaction) =>
      transaction.sourceType === "expense" &&
      transaction.sourceId === expense.id
  );

const batch = writeBatch(db);

batch.delete(doc(db, "expenses", expense.id));

relatedCashboxTransactions.forEach((transaction) => {
  batch.delete(
    doc(db, "cashboxTransactions", transaction.id)
  );
});

await batch.commit();
    } catch (error) {
      console.error("Gider silinemedi:", error);

      setFirebaseError(
        `GİDER SİLME HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setDeletingId("");
    }
  };
  const saveExpense = async () => {
if (
  !expenseDate ||
  !category ||
  !description.trim() ||
  !amount ||
  !selectedCashboxId ||
  saving
) {
  return;
}

    const expenseAmount = Number(amount);

    if (expenseAmount <= 0) {
      setFirebaseError(
        "GİDER TUTARI HATALI | Gider tutarı 0 TL'den büyük olmalıdır."
      );

      return;
    }
    const selectedCashbox = cashboxes.find(
  (cashbox) => cashbox.id === selectedCashboxId
);

if (!selectedCashbox) {
  setFirebaseError("SEÇİLEN KASA BULUNAMADI");
  return;
}

    try {
      setSaving(true);
      setFirebaseError("");

    const batch = writeBatch(db);

const expenseRef = doc(
  collection(db, "expenses")
);

batch.set(expenseRef, {
  expenseDate,
  category,
  description: description.trim(),
  amount: expenseAmount,

  cashboxId: selectedCashbox.id,
  cashboxName: selectedCashbox.name,

  financialIncluded:
    expenseDate >= FINANCIAL_START_DATE,

  createdAt: serverTimestamp(),
});

const cashboxTransactionRef = doc(
  collection(db, "cashboxTransactions")
);

batch.set(cashboxTransactionRef, {
  cashboxId: selectedCashbox.id,
  cashboxName: selectedCashbox.name,

  transactionDate: expenseDate,

  transactionType: "expense_payment",
  transactionTypeLabel: "GİDER ÇIKIŞI",

  amount: expenseAmount,
  cashEffect: -1,

  sourceType: "expense",
  sourceId: expenseRef.id,

  expenseCategory: category,

  description: description.trim(),

  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

await batch.commit();

     setExpenseDate("");
setCategory("");
setDescription("");
setAmount("");
setSelectedCashboxId(""); 
    } catch (error) {
      console.error("Gider kaydedilemedi:", error);

      setFirebaseError(
        `GİDER KAYIT HATASI | Kod: ${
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
    <main className="page expenses-page">
      <section className="expenses-header">
        <div>
          <h1>GİDERLER</h1>
          <span>STUDIO AMISOS / GİDER GİRİŞ</span>
        </div>
      </section>

      <section className="expense-form">
        <div className="expense-form-grid">
          <input
            type="date"
            value={expenseDate}
            onChange={(event) =>
              setExpenseDate(event.target.value)
            }
            disabled={saving}
          />

          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value)
            }
            disabled={saving}
          >
            <option value="">Kategori seçin</option>
            <option value="equipment">EKİPMAN</option>
            <option value="transport">ULAŞIM</option>
            <option value="software">YAZILIM</option>
            <option value="advertising">REKLAM</option>
            <option value="printing">BASKI / ALBÜM</option>
            <option value="office">OFİS / STÜDYO</option>
            <option value="tax">VERGİ / RESMİ</option>
            <option value="other">DİĞER</option>
          </select>

          <input
            type="text"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            placeholder="Gider açıklaması"
            disabled={saving}
          />

          <input
            type="number"
            value={amount}
            onChange={(event) =>
              setAmount(event.target.value)
            }
            placeholder="Gider tutarı"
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

        <div className="expense-form-actions">
          <button
            type="button"
            className="expense-add-button"
            onClick={saveExpense}
            disabled={
  saving ||
  !expenseDate ||
  !category ||
  !description.trim() ||
  !amount ||
  !selectedCashboxId
}
          >
            {saving
              ? "KAYDEDİLİYOR..."
              : "+ GİDER KAYDET"}
          </button>
        </div>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}

      <section className="expenses-list">
        <div className="expenses-table-header">
          <span>TARİH</span>
          <span>KATEGORİ</span>
          <span>AÇIKLAMA</span>
          <span>TUTAR</span>
          <span>İŞLEM</span>
        </div>

        {expenses.length === 0 && (
          <div className="expenses-empty">
            Henüz gider kaydı yok.
          </div>
        )}

        {expenses.map((expense) => (
          <div
            className="expense-row"
            key={expense.id}
          >
            <span>{expense.expenseDate || "-"}</span>

            <span>
              {expense.category === "equipment"
                ? "EKİPMAN"
                : expense.category === "transport"
                ? "ULAŞIM"
                : expense.category === "software"
                ? "YAZILIM"
                : expense.category === "advertising"
                ? "REKLAM"
                : expense.category === "printing"
                ? "BASKI / ALBÜM"
                : expense.category === "office"
                ? "OFİS / STÜDYO"
                : expense.category === "tax"
                ? "VERGİ / RESMİ"
                : "DİĞER"}
            </span>

            <strong>{expense.description || "-"}</strong>

            <span>
              {Number(expense.amount || 0).toLocaleString(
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
  className="expense-delete-button"
  onClick={() => deleteExpense(expense)}
  disabled={deletingId === expense.id}
>
  {deletingId === expense.id
    ? "SİLİNİYOR..."
    : "SİL"}
</button>
          </div>
        ))}
      </section>
    </main>
  );
}

export default Expenses;