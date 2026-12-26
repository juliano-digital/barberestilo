import { describe, expect, it } from 'vitest';
import { getHairOverlayGeometry, haircutStyles } from '../src/lib/haircut-styles.ts';
import { getBanubaHairstyleEmbedUrl } from '../src/lib/banuba.ts';

describe('provador visual de cortes', () => {
  it('oferece três estilos visuais sem preço ou duração de serviço', () => {
    expect(haircutStyles.map(({ id, name }) => [id, name])).toEqual([
      ['low-fade', 'Degradê baixo'],
      ['classic-short', 'Clássico curto'],
      ['textured', 'Texturizado'],
    ]);
    for (const style of haircutStyles) {
      expect(style).not.toHaveProperty('priceCents');
      expect(style).not.toHaveProperty('durationMinutes');
      expect(style).not.toHaveProperty('serviceId');
    }
  });

  it('calcula centro, escala e ângulo com os pontos do Face Landmarker', () => {
    const landmarks = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
    landmarks[234] = { x: 0.25, y: 0.5 };
    landmarks[454] = { x: 0.75, y: 0.5 };
    landmarks[10] = { x: 0.5, y: 0.25 };
    landmarks[33] = { x: 0.38, y: 0.37 };
    landmarks[263] = { x: 0.62, y: 0.37 };

    expect(getHairOverlayGeometry(landmarks, 640, 480)).toEqual({
      centerX: 320,
      baselineY: 128,
      faceWidth: 320,
      angle: 0,
    });
  });

  it('não posiciona o estilo sem landmarks válidos ou com rosto pequeno demais', () => {
    expect(getHairOverlayGeometry([], 640, 480)).toBeNull();
    const landmarks = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
    landmarks[234] = { x: 0.49, y: 0.5 };
    landmarks[454] = { x: 0.51, y: 0.5 };
    landmarks[10] = { x: 0.5, y: 0.25 };
    landmarks[33] = { x: 0.49, y: 0.37 };
    landmarks[263] = { x: 0.51, y: 0.37 };
    expect(getHairOverlayGeometry(landmarks, 640, 480)).toBeNull();
  });

  it('só aceita URL HTTPS sem credenciais para o embed oficial do provador Banuba', () => {
    expect(getBanubaHairstyleEmbedUrl(undefined)).toBeNull();
    expect(getBanubaHairstyleEmbedUrl('  ')).toBeNull();
    expect(getBanubaHairstyleEmbedUrl('http://banuba.example/try-on')).toBeNull();
    expect(getBanubaHairstyleEmbedUrl('https://user:pass@banuba.example/try-on')).toBeNull();
    expect(getBanubaHairstyleEmbedUrl('https://try-on.banuba.example/widget')).toBe('https://try-on.banuba.example/widget');
  });
});
