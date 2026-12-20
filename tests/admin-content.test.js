import { describe, expect, it } from 'vitest';
import { safeSiteAsset, safeSiteHref } from '../src/components/SiteAction.tsx';
import { formatMinuteInput, parseLineList, parseMinuteInput, slugify } from '../src/lib/admin.ts';

describe('conteúdo configurável e utilitários administrativos', () => {
  it('aceita caminhos internos e URLs web para destinos do site', () => {
    expect(safeSiteHref('/agendar?servico=corte')).toBe('/agendar?servico=corte');
    expect(safeSiteHref('https://example.com/reservar')).toBe('https://example.com/reservar');
    expect(safeSiteHref('javascript:alert(1)', '/agendar')).toBe('/agendar');
    expect(safeSiteHref('//example.com', '/')).toBe('/');
    expect(safeSiteHref('mailto:oi@example.com', '/contato')).toBe('/contato');
  });

  it('aceita imagens relativas e HTTPS, usando fallback para esquema inválido', () => {
    expect(safeSiteAsset('/images/logo.webp', '/fallback.webp')).toBe('/images/logo.webp');
    expect(safeSiteAsset('https://cdn.example.com/logo.webp', '/fallback.webp')).toBe('https://cdn.example.com/logo.webp');
    expect(safeSiteAsset('javascript:alert(1)', '/fallback.webp')).toBe('/fallback.webp');
  });

  it('converte expediente de/para minutos e trata 24:00 como fim do dia', () => {
    expect(parseMinuteInput('09:30')).toBe(570);
    expect(parseMinuteInput('24:00')).toBe(1440);
    expect(parseMinuteInput('24:01')).toBeNull();
    expect(parseMinuteInput('9:30')).toBeNull();
    expect(formatMinuteInput(1440)).toBe('24:00');
  });

  it('gera identificadores e listas sem entradas vazias', () => {
    expect(slugify('Corte Clássico')).toBe('corte-classico');
    expect(parseLineList(' Fade\n\nBarba  \n')).toEqual(['Fade', 'Barba']);
  });
});
