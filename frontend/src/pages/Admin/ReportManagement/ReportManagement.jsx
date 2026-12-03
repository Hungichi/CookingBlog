import { useCallback, useEffect, useState } from "react";
import { FiEye, FiCheck, FiX } from "react-icons/fi";
import DataTable from "../../../components/admin/DataTable";
import StatusBadge from "../../../components/admin/StatusBadge";
import FilterTabs from "../../../components/admin/FilterTabs";
import {
  getAdminReports,
  updateAdminReport,
  getErrorMessage,
} from "../../../services/adminService";
import LoadingState from "../../../components/common/LoadingState";
import ErrorState from "../../../components/common/ErrorState";

// Ten tab hien thi -> gia tri status ma backend dung
const TABS = ["All", "Pending", "Resolved", "Dismissed"];
const TAB_TO_STATUS = { Pending: "pending", Resolved: "resolved", Dismissed: "dismissed" };
const statusColor = { pending: "yellow", resolved: "green", dismissed: "gray" };

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// DataTable dung row.id lam key, backend tra ve _id
const toRow = (r) => ({ ...r, id: r._id });

export default function ReportManagement() {
  const [reports, setReports] = useState([]);
  const [tab, setTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = TAB_TO_STATUS[tab] ? { status: TAB_TO_STATUS[tab] } : {};
      const res = await getAdminReports(params);
      setReports(res.data.map(toRow));
    } catch (err) {
      setError(getErrorMessage(err));
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Xu ly bao cao: resolved hoac dismissed, kem ghi chu cua admin (khong bat buoc)
  const updateStatus = async (report, status) => {
    const label = status === "resolved" ? "XỬ LÝ" : "BỎ QUA";
    const note = window.prompt(`${label} báo cáo này.\nGhi chú cho admin khác (có thể để trống):`, "");
    if (note === null) return; // bam Cancel thi khong lam gi
    try {
      const res = await updateAdminReport(report.id, { status, adminNote: note.trim() });
      setReports((prev) =>
        prev
          .map((r) =>
            r.id === report.id ? { ...r, status: res.data.status, adminNote: res.data.adminNote } : r
          )
          // dang loc theo tab thi bo bao cao khong con khop tab
          .filter((r) => !TAB_TO_STATUS[tab] || r.status === TAB_TO_STATUS[tab])
      );
    } catch (err) {
      alert(getErrorMessage(err));
    }
  };

  // Xem chi tiet bao cao
  const viewReport = (report) => {
    alert(
      [
        `Loại nội dung: ${report.targetType}`,
        `ID nội dung: ${report.targetId}`,
        `Người báo cáo: ${report.reporter?.username || "—"}`,
        `Lý do: ${report.reason}`,
        `Trạng thái: ${capitalize(report.status)}`,
        `Ghi chú admin: ${report.adminNote || "—"}`,
        `Ngày gửi: ${formatDate(report.createdAt)}`,
      ].join("\n")
    );
  };

  const columns = [
    {
      key: "content",
      label: "Content",
      render: (r) => `${r.targetType} #${String(r.targetId).slice(-6)}`,
    },
    { key: "reporter", label: "Reporter", render: (r) => r.reporter?.username || "—" },
    { key: "reason", label: "Reason" },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusBadge color={statusColor[r.status]}>{capitalize(r.status)}</StatusBadge>,
    },
    {
      key: "adminNote",
      label: "Admin Note",
      render: (r) =>
        r.adminNote ? (
          <span className="block max-w-[200px] truncate text-gray-600" title={r.adminNote}>
            {r.adminNote}
          </span>
        ) : (
          <span className="text-gray-300">—</span>
        ),
    },
    { key: "createdAt", label: "Date", render: (r) => formatDate(r.createdAt) },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-3">
          <button type="button" title="Xem" onClick={() => viewReport(r)}
            className="text-gray-500 hover:text-gray-800">
            <FiEye />
          </button>
          {r.status === "pending" && (
            <>
              <button type="button" title="Xử lý (Resolve)"
                onClick={() => updateStatus(r, "resolved")}
                className="text-green-600 hover:text-green-700">
                <FiCheck />
              </button>
              <button type="button" title="Bỏ qua (Dismiss)"
                onClick={() => updateStatus(r, "dismissed")}
                className="text-red-600 hover:text-red-700">
                <FiX />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Report Management</h1>
        <FilterTabs options={TABS} value={tab} onChange={setTab} />
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReports} />
      ) : (
        <DataTable columns={columns} data={reports} emptyMessage="Không có báo cáo nào." />
      )}
    </div>
  );
}