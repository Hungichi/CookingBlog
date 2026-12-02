import { FiAlertCircle } from "react-icons/fi";

// Trang thai loi. Dung: <ErrorState message={error} onRetry={fetchData} />
export default function ErrorState({
  title = "Đã xảy ra lỗi",
  message = "Không tải được dữ liệu. Vui lòng thử lại.",
  onRetry,
  retryLabel = "Thử lại",
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 px-6 py-10 text-center"
    >
      <FiAlertCircle size={28} className="mb-3 text-red-500" />
      <p className="text-sm font-semibold text-red-700">{title}</p>
      <p className="mt-1 max-w-md text-sm text-red-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-md border border-red-300 bg-white px-4 py-1.5 text-sm text-red-700 hover:bg-red-100"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}