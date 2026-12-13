import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { ambilToken } from '../auth/sesi'
import './EchoBot.css'

const rupiah = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`

export default function EchoBot() {
  const navigate = useNavigate()
  const [buka, setBuka] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState([
    {
      role: 'assistant',
      content:
        'Halo! Aku EchoBot. Tanya stok produk daur ulang, minta rekomendasi, atau bilang "beli ... lalu checkout" untuk langsung dibantu.',
      recommendations: [],
      action: { type: 'none' },
    },
  ])

  async function tambahKeKeranjang(productId, jumlah = 1, lanjutCheckout = false) {
    if (!ambilToken()) {
      setBuka(false)
      navigate('/masuk')
      return
    }
    try {
      await api.post('/cart', { productId, jumlah })
      if (lanjutCheckout) {
        setBuka(false)
        navigate('/keranjang')
      } else {
        setPesan((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: 'Produk berhasil ditambahkan ke keranjang.',
            recommendations: [],
            action: {
              type: 'navigate',
              path: '/keranjang',
              label: 'Buka Keranjang & Checkout',
            },
          },
        ])
      }
    } catch (err) {
      setPesan((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.message || 'Gagal menambahkan produk ke keranjang.',
          recommendations: [],
          action: { type: 'none' },
        },
      ])
    }
  }

  async function eksekusiAksi(action) {
    if (!action || action.type === 'none') return

    if (action.type === 'navigate' && action.path) {
      setBuka(false)
      navigate(action.path)
      return
    }

    if (action.type === 'add_to_cart' || action.type === 'checkout') {
      if (action.productId) {
        await tambahKeKeranjang(
          action.productId,
          action.jumlah || 1,
          action.type === 'checkout',
        )
      } else {
        setBuka(false)
        navigate(action.path || '/keranjang')
      }
    }
  }

  async function kirim(e) {
    e.preventDefault()
    const teks = input.trim()
    if (!teks || loading) return

    const riwayatApi = pesan.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }))

    setPesan((prev) => [...prev, { role: 'user', content: teks }])
    setInput('')
    setLoading(true)

    try {
      const res = await api.post('/ai/chat', {
        message: teks,
        history: riwayatApi,
      })
      setPesan((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          recommendations: res.recommendations || [],
          action: res.action || { type: 'none' },
        },
      ])
    } catch {
      setPesan((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Maaf, EchoBot sedang tidak dapat terhubung ke server.',
          recommendations: [],
          action: { type: 'none' },
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {buka && (
        <section className="eb-panel" role="dialog" aria-label="EchoBot Assistant">
          <div className="eb-head">
            <div className="eb-head-title">
              <img src="/img/echobot.png" alt="" />
              <span>EchoBot Assistant</span>
            </div>
            <button type="button" className="eb-close" onClick={() => setBuka(false)}>
              Tutup
            </button>
          </div>

          <div className="eb-body">
            {pesan.map((m, idx) => (
              <div key={idx} className={`eb-msg ${m.role}`}>
                <div className="eb-bubble">{m.content}</div>

                {m.role === 'assistant' && m.recommendations?.length > 0 && (
                  <div className="eb-cards">
                    {m.recommendations.map((p) => (
                      <div key={p.id} className="eb-card">
                        <img src={p.gambar || '/img/produk.webp'} alt={p.nama} />
                        <div className="eb-card-info">
                          <p className="eb-card-name">{p.nama}</p>
                          <p className="eb-card-meta">
                            {rupiah(p.harga)} · Stok {p.stok ?? '-'}
                          </p>
                        </div>
                        <div className="eb-card-actions">
                          <button
                            type="button"
                            className="eb-btn-sm"
                            onClick={() => {
                              setBuka(false)
                              navigate(`/produk?id=${p.id}`)
                            }}
                          >
                            Lihat
                          </button>
                          <button
                            type="button"
                            className="eb-btn-sm primary"
                            onClick={() => tambahKeKeranjang(p.id, 1, false)}
                          >
                            + Keranjang
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {m.role === 'assistant' && m.action && m.action.type !== 'none' && (
                  <button
                    type="button"
                    className="eb-action-btn"
                    onClick={() => eksekusiAksi(m.action)}
                  >
                    {m.action.label || 'Lanjutkan'}
                  </button>
                )}
              </div>
            ))}
            {loading && <div className="eb-msg assistant"><div className="eb-bubble">Mengecek katalog...</div></div>}
          </div>

          <form className="eb-form" onSubmit={kirim}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Cari produk atau minta checkout..."
            />
            <button type="submit" disabled={loading}>Kirim</button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="eb-fab"
        onClick={() => setBuka((v) => !v)}
        aria-label="Buka EchoBot Assistant"
      >
        <img src="/img/echobot.png" alt="EchoBot" />
      </button>
    </>
  )
}
