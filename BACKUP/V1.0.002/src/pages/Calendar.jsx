import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/firebase";

function Calendar({
  setActivePage,
  setSelectedReservation,
}) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [reservations, setReservations] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);

  const monthNames = [
    "OCAK",
    "ŞUBAT",
    "MART",
    "NİSAN",
    "MAYIS",
    "HAZİRAN",
    "TEMMUZ",
    "AĞUSTOS",
    "EYLÜL",
    "EKİM",
    "KASIM",
    "ARALIK",
  ];

  const weekDays = [
    "PZT",
    "SAL",
    "ÇAR",
    "PER",
    "CUM",
    "CMT",
    "PAZ",
  ];

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "jobs"),
      (snapshot) => {
        setReservations(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const previousMonth = () => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        1
      )
    );
  };

  const nextMonth = () => {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + 1,
        1
      )
    );
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const totalDays = lastDay.getDate();

    let firstWeekDay = firstDay.getDay();
    firstWeekDay = firstWeekDay === 0 ? 6 : firstWeekDay - 1;

    const days = [];

    for (let i = 0; i < firstWeekDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= totalDays; day++) {
      days.push(day);
    }

    return days;
  }, [currentDate]);

  return (
    <main className="page calendar-page">
  <section className="calendar-header">
    <div>
      <h1>TAKVİM</h1>
      <span>STUDIO AMISOS / REZERVASYON TAKVİMİ</span>
    </div>
  </section>

  <div className="calendar-layout">

    <section className="calendar-container">

      <div className="calendar-title">

        <button
          className="calendar-nav-button"
          onClick={previousMonth}
        >
          ◀
        </button>

        <span>
          {monthNames[currentDate.getMonth()]}{" "}
          {currentDate.getFullYear()}
        </span>

        <button
          className="calendar-today-button"
          onClick={goToToday}
        >
          BUGÜN
        </button>

        <button
          className="calendar-nav-button"
          onClick={nextMonth}
        >
          ▶
        </button>

      </div>

      <div className="calendar-weekdays">
        {weekDays.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>

      <div className="calendar-grid">

        {calendarDays.map((day, index) => (
          <div
            key={index}
            className="calendar-cell"
            onClick={() => {
              if (!day) return;

              setSelectedDate(
                new Date(
                  currentDate.getFullYear(),
                  currentDate.getMonth(),
                  day
                )
              );
            }}
          >

            {day && (
              <>
                <div className="calendar-day-number">
                  {day}
                </div>

                {reservations
                  .filter((reservation) => {
                    if (!reservation.jobDate) return false;

                    const reservationDate = new Date(
                      reservation.jobDate
                    );

                    return (
                      reservationDate.getFullYear() === currentDate.getFullYear() &&
                      reservationDate.getMonth() === currentDate.getMonth() &&
                      reservationDate.getDate() === day
                    );
                  })
                  .map((reservation) => (
                    <div
                      key={reservation.id}
                      className={`calendar-event ${reservation.status}`}
                    >
                      {reservation.companyName}
                    </div>
                  ))}
              </>
            )}

          </div>
        ))}

      </div>

    </section>
    {selectedDate && (
  <section className="calendar-details">

    <h3 className="calendar-detail-date">
      {selectedDate.toLocaleDateString("tr-TR")}
    </h3>

    {reservations
      .filter((reservation) => {
        if (!reservation.jobDate) return false;

        const reservationDate = new Date(
          reservation.jobDate
        );

        return (
          reservationDate.getFullYear() === selectedDate.getFullYear() &&
          reservationDate.getMonth() === selectedDate.getMonth() &&
          reservationDate.getDate() === selectedDate.getDate()
        );
      })
      .map((reservation) => (
        <div
          key={reservation.id}
          className="calendar-detail-card"
        >

          <h4 className="calendar-company">
            {reservation.companyName}
          </h4>

          <div className="calendar-status-badge">
            {reservation.status === "completed"
              ? "🟢 TAMAMLANDI"
              : reservation.status === "cancelled"
              ? "🔴 İPTAL"
              : "🟡 PLANLANDI"}
          </div>

          <div className="calendar-info-row">
            <span>HİZMET</span>
            <strong>{reservation.serviceName}</strong>
          </div>

          <div className="calendar-info-row">
            <span>FİYAT</span>
            <strong>
              {Number(reservation.price || 0).toLocaleString("tr-TR")} TL
            </strong>
          </div>

          <div className="calendar-info-row">
            <span>DURUM</span>
            <strong>
              {reservation.status === "completed"
                ? "TAMAMLANDI"
                : reservation.status === "cancelled"
                ? "İPTAL"
                : "PLANLANDI"}
            </strong>
          </div>

<button
  className="calendar-edit-button"
  onClick={() => {
    setSelectedReservation(reservation);
    setActivePage("REZERVASYONLAR");
  }}
>
  REZERVASYONU AÇ
</button>

        </div>
      ))}

  </section>
)}
  </div>

</main>
);
}

export default Calendar;