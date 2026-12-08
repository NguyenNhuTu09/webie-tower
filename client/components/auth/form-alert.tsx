/** Lỗi chung của cả form (sai mật khẩu, email đã dùng...) */
export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-lg border border-danger/20 bg-danger-50 px-3 py-2 text-sm text-danger">
      {message}
    </div>
  );
}
