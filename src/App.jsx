import { useState } from "react";
import "./App.css";

import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Companies from "./pages/Companies";
import Reservations from "./pages/Reservations";
import Payments from "./pages/Payments";
import Cashboxes from "./pages/Cashboxes";
import CashboxOpening from "./pages/CashboxOpening";
import CurrentAccounts from "./pages/CurrentAccounts";
import CurrentAccountTransactions from "./pages/CurrentAccountTransactions";
import Expenses from "./pages/Expenses";
import Calendar from "./pages/Calendar";
import Reports from "./pages/Reports";
import Categories from "./pages/Categories";

function App() {
  const [activePage, setActivePage] = useState("TAKVİM");
  const [selectedReservation, setSelectedReservation] = useState(null);

  return (
    <div className="app">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

            {activePage === "ANA SAYFA" && <Dashboard />}

      {activePage === "FİRMALAR" && <Companies />}
      
      {activePage === "KATEGORİLER" && <Categories />}

      {/* BURAYA EKLENECEK */}
      {activePage === "REZERVASYONLAR" && (
        <Reservations
          selectedReservation={selectedReservation}
        />
      )}

      {activePage === "TAKVİM" && (
        <Calendar
          setActivePage={setActivePage}
          setSelectedReservation={setSelectedReservation}
        />
      )}

      {activePage === "TAHSİLAT GİRİŞ" && <Payments />}

      {activePage === "GİDER GİRİŞ" && <Expenses />}

      {activePage === "KASALAR" && (
  <Cashboxes setActivePage={setActivePage} />
)}
{activePage === "KASA AÇILIŞ FİŞİ" && (
  <CashboxOpening />
)}

{activePage === "CARİ HESAPLAR" && (
  <CurrentAccounts setActivePage={setActivePage} />
)}

{activePage === "CARİ HAREKET FİŞİ" && (
  <CurrentAccountTransactions />
)}
{activePage === "RAPORLAR" && <Reports />}

    </div>
  );
}


export default App;