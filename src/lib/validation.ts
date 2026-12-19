import { z } from 'zod';

export const bookingCustomerSchema = z.object({
  customerName: z.string().trim().min(2, 'Informe seu nome (mínimo de 2 caracteres).').max(80, 'Use no máximo 80 caracteres.'),
  customerPhone: z.string().trim().min(10, 'Informe um telefone com DDD.').max(24, 'Use no máximo 24 caracteres.')
    .regex(/^[0-9+() .-]+$/, 'Use apenas números e símbolos comuns de telefone.')
    .refine((value) => {
      const digits = value.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 13;
    }, 'Informe um telefone válido com DDD.'),
  notes: z.string().trim().max(300, 'A observação deve ter no máximo 300 caracteres.'),
});

export const adminLoginSchema = z.object({
  email: z.email('Informe um e-mail válido.').max(254),
  password: z.string().min(1, 'Informe sua senha.').max(128),
});

export const bookingRequestSchema = bookingCustomerSchema.extend({
  serviceId: z.string().min(1, 'Escolha um serviço.'),
  barberId: z.string().min(1, 'Escolha um profissional.'),
  date: z.iso.date('Escolha uma data válida.'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Escolha um horário válido.'),
});

export type BookingCustomerValues = z.infer<typeof bookingCustomerSchema>;
export type AdminLoginValues = z.infer<typeof adminLoginSchema>;
export type BookingRequest = z.infer<typeof bookingRequestSchema>;
