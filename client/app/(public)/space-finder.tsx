"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  DateInput,
  Field,
  PriceTag,
  Select,
  Skeleton,
  buttonClass,
} from "@/components/ui";
import { catalogApi } from "@/lib/api";
import type { PeriodUnit, Room } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatPeriod, formatVnd, PERIOD_LABELS } from "@/lib/format";
import {
  MAX_PERIOD_COUNT,
  PERIOD_UNITS,
  lowestPrice,
  priceFor,
  todayVn,
} from "@/lib/period";
import { queryKeys } from "@/lib/query-keys";

type Need = "seat" | "room";

/** Số phòng tối đa được kiểm tra chỗ trống, để trang chủ không gọi quá nhiều API. */
const MAX_ROOMS = 12;
/** Số kết quả hiện dưới ô tìm. */
const MAX_RESULTS = 4;

interface Match {
  room: Room;
  buildingName: string;
  floorName: string;
  /** Ghế trống trong cả kỳ (thuê ghế) hoặc sức chứa (thuê nguyên phòng) */
  free: number;
  unitPrice: number;
  href: string;
}

/**
 * Ô tìm chỗ ở hero: chọn ngày bắt đầu, kỳ thuê, ghế hay nguyên phòng, rồi hiện ngay các phòng
 * còn chỗ trong cả kỳ đó, rẻ nhất trước. Dữ liệu là chỗ trống thật từ API availability.
 */
export function SpaceFinder() {
  const today = todayVn();
  const [startDate, setStartDate] = useState(today);
  const [periodUnit, setPeriodUnit] = useState<PeriodUnit>("MONTH");
  const [periodCount, setPeriodCount] = useState(1);
  const [need, setNeed] = useState<Need>("seat");
  const period = { startDate, periodUnit, periodCount };

  const list = { page: 1, limit: 3 };
  const buildings = useQuery({
    queryKey: queryKeys.buildings.list(list),
    queryFn: ({ signal }) => catalogApi.listBuildings(list, signal),
  });
  const details = useQueries({
    queries: (buildings.data?.items ?? []).map((b) => ({
      queryKey: queryKeys.buildings.detail(b.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        catalogApi.getBuilding(b.id, signal),
    })),
  });
  const floors = details.flatMap((d) =>
    d.data
      ? d.data.floors
          .filter((f) => f.roomCount > 0)
          .map((f) => ({ floor: f, buildingName: d.data.name }))
      : [],
  );
  const roomLists = useQueries({
    queries: floors.map(({ floor }) => ({
      queryKey: queryKeys.floors.rooms(floor.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        catalogApi.listRooms(floor.id, signal),
    })),
  });
  const rooms = roomLists
    .flatMap((q, i) =>
      (q.data ?? [])
        .filter((r) => r.status === "ACTIVE")
        .map((room) => ({
          room,
          ...floors[i],
          floorName: floors[i].floor.name,
        })),
    )
    .slice(0, MAX_ROOMS);
  const roomDetails = useQueries({
    queries: rooms.map(({ room }) => ({
      queryKey: queryKeys.rooms.detail(room.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        catalogApi.getRoom(room.id, signal),
    })),
  });
  const availability = useQueries({
    queries: rooms.map(({ room }) => ({
      queryKey: queryKeys.rooms.availability(room.id, period),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        catalogApi.getRoomAvailability(room.id, period, signal),
      placeholderData: (prev: unknown) => prev as never,
    })),
  });

  const loading =
    buildings.isPending ||
    details.some((q) => q.isPending) ||
    roomLists.some((q) => q.isPending) ||
    roomDetails.some((q) => q.isPending) ||
    availability.some((q) => q.isPending);
  const failed =
    buildings.isError ||
    details.some((q) => q.isError) ||
    roomLists.some((q) => q.isError);
  const updating = availability.some((q) => q.isFetching);

  const matches: Match[] = [];
  rooms.forEach(({ room, buildingName, floorName }, i) => {
    const detail = roomDetails[i].data;
    const avail = availability[i].data;
    if (!detail || !avail) return;
    const query = new URLSearchParams({
      start: startDate,
      unit: periodUnit,
      count: String(periodCount),
    });
    if (need === "room") {
      const price = priceFor(room.prices, periodUnit);
      if (!room.isWholeRentable || !avail.wholeRoomAvailable || price === null)
        return;
      query.set("mode", "room");
      matches.push({
        room,
        buildingName,
        floorName,
        free: room.capacity,
        unitPrice: price,
        href: `/rooms/${room.id}?${query}`,
      });
    } else {
      const freeIds = new Set(
        avail.seats.filter((s) => s.available).map((s) => s.id),
      );
      const price = lowestPrice(
        detail.seats.filter((s) => freeIds.has(s.id)).map((s) => s.prices),
        periodUnit,
      );
      if (freeIds.size === 0 || price === null) return;
      matches.push({
        room,
        buildingName,
        floorName,
        free: freeIds.size,
        unitPrice: price,
        href: `/rooms/${room.id}?${query}`,
      });
    }
  });
  matches.sort((a, b) => a.unitPrice - b.unitPrice);

  const maxCount = MAX_PERIOD_COUNT[periodUnit];
  // Ngày cuối của kỳ lấy từ backend (availability.to), khớp cách tính tháng/năm theo lịch
  const endDate = availability.find((q) => q.data)?.data?.to;

  return (
    <div className="rounded-card border border-line bg-white shadow-card">
      <form
        className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5"
        onSubmit={(e) => e.preventDefault()}
      >
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 text-sm font-medium text-ink">
            Bạn cần
          </legend>
          <div className="inline-flex rounded-lg border border-line p-1">
            {(
              [
                ["seat", "Một ghế"],
                ["room", "Nguyên phòng"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={need === value}
                onClick={() => setNeed(value)}
                className={cn(
                  "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy",
                  need === value
                    ? "bg-navy text-white"
                    : "text-navy hover:bg-navy-50",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <Field label="Ngày bắt đầu">
          {(props) => (
            <DateInput
              {...props}
              value={startDate}
              min={today}
              onValueChange={(v) => setStartDate(v < today ? today : v)}
            />
          )}
        </Field>
        <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <Field label="Thuê">
            {(props) => (
              <Select
                {...props}
                value={periodCount}
                onChange={(e) => setPeriodCount(Number(e.target.value))}
              >
                {Array.from(
                  { length: Math.min(maxCount, 12) },
                  (_, i) => i + 1,
                ).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Theo">
            {(props) => (
              <Select
                {...props}
                value={periodUnit}
                onChange={(e) => {
                  const unit = e.target.value as PeriodUnit;
                  setPeriodUnit(unit);
                  setPeriodCount((c) => Math.min(c, MAX_PERIOD_COUNT[unit]));
                }}
              >
                {PERIOD_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {PERIOD_LABELS[unit]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </form>

      <div
        className="border-t border-line px-4 py-4 sm:px-5"
        aria-live="polite"
        aria-busy={loading || updating}
      >
        <p className="mb-3 text-sm text-muted">
          {formatPeriod(periodUnit, periodCount)}, từ {vnDate(startDate)}
          {endDate && ` đến hết ${vnDate(endDate)}`}
        </p>
        {failed ? (
          <p className="text-sm text-muted">
            Chưa tải được chỗ trống.{" "}
            <Link
              href="/buildings"
              className="font-semibold text-teal hover:underline"
            >
              Xem danh sách tòa nhà
            </Link>
          </p>
        ) : loading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        ) : matches.length === 0 ? (
          <p className="text-sm text-muted">
            {need === "room"
              ? "Không còn phòng nào trống nguyên kỳ này."
              : "Không còn ghế trống trong cả kỳ này."}{" "}
            Thử ngày bắt đầu khác hoặc kỳ ngắn hơn.
          </p>
        ) : (
          <ul
            className={cn(
              "divide-y divide-line transition-opacity",
              updating && "opacity-60",
            )}
          >
            {matches.slice(0, MAX_RESULTS).map((m) => (
              <li key={m.room.id}>
                <Link
                  href={m.href}
                  className="group -mx-2 flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-navy-50 focus-visible:outline-2 focus-visible:outline-navy"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-semibold text-navy group-hover:underline">
                      {m.room.name}
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {m.floorName}, {m.buildingName}
                    </span>
                    <span className="block text-sm text-teal sm:hidden">
                      {m.free} {need === "room" ? "chỗ ngồi" : "ghế trống"}
                    </span>
                  </span>
                  <span className="hidden text-right text-sm sm:block">
                    <span className="font-semibold tabular-nums text-teal">
                      {m.free}
                    </span>{" "}
                    <span className="text-muted">
                      {need === "room" ? "chỗ ngồi" : "ghế trống"}
                    </span>
                  </span>
                  <span className="min-w-32 shrink-0 text-right">
                    <span className="block text-sm">
                      {need === "seat" && (
                        <span className="text-muted">từ </span>
                      )}
                      <PriceTag amount={m.unitPrice} unit={periodUnit} />
                    </span>
                    {periodCount > 1 && (
                      <span className="block text-xs text-muted tabular-nums">
                        {formatVnd(m.unitPrice * periodCount)} cả kỳ
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!failed && !loading && matches.length > MAX_RESULTS && (
          <Link
            href="/buildings"
            className={cn(
              buttonClass({ variant: "ghost", size: "sm" }),
              "mt-2 -ml-3",
            )}
          >
            Còn {matches.length - MAX_RESULTS} phòng khác
          </Link>
        )}
      </div>
    </div>
  );
}

function vnDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
