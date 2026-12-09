import Image, { type ImageProps } from 'next/image';
import type { Photo as PhotoAsset } from '@/lib/media';

/** `alt` mặc định lấy từ ảnh; truyền alt="" khi ảnh chỉ để trang trí (vd. trong thẻ đã có tên). */
type PhotoProps = Omit<ImageProps, 'src' | 'alt' | 'width' | 'height'> & { photo: PhotoAsset; alt?: string };

/**
 * Ảnh trên Cloudinary qua next/image (loader trong lib/cloudinary-loader.ts).
 * Truyền `fill` + `sizes` khi ảnh phủ khung cha; nếu không, dùng kích thước gốc để giữ tỉ lệ.
 */
export function Photo({ photo, fill, alt = photo.alt, ...props }: PhotoProps) {
  return fill ? (
    <Image src={photo.id} alt={alt} fill {...props} />
  ) : (
    <Image src={photo.id} alt={alt} width={photo.width} height={photo.height} {...props} />
  );
}
