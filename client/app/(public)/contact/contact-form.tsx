'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Field, Input, Select, Textarea } from '@/components/ui';
import { WEBIE } from '@/lib/webie';

/** Nhu cầu, theo menu chính. Trang khác mở sẵn một mục bằng /contact?topic=...&note=... */
export const CONTACT_TOPICS = [
  'Văn phòng riêng',
  'Coworking / hot desk',
  'Dedicated desk',
  'Phòng họp & sự kiện',
  'Văn phòng ảo',
  'Rooftop',
  'Hẹn xem phòng',
  'Dùng Webie Tower cho tòa nhà của tôi',
  'Khác',
] as const;
const TOPICS = CONTACT_TOPICS;

/**
 * Form yêu cầu: chưa có API nhận yêu cầu, nên nút gửi mở ứng dụng email với nội dung soạn sẵn
 * gửi tới hộp thư Webie. Không lưu hay gửi dữ liệu đi đâu khác.
 */
export function ContactForm() {
  const [error, setError] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  // Điền sẵn nhu cầu và lời nhắn khi đến từ nút "Đăng ký" ở trang khác (đọc URL sau khi render để trang vẫn tĩnh).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const form = formRef.current;
    if (!form) return;
    const topic = params.get('topic');
    if (topic && (TOPICS as readonly string[]).includes(topic)) (form.elements.namedItem('topic') as HTMLSelectElement).value = topic;
    const note = params.get('note');
    if (note) (form.elements.namedItem('message') as HTMLTextAreaElement).value = note.slice(0, 300);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? '').trim();
    const next: Record<string, string> = {};
    if (!get('name')) next.name = 'Nhập tên để Webie biết xưng hô.';
    if (!get('phone') && !get('email')) next.phone = 'Để lại số điện thoại hoặc email để Webie liên hệ lại.';
    setError(next);
    if (Object.keys(next).length) return;

    const fields: [string, string][] = [
      ['Họ tên', get('name')],
      ['Điện thoại', get('phone')],
      ['Email', get('email')],
      ['Nhu cầu', get('topic')],
      ['Số chỗ', get('seats')],
      ['Dự kiến bắt đầu', get('start')],
    ];
    const lines = fields.filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`);
    if (get('message')) lines.push('', get('message'));
    const subject = `[Webie Tower] ${get('topic')} - ${get('name')}`;
    window.location.href = `mailto:${WEBIE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Họ tên" required error={error.name}>
        {(p) => <Input {...p} name="name" autoComplete="name" />}
      </Field>
      <Field label="Nhu cầu">
        {(p) => (
          <Select {...p} name="topic" defaultValue={TOPICS[0]}>
            {TOPICS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Số điện thoại" error={error.phone}>
        {(p) => <Input {...p} name="phone" type="tel" autoComplete="tel" inputMode="tel" />}
      </Field>
      <Field label="Email">
        {(p) => <Input {...p} name="email" type="email" autoComplete="email" />}
      </Field>
      <Field label="Số chỗ cần" hint="Bỏ trống nếu chưa biết">
        {(p) => <Input {...p} name="seats" type="number" min={1} inputMode="numeric" />}
      </Field>
      <Field label="Dự kiến bắt đầu" hint="Ví dụ: đầu tháng 1">
        {(p) => <Input {...p} name="start" />}
      </Field>
      <Field label="Lời nhắn" className="sm:col-span-2">
        {(p) => <Textarea {...p} name="message" rows={4} placeholder="Tòa hoặc khu vực muốn ngồi, giờ có thể ghé xem phòng..." />}
      </Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Button type="submit" size="lg">
          Soạn email gửi Webie
        </Button>
        <p className="text-sm text-muted">Mở ứng dụng email của bạn với nội dung đã điền sẵn, gửi tới {WEBIE.email}.</p>
      </div>
    </form>
  );
}
