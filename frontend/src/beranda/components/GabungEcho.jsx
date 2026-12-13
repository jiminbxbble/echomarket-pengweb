import { Link } from 'react-router-dom'

const STATISTIK = [
  { angka: '10K+', label: 'Pengguna Aktif' },
  { angka: '5K+', label: 'Produk Terjual' },
  { angka: '100+', label: 'Tutorial Interaktif' },
]

export default function GabungEcho() {
  return (
    <section className="gabung" id="gabung">
      <div className="gabung-wadah">
        <div className="gabung-kepala">
          <span className="gabung-tag">Ekosistem EchoMarket</span>
          <h2 className="gabung-judul">Gabung &amp; Jelajahi Dunia EchoMarket</h2>
          <p className="gabung-sub">
            Bergabunglah dengan ribuan pengguna yang telah memilih gaya hidup berkelanjutan untuk masa depan
            yang lebih hijau.
          </p>
        </div>

        <div className="fitur-grid">
          <div className="fitur fitur-hijau">
            <div className="fitur-atas">
              <span className="fitur-ikon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" />
                  <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" /><path d="M13 9v4M11 11h4" />
                </svg>
              </span>
              <div>
                <h3>EchoJualan</h3>
                <p className="fitur-ringkas">Ubah limbah &amp; barang layak pakai jadi penghasilan.</p>
              </div>
            </div>
            <ul className="fitur-poin">
              <li>Jual produk daur ulang dan barang preloved berkualitas</li>
              <li>Kelola katalog, harga, dan stok secara terpusat</li>
              <li>Jangkau pembeli yang peduli keberlanjutan lingkungan</li>
            </ul>
            <Link to="/daftar" className="fitur-btn">Mulai Berjualan</Link>
          </div>

          <div className="fitur fitur-biru">
            <div className="fitur-atas">
              <span className="fitur-ikon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                </svg>
              </span>
              <div>
                <h3>Echomunitas</h3>
                <p className="fitur-ringkas">Interaksi seru, tutorial kreatif, dan peluang tanpa batas.</p>
              </div>
            </div>
            <ul className="fitur-poin">
              <li>Bagikan karya daur ulang dan berdiskusi sesama kreator</li>
              <li>Pelajari panduan EchoTutor dari kardus, plastik, hingga fashion</li>
              <li>Selesaikan misi harian dan klaim voucher belanja</li>
            </ul>
            <Link to="/echomunitas" className="fitur-btn">Jelajahi Komunitas</Link>
          </div>
        </div>

        <div className="statistik">
          {STATISTIK.map((s) => (
            <div key={s.label} className="stat-item">
              <strong>{s.angka}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
