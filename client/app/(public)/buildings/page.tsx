import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BuildingGridSkeleton } from '../featured-buildings';
import { BuildingList } from './building-list';

export const metadata: Metadata = {
  title: 'Tòa nhà',
  description: 'Các tòa nhà của Webie Tower, số ghế còn trống và giá thuê theo ngày, tuần, tháng hoặc năm.',
  alternates: { canonical: '/buildings' },
};

export default function BuildingsPage() {
  return (
    <div className="mx-auto w-full max-w-[96rem] py-10 px-5 sm:px-8 lg:px-12">
      <h1 className="text-3xl font-semibold text-navy sm:text-4xl">Tòa nhà</h1>
      <p className="mt-2 text-muted">Chọn tòa để xem các tầng, phòng và ghế còn trống.</p>
      <Suspense fallback={<div className="mt-8"><BuildingGridSkeleton count={6} /></div>}>
        <BuildingList />
      </Suspense>
    </div>
  );
}
