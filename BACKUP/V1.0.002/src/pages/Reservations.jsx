import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
    deleteDoc,
  doc,
  updateDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function Reservations({ selectedReservation }) {
  const [companies, setCompanies] = useState([]);
  const [reservations, setReservations] = useState([]);

  const [selectedCompanyId, setSelectedCompanyId] = useState("");
const [customerName, setCustomerName] = useState("");
const [customerPhone, setCustomerPhone] = useState("");
const [jobDate, setJobDate] = useState(
  new Date().toLocaleDateString("en-CA")
);
const [jobTime, setJobTime] = useState("");
const [shootLocation, setShootLocation] = useState("");
const [jobCategory, setJobCategory] = useState("");
const [serviceName, setServiceName] = useState("");
const [jobPrice, setJobPrice] = useState("");
const [deliveryDate, setDeliveryDate] = useState("");
const [reservationNote, setReservationNote] = useState("");
const [jobStatus, setJobStatus] = useState("planned");

  const [saving, setSaving] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);
  const [deletingId, setDeletingId] = useState("");
  const [firebaseError, setFirebaseError] = useState("");
  const serviceCategories = {
  Düğün: [
    "Gündüz Paketi",
    "Gün Batımı",
    "Wedding Story",
    "Dış Çekim",
    "Kına",
    "Nişan",
    "Nikah",
    "Söz / İsteme",
  ],

  Salon: [
    "Salon Kamera",
    "Salon Fotoğraf",
    "Salon Kamera + Fotoğraf",
  ],

  Firma: [
    "Tanıtım Filmi",
    "Röportaj",
    "Sosyal Medya",
    "Podcast",
    "Ürün Çekimi",
    "Drone Çekimi",
    "Fabrika Çekimi",
    "Kurumsal Fotoğraf",
  ],

  Stüdyo: [
    "Vesikalık",
    "Biyometrik",
    "Portre",
    "Aile Çekimi",
  ],

  Organizasyon: [
    "Doğum Günü",
    "Mezuniyet",
    "Özel Organizasyon",
  ],

  Etkinlik: [
    "Konser",
    "Festival",
    "Tiyatro",
    "Etkinlik Kamera",
    "Etkinlik Fotoğraf",
    "Etkinlik Kamera + Fotoğraf",
  ],

  Diğer: [
    "Diğer",
  ],
};
 useEffect(() => {
  if (!selectedReservation) return;

  setEditingReservation(selectedReservation);
  setSelectedCompanyId(selectedReservation.companyId || "");
  setJobDate(selectedReservation.jobDate || "");
  setServiceName(selectedReservation.serviceName || "");
  setJobPrice(String(selectedReservation.price || ""));
  setJobStatus(selectedReservation.status || "planned");

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}, [selectedReservation]);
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
        const reservationList = snapshot.docs.map((jobDocument) => ({
          id: jobDocument.id,
          ...jobDocument.data(),
        }));

        setReservations(reservationList);
      },
      (error) => {
        console.error("Rezervasyonlar alınamadı:", error);

        setFirebaseError(
          `REZERVASYON OKUMA HATASI | Kod: ${
            error.code || "YOK"
          } | Mesaj: ${
            error.message || "Bilinmeyen hata"
          }`
        );
      }
    );

    return () => unsubscribe();
  }, []);
const startEditing = (reservation) => {
  setEditingReservation(reservation);

  setSelectedCompanyId(reservation.companyId || "");
  setCustomerName(reservation.customerName || "");
  setCustomerPhone(reservation.customerPhone || "");
  setJobDate(reservation.jobDate || "");
  setJobTime(reservation.jobTime || "");
  setShootLocation(reservation.shootLocation || "");
  setJobCategory(reservation.jobCategory || "");
  setServiceName(reservation.serviceName || "");
  setJobPrice(String(reservation.price || ""));
  setDeliveryDate(reservation.deliveryDate || "");
  setReservationNote(reservation.note || "");
  setJobStatus(reservation.status || "planned");

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
};
   const cancelEditing = () => {
  setEditingReservation(null);
  setSelectedCompanyId("");
  setCustomerName("");
  setCustomerPhone("");
  setJobDate("");
  setJobTime("");
  setShootLocation("");
  setJobCategory("");
  setJobCategory("");
  setServiceName("");
  setJobPrice("");
  setDeliveryDate("");
  setReservationNote("");
  setJobStatus("planned");
  setFirebaseError("");
};
    const deleteReservation = async (reservation) => {
    if (deletingId || saving) {
      return;
    }

    const confirmed = window.confirm(
      `${reservation.companyName || "Bu firma"} rezervasyonunu silmek istiyor musun?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(reservation.id);
      setFirebaseError("");

      await deleteDoc(doc(db, "jobs", reservation.id));

      if (editingReservation?.id === reservation.id) {
        cancelEditing();
      }
    } catch (error) {
      console.error("Rezervasyon silinemedi:", error);

      setFirebaseError(
        `REZERVASYON SİLME HATASI | Kod: ${
          error.code || "YOK"
        } | Mesaj: ${
          error.message || "Bilinmeyen hata"
        }`
      );
    } finally {
      setDeletingId("");
    }
  };
   const saveReservation = async () => {
if (saving) {
  return;
}

if (
  !selectedCompanyId ||
  !customerName.trim() ||
  !jobDate ||
  !jobCategory ||
  !serviceName.trim() ||
  !jobPrice
) {
  alert("Lütfen zorunlu alanları doldurun.");
  return;
}

  const selectedCompany = companies.find(
    (company) => company.id === selectedCompanyId
  );

  if (!selectedCompany) {
    return;
  }

  try {
    setSaving(true);
    setFirebaseError("");

    const reservationData = {
      companyId: selectedCompany.id,
      companyName: selectedCompany.name,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      jobDate,
      jobTime,
      shootLocation: shootLocation.trim(),
      jobCategory,
      serviceName: serviceName.trim(),
      price: Number(jobPrice),
      deliveryDate,
      note: reservationNote.trim(),
      status: jobStatus,
      updatedAt: serverTimestamp(),
    };

    if (editingReservation) {
      await updateDoc(
        doc(db, "jobs", editingReservation.id),
        reservationData
      );
    } else {
      await addDoc(collection(db, "jobs"), {
        ...reservationData,
        createdAt: serverTimestamp(),
      });
    }

    setSelectedCompanyId("");
    setCustomerName("");
    setCustomerPhone("");
    setJobDate("");
    setJobTime("");
    setShootLocation("");
    setServiceName("");
    setJobPrice("");
    setDeliveryDate("");
    setReservationNote("");
    setJobStatus("planned");
    setEditingReservation(null);
  } catch (error) {
    console.error("Rezervasyon kaydedilemedi:", error);

    setFirebaseError(
      `REZERVASYON KAYIT HATASI | Kod: ${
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
    <main className="page reservations-page">
      <section className="reservations-header">
        <div>
          <h1>REZERVASYONLAR</h1>
          <span>STUDIO AMISOS / REZERVASYONLAR</span>
        </div>
      </section>

      <section className="reservation-form">
<div className="reservation-form-grid">
  <select
    value={selectedCompanyId}
    onChange={(event) =>
      setSelectedCompanyId(event.target.value)
    }
    disabled={saving}
  >
    <option value="">Firma Seçin *</option>

    {companies
      .filter((company) => company.status === "active")
      .map((company) => (
        <option
          key={company.id}
          value={company.id}
        >
          {company.name}
        </option>
      ))}
  </select>

  <input
    type="text"
    value={customerName}
    onChange={(event) =>
      setCustomerName(event.target.value)
    }
    placeholder="Müşteri / Çift Adı *"
    disabled={saving}
  />

  <input
    type="text"
    value={customerPhone}
    onChange={(event) =>
      setCustomerPhone(event.target.value)
    }
    placeholder="Telefon"
    disabled={saving}
  />

  <input
    type="date"
    value={jobDate}
    onChange={(event) =>
      setJobDate(event.target.value)
    }
    disabled={saving}
  />

  <input
    type="time"
    value={jobTime}
    onChange={(event) =>
      setJobTime(event.target.value)
    }
    disabled={saving}
  />

  <input
    type="text"
    value={shootLocation}
    onChange={(event) =>
      setShootLocation(event.target.value)
    }
    placeholder="Çekim Yeri"
    disabled={saving}
  />

  <select
  value={jobCategory}
  onChange={(event) => {
    setJobCategory(event.target.value);
    setServiceName("");
  }}
  disabled={saving}
>
  <option value="">Kategori seçin</option>

  {Object.keys(serviceCategories).map((categoryName) => (
    <option
      key={categoryName}
      value={categoryName}
    >
      {categoryName}
    </option>
  ))}
</select>

<select
  value={serviceName}
  onChange={(event) =>
    setServiceName(event.target.value)
  }
  disabled={saving || !jobCategory}
>
  <option value="">Hizmet seçin</option>

  {(serviceCategories[jobCategory] || []).map(
    (service) => (
      <option
        key={service}
        value={service}
      >
        {service}
      </option>
    )
  )}
</select>

  <input
    type="number"
    value={jobPrice}
    onChange={(event) =>
      setJobPrice(event.target.value)
    }
    placeholder="İş Fiyatı *"
    min="0"
    disabled={saving}
  />

  <input
    type="date"
    value={deliveryDate}
    onChange={(event) =>
      setDeliveryDate(event.target.value)
    }
    disabled={saving}
    title="Teslim Tarihi"
  />

  <input
    type="text"
    value={reservationNote}
    onChange={(event) =>
      setReservationNote(event.target.value)
    }
    placeholder="Rezervasyon Notu"
    disabled={saving}
  />

  <select
    value={jobStatus}
    onChange={(event) =>
      setJobStatus(event.target.value)
    }
    disabled={saving}
  >
    <option value="planned">PLANLANDI</option>
    <option value="completed">TAMAMLANDI</option>
    <option value="cancelled">İPTAL</option>
  </select>
</div>

        <div className="reservation-form-actions">
   <button
  type="button"
  className="reservation-add-button"
  onClick={saveReservation}
  disabled={saving}
>      
          
            {saving
  ? "KAYDEDİLİYOR..."
  : editingReservation
  ? "DEĞİŞİKLİKLERİ KAYDET"
  : "+ YENİ REZERVASYON"}
          </button>
                    {editingReservation && (
            <button
              type="button"
              className="reservation-cancel-button"
              onClick={cancelEditing}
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
           <section className="reservations-list">
        <div className="reservations-table-header">
          <span>FİRMA</span>
          <span>TARİH</span>
          <span>SAAT</span>
          <span>HİZMET / İŞ</span>
          <span>FİYAT</span>
          <span>DURUM</span>
          <span>İŞLEM</span>
        </div>

        {reservations.length === 0 && (
          <div className="reservations-empty">
            Henüz rezervasyon kaydı yok.
          </div>
        )}

        {reservations.map((reservation) => (
          <div
            className="reservation-row"
            key={reservation.id}
          >
            <strong>{reservation.companyName || "-"}</strong>

            <span>{reservation.jobDate || "-"}</span>
            <span>{reservation.jobTime || "-"}</span>

            <span>{reservation.serviceName || "-"}</span>

            <span>
              {Number(reservation.price || 0).toLocaleString(
                "tr-TR",
                {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }
              )}{" "}
              TL
            </span>

            <span>
              {reservation.status === "completed"
                ? "TAMAMLANDI"
                : reservation.status === "cancelled"
                ? "İPTAL"
                : "PLANLANDI"}
            </span>
           <div className="reservation-actions">
  <button
    type="button"
    className="reservation-edit-button"
    onClick={() => startEditing(reservation)}
    disabled={deletingId === reservation.id}
  >
    DÜZENLE
  </button>

  <button
    type="button"
    className="reservation-delete-button"
    onClick={() => deleteReservation(reservation)}
    disabled={deletingId === reservation.id}
  >
    {deletingId === reservation.id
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

export default Reservations;