import { useCallback, useEffect, useState } from "react";
import { FiEye, FiCheck, FiX, FiUser, FiFileText, FiCalendar, FiAlertCircle, FiMessageSquare } from "react-icons/fi";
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

const TABS = ["All", "Pending", "Resolved", "Dismissed"];
const TAB_TO_STATUS = { Pending: "pending", Resolved: "resolved", Dismissed: "dismissed" };
const statusColor = { pending: "yellow", resolved: "green", dismissed: "gray" };

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const formatDateTime = (d) =>
  new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

const toRow = (r) => ({ ...r, id: r._id });

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-400">
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</p>
        <div className="mt-0.5 text-sm text-gray-700">{children}</div>
      </div>
    </div>
  );
}

function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-black/5"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function ReportDetailModal({ report, onClose, onResolve, onDismiss }) {
  if (!report) return null;
  return (
    <Modal open onClose={onClose}>
      <div className="px-6 pt-6 pb-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Report Details</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors">
            <FiX size={20} />
          </button>
        </div>
      </div>

      <div className="px-6 pb-2 divide-y divide-gray-100">
        <DetailRow icon={FiFileText} label="Content Type">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
            {report.targetType}
          </span>
          <span className="ml-2 font-mono text-xs text-gray-400">#{String(report.targetId).slice(-8)}</span>
        </DetailRow>

        <DetailRow icon={FiUser} label="Reported By">
          <div className="flex items-center gap-2">
            {report.reporter?.avatar ? (
              <img src={report.reporter.avatar} alt="" className="h-6 w-6 rounded-full object-cover" />
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {(report.reporter?.username || "?").charAt(0).toUpperCase()}
              </div>
            )}
            <span className="font-medium">{report.reporter?.username || "Unknown"}</span>
          </div>
        </DetailRow>

        <DetailRow icon={FiAlertCircle} label="Reason">
          <p className="whitespace-pre-wrap break-words rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {report.reason}
          </p>
        </DetailRow>

        <DetailRow icon={FiCalendar} label="Status">
          <StatusBadge color={statusColor[report.status]}>{capitalize(report.status)}</StatusBadge>
        </DetailRow>

        {report.adminNote && (
          <DetailRow icon={FiMessageSquare} label="Admin Note">
            <p className="whitespace-pre-wrap break-words rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600 italic">
              {report.adminNote}
            </p>
          </DetailRow>
        )}

        <DetailRow icon={FiCalendar} label="Submitted">
          {formatDateTime(report.createdAt)}
        </DetailRow>
      </div>

      {report.status === "pending" && (
        <div className="flex gap-3 border-t border-gray-100 px-6 py-4">
          <button
            onClick={() => onResolve(report)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-700 transition-colors"
          >
            <FiCheck size={16} /> Resolve
          </button>
          <button
            onClick={() => onDismiss(report)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <FiX size={16} /> Dismiss
          </button>
        </div>
      )}

      {report.status !== "pending" && <div className="h-4" />}
    </Modal>
  );
}

function ActionModal({ report, action, onClose, onConfirm }) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!report || !action) return null;

  const isResolve = action === "resolved";
  const title = isResolve ? "Resolve Report" : "Dismiss Report";
  const description = isResolve
    ? "Mark this report as resolved. The reported content has been reviewed and appropriate action has been taken."
    : "Dismiss this report. The reported content does not violate any guidelines.";

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      await onConfirm(report, action, note.trim());
      onClose();
    } catch (err) {
      setError(typeof err === "string" ? err : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open onClose={onClose}>
      <div className="px-6 pt-6 pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-full ${isResolve ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-500"}`}>
              {isResolve ? <FiCheck size={20} /> : <FiX size={20} />}
            </div>
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors">
            <FiX size={20} />
          </button>
        </div>
        <p className="mt-3 text-sm text-gray-500">{description}</p>
      </div>

      <div className="px-6 py-4">
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Admin Note (optional)</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note for other admins..."
          rows={3}
          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
          autoFocus
        />
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      <div className="flex gap-3 border-t border-gray-100 px-6 py-4">
        <button
          onClick={onClose}
          disabled={submitting}
          className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-50 ${
            isResolve ? "bg-green-600 hover:bg-green-700" : "bg-gray-600 hover:bg-gray-700"
          }`}
        >
          {submitting ? "Submitting..." : isResolve ? "Resolve" : "Dismiss"}
        </button>
      </div>
    </Modal>
  );
}

export default function ReportManagement() {
  const [reports, setReports] = useState([]);
  const [tab, setTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewingReport, setViewingReport] = useState(null);
  const [actionReport, setActionReport] = useState(null);
  const [actionType, setActionType] = useState(null);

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

  const openAction = (report, status) => {
    setViewingReport(null);
    setActionReport(report);
    setActionType(status);
  };

  const handleConfirmAction = async (report, status, note) => {
    const res = await updateAdminReport(report.id, { status, adminNote: note });
    setReports((prev) =>
      prev
        .map((r) =>
          r.id === report.id ? { ...r, status: res.data.status, adminNote: res.data.adminNote } : r
        )
        .filter((r) => !TAB_TO_STATUS[tab] || r.status === TAB_TO_STATUS[tab])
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
          <button type="button" title="View details" onClick={() => setViewingReport(r)}
            className="text-gray-500 hover:text-gray-800 transition-colors">
            <FiEye />
          </button>
          {r.status === "pending" && (
            <>
              <button type="button" title="Resolve"
                onClick={() => openAction(r, "resolved")}
                className="text-green-600 hover:text-green-700 transition-colors">
                <FiCheck />
              </button>
              <button type="button" title="Dismiss"
                onClick={() => openAction(r, "dismissed")}
                className="text-red-600 hover:text-red-700 transition-colors">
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
        <DataTable columns={columns} data={reports} emptyMessage="No reports found." />
      )}

      <ReportDetailModal
        report={viewingReport}
        onClose={() => setViewingReport(null)}
        onResolve={(r) => openAction(r, "resolved")}
        onDismiss={(r) => openAction(r, "dismissed")}
      />

      <ActionModal
        report={actionReport}
        action={actionType}
        onClose={() => { setActionReport(null); setActionType(null); }}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
