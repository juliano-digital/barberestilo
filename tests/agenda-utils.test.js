import { describe, expect, it } from 'vitest';
import { addDays, dateInZone, mapAvailabilityRows, minuteFromTime } from '../src/lib/agenda-utils.ts';

describe('utilitários da agenda', () => {
  it('calcula o dia do negócio no fuso de São Paulo', () => {
    expect(dateInZone(new Date('2026-12-18T02:30:00.000Z'))).toBe('2026-12-17');
  });

  it('avança datas sem depender do fuso local da máquina', () => {
    expect(addDays('2026-12-17', 60)).toBe('2027-02-15');
  });

  it('converte horários válidos para minutos e rejeita formato incorreto', () => {
    expect(minuteFromTime('09:30')).toBe(570);
    expect(minuteFromTime('19:00')).toBe(1140);
    expect(Number.isNaN(minuteFromTime('9h30'))).toBe(true);
  });

  it('converte o retorno SQL de disponibilidade para o formato usado pela interface', () => {
    expect(mapAvailabilityRows([{ slot: '09:00', start_minute: 540 }])).toEqual([
      { time: '09:00', startMinute: 540 },
    ]);
  });
});
