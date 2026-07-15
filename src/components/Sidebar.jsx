const menuItems = [
  "ANA SAYFA",
  "FİRMALAR",
  "KATEGORİLER",
  "REZERVASYONLAR",
  "TAKVİM",
  "TAHSİLAT GİRİŞ",
  "GİDER GİRİŞ",
  "KASALAR",
  "CARİ HESAPLAR",
  "RAPORLAR",
  "AYARLAR",
];

function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">A</div>

        <div className="brand-name">AMISOS</div>

        <div className="brand-subtitle">STUDIO</div>
      </div>

      <nav className="sidebar-menu">
        {menuItems.map((item) => (
          <button
            key={item}
            className={`menu-item ${
              activePage === item ? "active" : ""
            }`}
            onClick={() => setActivePage(item)}
          >
            {item}
          </button>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;