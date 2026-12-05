import { FiInbox } from "react-icons/fi";

// Trang thai khong co du lieu.
// Dung: <EmptyState title="Chưa có bài viết" message="..." action={{ label: "Tạo bài", onClick }} />
export default function EmptyState({
  title = "Chưa có dữ liệu",
  message,
  icon: Icon = FiInbox,
  action,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "py-8" : "py-16"
      }`}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
        <Icon size={22} />
      </div>
      <p className="text-sm font-medium text-gray-700">{title}</p>
      {message && <p className="mt-1 max-w-sm text-sm text-gray-500">{message}</p>}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}