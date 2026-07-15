import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  where,
  serverTimestamp,
  updateDoc,
  getDocs,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function Companies() {
  const [companies, setCompanies] = useState([]);
  const [companyJobs, setCompanyJobs] = useState([]);
  const [companyPayments, setCompanyPayments] = useState([]);
  const [categories, setCategories] = useState([]);


  const [companyName, setCompanyName] = useState("");
  const [category, setCategory] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");


// YENİ EKLENECEKLER
const [contactPerson, setContactPerson] = useState("");
const [whatsapp, setWhatsapp] = useState("");
const [instagram, setInstagram] = useState("");
const [email, setEmail] = useState("");
const [address, setAddress] = useState("");

const [editingCompany, setEditingCompany] = useState(null);
const [selectedCompany, setSelectedCompany] = useState(null);


  const [searchTerm, setSearchTerm] = useState("");
const [categoryFilter, setCategoryFilter] = useState("");
const [statusFilter, setStatusFilter] = useState("");
  
const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [firebaseError, setFirebaseError] = useState("");

 
  const filteredCompanies = companies.filter((company) => {
    const cleanSearchTerm = searchTerm
      .trim()
      .toLocaleLowerCase("tr-TR");

    const searchableText = [
      company.name,
      company.category,
      company.phone,
      company.note,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("tr-TR");

    const matchesSearch =
      !cleanSearchTerm ||
      searchableText.includes(cleanSearchTerm);

    const matchesCategory =
      !categoryFilter ||
      company.category === categoryFilter;

    const matchesStatus =
      !statusFilter ||
      company.status === statusFilter;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus
    );
  });

  useEffect(() => {
  const loadCategories = async () => {
    try {
      const snapshot = await getDocs(collection(db, "categories"));

      const list = snapshot.docs
        .map((doc) => doc.data().name)
        .sort((a, b) => a.localeCompare(b, "tr"));

      setCategories(list);
    } catch (error) {
      console.error("Kategori yüklenemedi:", error);
    }
  };

  loadCategories();
}, []);
  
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
        setFirebaseError("");
        setLoading(false);

        setSelectedCompany((currentCompany) => {
          if (!currentCompany) {
            return null;
          }

          return (
            companyList.find(
              (company) => company.id === currentCompany.id
            ) || null
          );
        });
      },
      (error) => {
        console.error("Firmalar alınamadı:", error);

        setFirebaseError(
          `OKUMA HATASI | Kod: ${error.code || "YOK"} | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );

        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);
    useEffect(() => {
    if (!selectedCompany) {
      setCompanyJobs([]);
      return;
    }

    const jobsRef = collection(db, "jobs");

    const jobsQuery = query(
      jobsRef,
      where("companyId", "==", selectedCompany.id)
    );

    const unsubscribe = onSnapshot(
      jobsQuery,
      (snapshot) => {
        const jobList = snapshot.docs.map((jobDocument) => ({
          id: jobDocument.id,
          ...jobDocument.data(),
        }));

        setCompanyJobs(jobList);
        setFirebaseError("");
      },
      (error) => {
        console.error("Firma işleri alınamadı:", error);

        setFirebaseError(
          `FİRMA İŞLERİ OKUMA HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, [selectedCompany]);
    useEffect(() => {
    if (!selectedCompany) {
      setCompanyPayments([]);
      return;
    }

    const paymentsRef = collection(db, "payments");

    const paymentsQuery = query(
      paymentsRef,
      where("companyId", "==", selectedCompany.id)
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

        setCompanyPayments(paymentList);
        setFirebaseError("");
      },
      (error) => {
        console.error("Firma tahsilatları alınamadı:", error);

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
  }, [selectedCompany]);
    const companyTurnover = companyJobs
    .filter(
      (job) =>
        job.status === "completed" &&
        job.financialIncluded === true
    )
    .reduce(
      (total, job) => total + Number(job.price || 0),
      0
    );
  const companyPaymentsTotal = companyPayments
    .filter(
      (payment) => payment.financialIncluded === true
    )
    .reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

  const companyRemaining =
    companyTurnover - companyPaymentsTotal;
const clearForm = () => {
  setCompanyName("");
  setCategory("");
  setPhone("");
  setNote("");

  setContactPerson("");
  setWhatsapp("");
  setInstagram("");
  setEmail("");
  setAddress("");

  setEditingCompany(null);
};
const saveCompany = async () => {
  const cleanCompanyName = companyName.trim();

  if (!cleanCompanyName || !category || saving) {
    return;
  }

  try {
    setSaving(true);
    setFirebaseError("");

    if (editingCompany) {
await updateDoc(
  doc(db, "companies", editingCompany.id),
  {
    name: cleanCompanyName,
    category,
    contactPerson: contactPerson.trim(),
    phone: phone.trim(),
    whatsapp: whatsapp.trim(),
    instagram: instagram.trim(),
    email: email.trim(),
    address: address.trim(),
    note: note.trim(),
    status: editingCompany.status || "active",
    updatedAt: serverTimestamp(),
  }
);
      } else {
       await addDoc(collection(db, "companies"), {
  name: cleanCompanyName,
  category,
  contactPerson: contactPerson.trim(),
  phone: phone.trim(),
  whatsapp: whatsapp.trim(),
  instagram: instagram.trim(),
  email: email.trim(),
  address: address.trim(),
  note: note.trim(),
  status: "active",
  createdAt: serverTimestamp(),
});
      }

      clearForm();
    } catch (error) {
      console.error("Firma kaydedilemedi:", error);

      setFirebaseError(
        `KAYIT HATASI | Kod: ${error.code || "YOK"} | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (company) => {
    setEditingCompany(company);

    setCompanyName(company.name || "");
setCategory(company.category || "");
setContactPerson(company.contactPerson || "");
setPhone(company.phone || "");
setNote(company.note || "");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };
  const toggleCompanyStatus = async (company) => {
    try {
      setFirebaseError("");

      const newStatus =
        company.status === "active"
          ? "passive"
          : "active";

      await updateDoc(
        doc(db, "companies", company.id),
        {
          status: newStatus,
          updatedAt: serverTimestamp(),
        }
      );
    } catch (error) {
      console.error(
        "Firma durumu değiştirilemedi:",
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

  const deleteCompany = async (company) => {
    const confirmation = window.confirm(
      `"${company.name}" firmasını silmek istediğinize emin misiniz?`
    );

    if (!confirmation) {
      return;
    }

    try {
      setDeletingId(company.id);
      setFirebaseError("");

      await deleteDoc(doc(db, "companies", company.id));

      if (editingCompany?.id === company.id) {
        clearForm();
      }

      if (selectedCompany?.id === company.id) {
        setSelectedCompany(null);
      }
    } catch (error) {
      console.error("Firma silinemedi:", error);

      setFirebaseError(
        `SİLME HATASI | Kod: ${error.code || "YOK"} | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setDeletingId("");
    }
  };

  if (selectedCompany) {
    return (
      <main className="page company-card-page">
        <section className="company-card-header">
          <div>
            <button
              type="button"
              className="company-back-button"
              onClick={() => setSelectedCompany(null)}
            >
              ← FİRMALARA DÖN
            </button>

            <h1>{selectedCompany.name}</h1>

            <span>
              STUDIO AMISOS / FİRMALAR / FİRMA KARTI
            </span>
          </div>

          <div className="company-card-status">
            <strong>
              {selectedCompany.status === "active"
                ? "AKTİF"
                : "PASİF"}
            </strong>

            <span>FİRMA DURUMU</span>
          </div>
        </section>

        <section className="company-card-grid">
          <div className="company-info-card">
            <span>FİRMA ADI</span>
            <strong>{selectedCompany.name || "-"}</strong>
          </div>

          <div className="company-info-card">
            <span>KATEGORİ</span>
            <strong>{selectedCompany.category || "-"}</strong>
          </div>

<div className="company-info-card">
  <span>YETKİLİ KİŞİ</span>
  <strong>{selectedCompany.contactPerson || "-"}</strong>
</div>

          <div className="company-info-card">
            <span>TELEFON</span>
            <strong>{selectedCompany.phone || "-"}</strong>
          </div>

          <div className="company-info-card">
            <span>AÇIKLAMA / NOT</span>
            <strong>{selectedCompany.note || "-"}</strong>
          </div>
        </section>

        <section className="company-card-finance">
          <div className="company-finance-title">
            CARİ DURUM
          </div>

          <div className="company-finance-grid">
            <div>
              <span>İŞ CİROSU</span>
              <strong>
  {companyTurnover.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}{" "}
  TL
</strong>
            </div>

            <div>
              <span>TAHSİLAT</span>
              <strong>
  {companyPaymentsTotal.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}{" "}
  TL
</strong>
            </div>

            <div>
              <span>KALAN ALACAK</span>
              <strong>
  {companyRemaining.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}{" "}
  TL
</strong>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="page companies-page">
      <section className="companies-header">
        <div>
          <h1>FİRMALAR</h1>
          <span>STUDIO AMISOS / FİRMALAR</span>
        </div>

        <div className="companies-count">
          <strong>{companies.length}</strong>
          <span>TOPLAM FİRMA</span>
        </div>
      </section>

      <section className="company-form">
        {editingCompany && (
          <div className="company-editing-title">
            FİRMA DÜZENLENİYOR: {editingCompany.name}
          </div>
        )}

       <div className="company-form-grid">
  <input
    type="text"
    value={companyName}
    onChange={(event) => setCompanyName(event.target.value)}
    placeholder="Firma Adı *"
    disabled={saving}
  />

  <select
    value={category}
    onChange={(event) => setCategory(event.target.value)}
    disabled={saving}
  >
    <option value="">Kategori Seçin *</option>

    {categories.map((categoryName) => (
      <option key={categoryName} value={categoryName}>
        {categoryName}
      </option>
    ))}
  </select>

  <input
    type="text"
    value={contactPerson}
    onChange={(event) => setContactPerson(event.target.value)}
    placeholder="Yetkili Kişi"
    disabled={saving}
  />

  <input
    type="text"
    value={phone}
    onChange={(event) => setPhone(event.target.value)}
    placeholder="Telefon"
    disabled={saving}
  />

  <input
    type="text"
    value={whatsapp}
    onChange={(event) => setWhatsapp(event.target.value)}
    placeholder="WhatsApp"
    disabled={saving}
  />

  <input
    type="text"
    value={instagram}
    onChange={(event) => setInstagram(event.target.value)}
    placeholder="Instagram"
    disabled={saving}
  />

  <input
    type="email"
    value={email}
    onChange={(event) => setEmail(event.target.value)}
    placeholder="E-posta"
    disabled={saving}
  />

  <input
    type="text"
    value={address}
    onChange={(event) => setAddress(event.target.value)}
    placeholder="Adres"
    disabled={saving}
  />

  <input
    type="text"
    value={note}
    onChange={(event) => setNote(event.target.value)}
    placeholder="Not"
    disabled={saving}
  />
</div>

        <div className="company-form-actions">
          <button
            type="button"
            className="company-add-button"
            onClick={saveCompany}
            disabled={
              saving ||
              !companyName.trim() ||
              !category
            }
          >
            {saving
              ? "KAYDEDİLİYOR..."
              : editingCompany
              ? "DEĞİŞİKLİKLERİ KAYDET"
              : "+ YENİ FİRMA"}
          </button>

          {editingCompany && (
            <button
              type="button"
              className="company-cancel-button"
              onClick={clearForm}
              disabled={saving}
            >
              İPTAL
            </button>
          )}
        </div>
      </section>

      {firebaseError && (
        <div className="firebase-error">
          {firebaseError}
        </div>
      )}
      <section className="companies-filters">
        <input
          type="text"
          value={searchTerm}
          onChange={(event) =>
            setSearchTerm(event.target.value)
          }
          placeholder="Firma ara..."
        />

        <select
          value={categoryFilter}
          onChange={(event) =>
            setCategoryFilter(event.target.value)
          }
        >
          <option value="">TÜM KATEGORİLER</option>

          {categories.map((categoryName) => (
            <option
              key={categoryName}
              value={categoryName}
            >
              {categoryName}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
        >
          <option value="">TÜM DURUMLAR</option>
          <option value="active">AKTİF</option>
          <option value="passive">PASİF</option>
        </select>
        {(searchTerm || categoryFilter || statusFilter) && (
  <button
    type="button"
    className="companies-filter-clear"
    onClick={() => {
      setSearchTerm("");
      setCategoryFilter("");
      setStatusFilter("");
    }}
  >
    TEMİZLE
  </button>
)}
      </section>
      {(searchTerm || categoryFilter || statusFilter) && (
        <div className="companies-filter-result">
          {filteredCompanies.length} FİRMA BULUNDU
        </div>
      )}
      <section className="companies-list"></section>
      <section className="companies-list">
        <div className="companies-table-header">
          <span>FİRMA ADI</span>
          <span>KATEGORİ</span>
          <span>TELEFON</span>
          <span>DURUM</span>
          <span>İŞLEM</span>
        </div>

        {loading && (
          <div className="companies-empty">
            Firmalar yükleniyor...
          </div>
        )}

        {!loading && companies.length === 0 && (
          <div className="companies-empty">
            Henüz firma kaydı yok.
          </div>
        )}

        {!loading &&
          companies.map((company) => (
            <div
              className="company-row"
              key={company.id}
            >
              <button
                type="button"
                className="company-name-button"
                onClick={() =>
                  setSelectedCompany(company)
                }
              >
                {company.name}
              </button>

              <span>{company.category || "-"}</span>

              <span>{company.phone || "-"}</span>

              <button
  type="button"
  className={`company-status ${
    company.status === "active" ? "active" : "passive"
  }`}
  onClick={() => toggleCompanyStatus(company)}
>
  {company.status === "active" ? "AKTİF" : "PASİF"}
</button>

              <div className="company-row-actions">
                <button
                  type="button"
                  className="company-edit-button"
                  onClick={() =>
                    startEditing(company)
                  }
                >
                  DÜZENLE
                </button>

                <button
                  type="button"
                  className="company-delete-button"
                  onClick={() =>
                    deleteCompany(company)
                  }
                  disabled={
                    deletingId === company.id
                  }
                >
                  {deletingId === company.id
                    ? "SİLİNİYOR..."
                    : "SİL"}
                </button>
              </div>
            </div>
          ))}
      </section>
    </main>
  );
}

export default Companies;