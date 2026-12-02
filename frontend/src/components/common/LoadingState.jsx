// Trang thai dang tai. Dung: <LoadingState /> hoac <LoadingState message="Đang tải bài viết..." />
export default function LoadingState({ message = "Đang tải...", compact = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-center ${
        compact ? "py-6" : "py-16"
      }`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-gray-200 border-t-primary" />
      <p className="text-sm text-gray-500">{message}</p>
    </div>
  );
}