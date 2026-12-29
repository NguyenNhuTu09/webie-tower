import { DAY_SECONDS, nowSecondsVn } from './timeline';

/**
 * Đồng hồ của người trên sơ đồ, dùng chung giữa canvas (đọc / tiến giờ mỗi khung hình) và thanh tùy chọn
 * dưới sơ đồ. Giờ luôn chạy ở tốc độ thật: theo giờ hiện tại (Trực tiếp), hoặc từ giờ vừa kéo tới trên thanh trượt.
 * Thanh chỉ được báo đổi tối đa ~2,5 lần / giây.
 */
export class PeopleClock {
  /** Giây trong ngày đang xem */
  sec = nowSecondsVn();
  /** Theo giờ thật (Trực tiếp) */
  live = true;
  show = true;
  /** Số người đang có mặt, canvas cập nhật */
  count = 0;
  private version = 0;
  private lastEmit = 0;
  private readonly listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getSnapshot = () => this.version;

  private emit() {
    this.version++;
    this.lastEmit = performance.now();
    for (const l of this.listeners) l();
  }

  /** Tiến dt giây thật; gọi mỗi khung hình. Hết ngày thì quay về 00:00. */
  tick(dt: number, now = performance.now()) {
    this.sec = this.live ? nowSecondsVn() : (this.sec + dt) % DAY_SECONDS;
    if (now - this.lastEmit > 400) this.emit();
  }

  goLive() {
    this.live = true;
    this.sec = nowSecondsVn();
    this.emit();
  }
  /** Kéo thanh trượt: tua tới giờ đó, rồi người đi tiếp bình thường từ giờ đó. */
  scrub(sec: number) {
    this.live = false;
    this.sec = Math.max(0, Math.min(DAY_SECONDS - 1, sec));
    this.emit();
  }
  setShow(show: boolean) {
    this.show = show;
    this.emit();
  }
  setCount(count: number) {
    this.count = count;
  }
}
