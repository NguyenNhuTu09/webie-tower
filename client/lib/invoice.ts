import { z } from 'zod';
import { emailField } from './auth/schemas';

const optional = (max: number) => z.string().trim().max(max, `Tối đa ${max} ký tự`);

/** Khớp invoiceBillingSchema của backend (server/src/modules/payments/payments.schemas.ts). */
export const billingFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Nhập tên người mua').max(120, 'Tối đa 120 ký tự'),
    company: optional(200),
    taxCode: optional(14).refine((v) => v === '' || /^(\d{10}(-?\d{3})?|\d{12})$/.test(v), 'Mã số thuế gồm 10, 12 hoặc 13 chữ số'),
    address: optional(255),
    email: emailField,
    phone: optional(20),
    note: optional(500),
  })
  .superRefine((value, ctx) => {
    if (!value.company) return;
    if (!value.taxCode) ctx.addIssue({ code: 'custom', path: ['taxCode'], message: 'Xuất cho công ty cần có mã số thuế' });
    if (!value.address) ctx.addIssue({ code: 'custom', path: ['address'], message: 'Xuất cho công ty cần có địa chỉ' });
  });
export type BillingForm = z.infer<typeof billingFormSchema>;
