import { DAY_SECONDS, nowSecondsVn } from './timeline';

export const SPEEDS = [10, 60, 300] as const;

/**
 * Đồng hồ của người trên sơ đồ, dùng chung giữa canvas (đọc / tiến giờ mỗi khung hình) và thanh tùy chọn
 * dưới sơ đồ (hiện giờ, kéo giờ, chạy nhanh). Thanh chỉ được báo đổi tối đa ~2,5 lần / giây.
 */
export class PeopleClock {
  /** Giây trong ngày đang xem */
  sec = nowSecondsVn();
  /** Theo giờ thật (Trực tiếp) */
  live = true;
  play = false;
  speed = 1;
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

  /** Tiến dt giây thật; gọi mỗi khung hình. */
  tick(dt: number, now = performance.now()) {
    if (this.live) this.sec = nowSecondsVn();
    else if (this.play) {
      this.sec += dt * this.speed;
      if (this.sec >= DAY_SECONDS - 1) {
        this.sec = DAY_SECONDS - 1;
        this.play = false;
        this.emit();
        return;
      }
    }
    if (now - this.lastEmit > 400) this.emit();
  }

  goLive() {
    this.play = false;
    this.live = true;
    this.speed = 1;
    this.sec = nowSecondsVn();
    this.emit();
  }
  scrub(sec: number) {
    this.live = false;
    this.sec = Math.max(0, Math.min(DAY_SECONDS - 1, sec));
    this.emit();
  }
  togglePlay() {
    if (this.play) this.play = false;
    else {
      this.live = false;
      if (this.speed === 1) this.speed = 60;
      // Đã tới cuối ngày thì chạy lại từ sáng
      if (this.sec >= DAY_SECONDS - 60) this.sec = 6 * 3600;
      this.play = true;
    }
    this.emit();
  }
  setSpeed(speed: number) {
    this.speed = speed;
    if (!this.play) this.togglePlay();
    else this.emit();
  }
  setShow(show: boolean) {
    this.show = show;
    this.emit();
  }
  setCount(count: number) {
    if (count === this.count) return;
    this.count = count;
  }
}
