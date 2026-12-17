'use client';

import { useEffect } from 'react';

/** Đặt cờ trên <html> khi đang ở khu giao diện tối, để nền body (phần kéo quá trang) cũng tối. Effect bị gỡ khi khu này bị ẩn. */
export function NightFlag() {
  useEffect(() => {
    document.documentElement.dataset.night = '';
    return () => {
      delete document.documentElement.dataset.night;
    };
  }, []);
  return null;
}
