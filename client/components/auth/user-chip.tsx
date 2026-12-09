import Link from 'next/link';

/** Chữ cái đầu của tên cuối (tên tiếng Việt: "Nguyễn Thị Lan" → "L"). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts[parts.length - 1]!.charAt(0).toUpperCase();
}

/** Tên + vòng chữ cái đầu, bấm vào mở trang Tài khoản. Dùng ở thanh trên cùng. */
export function UserChip({ name, role }: { name: string; role?: string }) {
  return (
    <Link href="/account" className="flex items-center gap-2.5 rounded-full py-1 pr-1 pl-3 text-sm hover:bg-navy-50" title="Tài khoản">
      <span className="hidden text-right leading-tight sm:block">
        <span className="block font-medium text-navy">{name}</span>
        {role && <span className="block text-xs text-muted">{role}</span>}
      </span>
      <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-navy font-display text-sm font-semibold text-white">
        {initialsOf(name)}
      </span>
      <span className="sr-only sm:hidden">Tài khoản của {name}</span>
    </Link>
  );
}
