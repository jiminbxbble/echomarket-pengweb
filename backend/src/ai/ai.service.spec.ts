import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from './ai.service';

const prismaMock = {
  product: {
    findMany: jest.fn(),
  },
};

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const modul = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(() => '') },
        },
      ],
    }).compile();
    service = modul.get(AiService);
  });

  it('chat: menggunakan mode fallback dengan rekomendasi produk & action none saat API key kosong', async () => {
    prismaMock.product.findMany.mockResolvedValue([
      {
        id: 1,
        nama: 'Tempat pensil dari kardus',
        harga: 10000,
        stok: 50,
        kategoriId: 'kardus',
        lokasi: 'Bandung',
        rating: 4.9,
        gambar: '/img/produk.webp',
      },
    ]);

    const res = await service.chat({ message: 'Cari produk kardus' });
    expect(res.mode).toBe('fallback');
    expect(res.recommendations).toHaveLength(1);
    expect(res.action).toEqual({ type: 'none' });
    expect(res.reply).toContain('Tempat pensil dari kardus');
  });

  it('chat: memvalidasi action checkout terstruktur dari respons Gemini', async () => {
    prismaMock.product.findMany.mockResolvedValue([
      {
        id: 11,
        nama: 'Tempat pensil kardus',
        harga: 5000,
        stok: 50,
        kategoriId: 'kardus',
        lokasi: 'Bandung',
        rating: 4.8,
        gambar: '/img/produk.webp',
      },
    ]);

    const modul = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) =>
              key === 'GEMINI_API_KEY' ? 'fake-key' : '',
            ),
          },
        },
      ],
    }).compile();

    const geminiService = modul.get(AiService);
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      reply: 'Siap, 2 pcs Tempat pensil kardus siap di-checkout.',
                      recommendedIds: [11],
                      action: {
                        type: 'checkout',
                        productId: 11,
                        jumlah: 2,
                        path: '/keranjang',
                        label: 'Lanjut ke Checkout',
                      },
                    }),
                  },
                ],
              },
            },
          ],
        }),
    } as Response);

    const res = await geminiService.chat({
      message: 'Beli tempat pensil kardus 2 pcs dan checkout',
    });

    expect(res.mode).toBe('gemini');
    expect(res.recommendations[0].id).toBe(11);
    expect(res.action).toEqual({
      type: 'checkout',
      productId: 11,
      jumlah: 2,
      path: '/keranjang',
      label: 'Lanjut ke Checkout',
    });

    fetchSpy.mockRestore();
  });
});
