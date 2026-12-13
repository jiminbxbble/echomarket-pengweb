import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { ChatRequestDto } from './dto/ai.dto';

export type EchoBotActionType =
  | 'none'
  | 'navigate'
  | 'add_to_cart'
  | 'checkout';

export interface EchoBotAction {
  type: EchoBotActionType;
  productId?: number | null;
  jumlah?: number | null;
  path?: string | null;
  label?: string | null;
}

interface StructuredAiPayload {
  reply?: string;
  recommendedIds?: number[];
  action?: {
    type?: string;
    productId?: number | null;
    jumlah?: number | null;
    path?: string | null;
    label?: string | null;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

interface GroqResponse {
  choices?: Array<{
    message?: { content?: string };
  }>;
}

const RUTE_VALID = [
  '/',
  '/marketplace',
  '/produk',
  '/keranjang',
  '/pembayaran',
  '/echomunitas',
  '/profil',
];

@Injectable()
export class AiService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async chat(dto: ChatRequestDto) {
    const kataKunci = dto.message
      .toLowerCase()
      .split(/\s+/)
      .filter((k) => k.length > 3)
      .slice(0, 4);

    // RAG-lite: ambil produk yang relevan beserta stok real-time dari database
    let produkKonteks = await this.prisma.product.findMany({
      where:
        kataKunci.length > 0
          ? {
              OR: kataKunci.flatMap((k) => [
                { nama: { contains: k, mode: 'insensitive' as const } },
                { kategoriId: { contains: k, mode: 'insensitive' as const } },
              ]),
            }
          : undefined,
      take: 8,
      orderBy: { terjual: 'desc' },
      select: {
        id: true,
        nama: true,
        harga: true,
        stok: true,
        kategoriId: true,
        lokasi: true,
        rating: true,
        gambar: true,
      },
    });

    if (produkKonteks.length === 0) {
      produkKonteks = await this.prisma.product.findMany({
        take: 8,
        orderBy: { terjual: 'desc' },
        select: {
          id: true,
          nama: true,
          harga: true,
          stok: true,
          kategoriId: true,
          lokasi: true,
          rating: true,
          gambar: true,
        },
      });
    }

    const katalogTeks = produkKonteks
      .map(
        (p) =>
          `- [ID:${p.id}] ${p.nama} | Kategori: ${p.kategoriId} | Harga: Rp ${p.harga.toLocaleString('id-ID')} | Stok: ${p.stok} | Lokasi: ${p.lokasi ?? '-'} | Rating: ${p.rating}`,
      )
      .join('\n');

    const systemPrompt = `Kamu adalah EchoBot, asisten belanja AI ramah lingkungan untuk EchoMarket.
Tugasmu: membantu pengguna mengetahui produk yang tersedia beserta stoknya, mengarahkan ke halaman/produk yang tepat, dan membantu proses tambah keranjang sampai checkout.

Aturan Output:
Kembalikan HANYA objek JSON valid dengan struktur:
{
  "reply": "jawaban singkat, ramah, bahasa Indonesia",
  "recommendedIds": [1, 2],
  "action": {
    "type": "none" | "navigate" | "add_to_cart" | "checkout",
    "productId": number atau null,
    "jumlah": number atau null,
    "path": "/marketplace" | "/produk?id=1" | "/keranjang" | "/pembayaran" | "/echomunitas" | "/profil" atau null,
    "label": "teks tombol aksi" atau null
  }
}

Panduan memilih action.type:
- "none": jika user hanya bertanya informasi umum atau melihat katalog.
- "navigate": jika user ingin membuka halaman tertentu (misal profil, komunitas, detail produk tertentu).
- "add_to_cart": jika user meminta memasukkan produk tertentu ke keranjang.
- "checkout": jika user meminta membeli langsung / lanjut ke checkout / pembayaran.

Katalog Produk EchoMarket saat ini:
${katalogTeks || '(Katalog kosong)'}`;

    const geminiKey = this.config.get<string>('GEMINI_API_KEY')?.trim();
    if (geminiKey) {
      const raw = await this.panggilGemini(geminiKey, systemPrompt, dto);
      return this.bentukRespons(raw, produkKonteks, 'gemini');
    }

    const groqKey = this.config.get<string>('GROQ_API_KEY')?.trim();
    if (groqKey) {
      const raw = await this.panggilGroq(groqKey, systemPrompt, dto);
      return this.bentukRespons(raw, produkKonteks, 'groq');
    }

    const daftar = produkKonteks
      .slice(0, 3)
      .map(
        (p) =>
          `• ${p.nama} (Rp ${p.harga.toLocaleString('id-ID')}, stok ${p.stok})`,
      )
      .join('\n');
    return {
      reply: `Halo! Saya EchoBot. Berikut produk ramah lingkungan yang tersedia di EchoMarket:\n${daftar}`,
      recommendations: produkKonteks.slice(0, 3),
      action: { type: 'none' as const },
      mode: 'fallback' as const,
    };
  }

  private bentukRespons<T extends { id: number; stok: number }>(
    rawText: string,
    produkKonteks: T[],
    mode: 'gemini' | 'groq',
  ) {
    const parsed = this.parseJsonAman(rawText);
    const produkMap = new Map(produkKonteks.map((p) => [p.id, p]));

    const recIds = Array.isArray(parsed?.recommendedIds)
      ? parsed.recommendedIds.filter((id) => produkMap.has(id))
      : [];

    const recommendations =
      recIds.length > 0
        ? recIds
            .map((id) => produkMap.get(id)!)
            .filter(Boolean)
            .slice(0, 4)
        : produkKonteks.slice(0, 3);

    const action = this.validasiAksi(parsed?.action, produkMap);

    return {
      reply:
        parsed?.reply?.trim() ||
        rawText.trim() ||
        'Maaf, EchoBot belum bisa menjawab saat ini.',
      recommendations,
      action,
      mode,
    };
  }

  private parseJsonAman(teks: string): StructuredAiPayload | null {
    const bersih = teks
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    try {
      return JSON.parse(bersih) as StructuredAiPayload;
    } catch {
      return null;
    }
  }

  private validasiAksi<T extends { id: number; stok: number }>(
    raw: StructuredAiPayload['action'],
    produkMap: Map<number, T>,
  ): EchoBotAction {
    if (!raw || typeof raw.type !== 'string') {
      return { type: 'none' };
    }

    const allowed: EchoBotActionType[] = [
      'none',
      'navigate',
      'add_to_cart',
      'checkout',
    ];
    const type = allowed.includes(raw.type as EchoBotActionType)
      ? (raw.type as EchoBotActionType)
      : 'none';

    if (type === 'none') {
      return { type: 'none' };
    }

    const productId =
      typeof raw.productId === 'number' && produkMap.has(raw.productId)
        ? raw.productId
        : null;

    const jumlah =
      typeof raw.jumlah === 'number' && raw.jumlah >= 1
        ? Math.min(Math.floor(raw.jumlah), 99)
        : productId
          ? 1
          : null;

    const rawPath = typeof raw.path === 'string' ? raw.path.trim() : null;
    const basePath = rawPath ? rawPath.split('?')[0] : null;
    const path =
      rawPath && basePath && RUTE_VALID.includes(basePath)
        ? rawPath
        : type === 'checkout'
          ? '/keranjang'
          : type === 'add_to_cart'
            ? '/keranjang'
            : productId
              ? `/produk?id=${productId}`
              : null;

    const label =
      typeof raw.label === 'string' && raw.label.trim()
        ? raw.label.trim().slice(0, 60)
        : type === 'checkout'
          ? 'Masukkan Keranjang & Checkout'
          : type === 'add_to_cart'
            ? 'Tambah ke Keranjang'
            : 'Buka Halaman';

    return { type, productId, jumlah, path, label };
  }

  private async panggilGemini(
    apiKey: string,
    systemPrompt: string,
    dto: ChatRequestDto,
  ) {
    const model =
      this.config.get<string>('GEMINI_MODEL')?.trim() ||
      'gemini-flash-lite-latest';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const contents = [
      ...(dto.history ?? []).slice(-6).map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content }],
      })),
      { role: 'user', parts: [{ text: dto.message }] },
    ];

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 512,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Koneksi ke layanan AI Gemini timeout atau terputus',
      );
    }

    if (!res.ok) {
      throw new ServiceUnavailableException(
        `Layanan AI Gemini gagal merespons (HTTP ${res.status})`,
      );
    }

    const data = (await res.json()) as GeminiResponse;
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  }

  private async panggilGroq(
    apiKey: string,
    systemPrompt: string,
    dto: ChatRequestDto,
  ) {
    const model =
      this.config.get<string>('GROQ_MODEL')?.trim() ||
      'llama-3.3-70b-versatile';

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...(dto.history ?? []).slice(-6),
          { role: 'user', content: dto.message },
        ],
        temperature: 0.4,
        max_tokens: 512,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      throw new ServiceUnavailableException(
        `Layanan AI Groq gagal merespons (HTTP ${res.status})`,
      );
    }

    const data = (await res.json()) as GroqResponse;
    return data.choices?.[0]?.message?.content?.trim() || '';
  }
}
