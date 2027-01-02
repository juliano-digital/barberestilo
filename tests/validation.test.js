import { describe, expect, it } from 'vitest';
import { adminLoginSchema, bookingCustomerSchema, bookingRequestSchema } from '../src/lib/validation.ts';
import { phoneUrl, whatsappDestinationUrl, whatsappUrl } from '../src/lib/business.ts';

describe('validações Zod do produto', () => {
  it('cria link de WhatsApp com número internacional ou DDD brasileiro', () => {
    expect(whatsappUrl('+55 (51) 99999-1234')).toBe('https://wa.me/5551999991234');
    expect(whatsappUrl('(51) 99999-1234')).toBe('https://wa.me/5551999991234');
    expect(whatsappUrl('99999-1234')).toBeNull();
    expect(phoneUrl('(51) 99999-1234')).toBe('tel:51999991234');
  });

  it('valida apenas links diretos confiáveis para WhatsApp', () => {
    expect(whatsappDestinationUrl('https://wa.me/5511999991234')).toBe('https://wa.me/5511999991234');
    expect(whatsappDestinationUrl('api.whatsapp.com/send?phone=5511999991234')).toBe('https://api.whatsapp.com/send?phone=5511999991234');
    expect(whatsappDestinationUrl('https://example.com/whatsapp')).toBeNull();
    expect(whatsappDestinationUrl('javascript:alert(1)')).toBeNull();
    expect(whatsappDestinationUrl('https://wa.me/not-a-phone')).toBeNull();
  });

  it('normaliza espaços e aceita um telefone brasileiro válido com DDD', () => {
    const result = bookingCustomerSchema.parse({
      customerName: '  Ana Lima  ',
      customerPhone: '(51) 99999-1234',
      notes: '  Preferência por tesoura  ',
    });
    expect(result).toEqual({
      customerName: 'Ana Lima',
      customerPhone: '(51) 99999-1234',
      notes: 'Preferência por tesoura',
    });
  });

  it('rejeita telefone curto, caracteres inválidos e observação excessiva', () => {
    expect(bookingCustomerSchema.safeParse({ customerName: 'Jo', customerPhone: '123', notes: '' }).success).toBe(false);
    expect(bookingCustomerSchema.safeParse({ customerName: 'João', customerPhone: '(51) 9999-ABCD', notes: '' }).success).toBe(false);
    expect(bookingCustomerSchema.safeParse({ customerName: 'João', customerPhone: '(51) 99999-1234', notes: 'x'.repeat(301) }).success).toBe(false);
  });

  it('valida o pedido completo e rejeita data/horário em formato inválido', () => {
    const valid = {
      customerName: 'Marcos Silva',
      customerPhone: '+55 (51) 99999-1234',
      notes: '',
      serviceId: 'corte-real',
      barberId: 'barbeiro-real',
      date: '2027-01-15',
      time: '10:30',
    };
    expect(bookingRequestSchema.safeParse(valid).success).toBe(true);
    expect(bookingRequestSchema.safeParse({ ...valid, date: '2027-02-30' }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...valid, time: '9h30' }).success).toBe(false);
  });

  it('rejeita e-mail inválido e permite senha somente quando preenchida', () => {
    expect(adminLoginSchema.safeParse({ email: 'invalido', password: 'senha-forte' }).success).toBe(false);
    expect(adminLoginSchema.safeParse({ email: 'admin@example.com', password: '' }).success).toBe(false);
    expect(adminLoginSchema.safeParse({ email: 'admin@example.com', password: 'senha-forte' }).success).toBe(true);
  });
});
