'use client';

import { useEffect, useState } from 'react';
import { formatCountdown, holdSecondsLeft } from '@/lib/booking';
import { cn } from '@/lib/cn';

/** Đếm ngược tới hạn giữ chỗ; gọi onExpire một lần khi về 0 (để tải lại booking). */
export function HoldCountdown({
  holdExpiresAt,
  onExpire,
  className,
}: {
  holdExpiresAt: string;
  onExpire?: () => void;
  className?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  const seconds = holdSecondsLeft(holdExpiresAt, now);

  useEffect(() => {
    if (seconds <= 0) {
      onExpire?.();
      return;
    }
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
    // onExpire cố ý không nằm trong deps: chỉ cần gọi khi về 0.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  return (
    <span role="timer" aria-live="off" className={cn('font-display tabular-nums', seconds < 120 && 'text-danger', className)}>
      {formatCountdown(seconds)}
    </span>
  );
}
