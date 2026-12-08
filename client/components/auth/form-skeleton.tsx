import { Skeleton } from '@/components/ui';

/** Chỗ giữ form trong lúc trình duyệt dựng form (đọc ?next= chỉ làm được ở trình duyệt). */
export function FormSkeleton({ fields }: { fields: number }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="space-y-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="h-12 w-full" />
    </div>
  );
}
