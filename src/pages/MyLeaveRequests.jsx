import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CalendarIcon,
  PlusIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  ChatBubbleLeftIcon,
  UserCircleIcon,
  DocumentTextIcon,
  XMarkIcon,
  PencilIcon,
  EyeIcon,
} from "@heroicons/react/24/outline";
import LeaveRequestModal from "../components/LeaveRequests/LeaveRequestModal";
import EditLeaveRequestModal from "../components/LeaveRequests/EditLeaveRequestModal";
import Modal from "../components/Common/Modal";
import { Badge, Button, Card, EmptyState, Notice, PageHeader } from "../components/ui";
import api from "../api/config";

const getFileUrl = (fileUrl) => {
  if (!fileUrl) return null;
  // Cloudinary URLs are already full HTTPS URLs
  if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
    return fileUrl;
  }
  // Fallback for local development
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
  return `${baseUrl}${fileUrl}`;
};

// Helper function to check if medical certificate exists
const hasMedicalCertificate = (request) => {
  const url = request.medical_certificate_url;
  if (!url) return false;
  if (typeof url === "string") {
    if (
      url === "true" ||
      url === "false" ||
      url === "t" ||
      url === "f" ||
      url === "1" ||
      url === "0"
    ) {
      return false;
    }
    if (url === "" || url === "null" || url === "NULL") {
      return false;
    }
    return url.startsWith("http") || url.startsWith("/uploads");
  }
  return false;
};

const MyLeaveRequests = () => {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Arriving from the dashboard's "Request leave" button opens the form right away
  useEffect(() => {
    if (location.state?.openNew) {
      setShowModal(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [feedback, setFeedback] = useState(null);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const fetchLeaveRequests = async () => {
    setLoading(true);
    try {
      const response = await api.get("/leave/requests");
      setLeaveRequests(response.data.leaveRequests);

      const requests = response.data.leaveRequests;
      setStats({
        pending: requests.filter(
          (r) => r.status === "pending" || r.status === "pending_supervisor"
        ).length,
        approved: requests.filter((r) => r.status === "approved").length,
        rejected: requests.filter((r) => r.status === "rejected").length,
        total: requests.length,
      });
    } catch (error) {
      console.error("Error fetching leave requests:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (request) => {
    setSelectedRequest(request);
    setShowEditModal(true);
  };

  const handleEditSuccess = () => {
    setShowEditModal(false);
    setSelectedRequest(null);
    fetchLeaveRequests();
    setFeedback({ type: "success", message: "Leave request updated successfully!" });
    setTimeout(() => setFeedback(null), 5000);
  };

  // A request can still be edited while it is waiting for the supervisor or the admin
  const isEditable = (status) => status === "pending" || status === "pending_supervisor";

  const getStatusBadge = (status, request) => {
    switch (status) {
      case "pending_supervisor":
        return <Badge tone="info">Waiting for supervisor</Badge>;
      case "approved":
        return <Badge tone="ok">Approved</Badge>;
      case "pending":
        return (
          <Badge tone="warn">
            {request?.supervisor_decision === "approved" ? "Waiting for admin" : "Pending"}
          </Badge>
        );
      case "rejected":
        return (
          <Badge tone="bad">
            {request?.supervisor_decision === "rejected" ? "Rejected by supervisor" : "Rejected"}
          </Badge>
        );
      default:
        return null;
    }
  };

  const getPayTypeBadge = (payType, status) => {
    if (status !== "approved") return null;
    if (!payType || payType === "pending") return null;

    return payType === "with_pay" ? (
      <Badge tone="info" className="ml-2">With Pay</Badge>
    ) : (
      <Badge tone="mute" className="ml-2">Without Pay</Badge>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const calculateDays = (start, end) => {
    const diffTime = Math.abs(new Date(end) - new Date(start));
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowDetailsModal(true);
  };

  const getApproverName = (request) => {
    if (request.approved_by_name) {
      return request.approved_by_name;
    }
    return request.approved_by ? "Admin" : "N/A";
  };

  const filteredRequests = leaveRequests.filter((r) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "pending") {
      return r.status === "pending" || r.status === "pending_supervisor";
    }
    return r.status === statusFilter;
  });

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-brand-200 bg-brand-100">
        <div className="text-center">
          <ArrowPathIcon className="mx-auto mb-4 h-12 w-12 animate-spin text-brand-600" />
          <p className="text-gray-500">Loading leave requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CalendarIcon}
        title="My Leave Requests"
        subtitle="Manage and track your leave requests"
        actions={<Button icon={PlusIcon} onClick={() => setShowModal(true)}>New Leave Request</Button>}
      />

      {/* Inline Feedback Banner */}
      {feedback && (
        <Notice tone={feedback.type === "error" ? "bad" : "ok"}>
          <span className="flex items-center justify-between gap-3">
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="rounded p-1 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </span>
        </Notice>
      )}

      {/* Stats Cards (interactive status filters) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 md:gap-4">
        {[
          { key: "all", label: "Total Requests", value: stats.total, icon: CalendarIcon, tile: "bg-brand-100 text-brand-600", ring: "ring-brand-600", toggle: false },
          { key: "pending", label: "Pending", value: stats.pending, icon: ClockIcon, tile: "bg-amber-100 text-amber-700", ring: "ring-amber-600", toggle: true },
          { key: "approved", label: "Approved", value: stats.approved, icon: CheckCircleIcon, tile: "bg-green-100 text-green-700", ring: "ring-green-600", toggle: true },
          { key: "rejected", label: "Rejected", value: stats.rejected, icon: XCircleIcon, tile: "bg-red-100 text-red-700", ring: "ring-red-600", toggle: true },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatusFilter(t.toggle && statusFilter === t.key ? "all" : t.key)}
            aria-pressed={statusFilter === t.key}
            className={`flex items-center gap-3 rounded-2xl border border-brand-200 bg-white p-4 text-left shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 md:p-5 ${
              statusFilter === t.key ? `ring-2 ${t.ring}` : ""
            }`}
          >
            <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${t.tile}`}>
              <t.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium text-gray-600 md:text-sm">{t.label}</span>
              <span className="block text-xl font-bold tabular-nums text-gray-900 md:text-2xl">{t.value}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Leave Requests Section */}
      <div className="overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-brand-200/50 bg-brand-50 px-4 md:px-6 py-3 md:py-4">
          <h2 className="text-base md:text-lg font-semibold text-gray-800">
            Leave Request History
            {statusFilter !== "all" && (
              <span className="ml-2 text-xs font-normal text-gray-500">
                ({statusFilter})
              </span>
            )}
          </h2>
          {statusFilter !== "all" && (
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className="text-xs font-medium text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded"
            >
              Show all
            </button>
          )}
        </div>

        {filteredRequests.length === 0 ? (
          <EmptyState
            icon={CalendarIcon}
            title={
              leaveRequests.length === 0
                ? "No leave requests found"
                : `No ${statusFilter} leave requests found`
            }
            action={
              leaveRequests.length === 0 ? (
                <Button variant="secondary" size="sm" onClick={() => setShowModal(true)}>
                  Create your first leave request
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => setStatusFilter("all")}>
                  Show all requests
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Mobile view - Card layout */}
            <div className="block md:hidden divide-y divide-brand-200/50">
              {filteredRequests.map((request) => (
                <div
                  key={request.id}
                  className="p-4 hover:bg-brand-50 transition-colors"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleViewDetails(request)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleViewDetails(request);
                      }
                    }}
                    className="cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  >
                    {/* Header with Leave Type, Pay Type (if approved), and Status */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center flex-wrap gap-1">
                        <CalendarIcon className="h-5 w-5 text-brand-600" />
                        <span className="font-medium text-gray-900">
                          {request.leave_type}
                        </span>
                        {getPayTypeBadge(
                          request.leave_pay_type,
                          request.status,
                        )}
                      </div>
                      {getStatusBadge(request.status, request)}
                    </div>

                    {/* Leave Details Grid */}
                    <div className="space-y-2 mb-3">
                      <div>
                        <p className="text-xs text-gray-500">Duration</p>
                        <p className="text-sm text-gray-800">
                          {formatDate(request.start_date)} -{" "}
                          {formatDate(request.end_date)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Days</p>
                        <p className="text-sm font-medium text-gray-800">
                          {calculateDays(request.start_date, request.end_date)}{" "}
                          days
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Reason</p>
                        <p className="text-sm text-gray-600 break-words">
                          {request.reason || "-"}
                        </p>
                      </div>
                      {/* Medical Certificate */}
                      {request.leave_type === "Sick Leave" && (
                        <div>
                          <p className="text-xs text-gray-500">
                            Medical Certificate
                          </p>
                          {hasMedicalCertificate(request) ? (
                            <a
                              href={getFileUrl(request.medical_certificate_url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-sm text-green-600 hover:text-green-800 mt-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <DocumentTextIcon className="h-4 w-4 mr-1" />
                              View Attachment
                            </a>
                          ) : (
                            <p className="text-sm text-gray-500 mt-1">
                              Not uploaded
                            </p>
                          )}
                        </div>
                      )}

                      {/* Show Approval Notes for Approved requests */}
                      {request.status === "approved" &&
                        request.approval_notes && (
                          <div className="mt-2 rounded-lg bg-blue-50 p-2">
                            <div className="flex items-start space-x-2">
                              <ChatBubbleLeftIcon className="mt-0.5 h-3 w-3 text-blue-500" />
                              <p className="text-xs text-blue-700">
                                {request.approval_notes}
                              </p>
                            </div>
                          </div>
                        )}

                      <div>
                        <p className="text-xs text-gray-500">Date Filed</p>
                        <p className="text-xs text-gray-400">
                          {formatDate(request.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons - Outside the clickable area */}
                  <div className="flex justify-end space-x-2 pt-2 border-t border-brand-200/50 mt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(request);
                      }}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                      title="View Details"
                      aria-label={`View details for ${request.leave_type}`}
                    >
                      <EyeIcon className="h-5 w-5" />
                    </button>
                    {isEditable(request.status) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(request);
                        }}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 text-green-600 hover:text-green-800 hover:bg-green-50 rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                        title="Edit Request"
                        aria-label={`Edit ${request.leave_type} request`}
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop view - Table */}
            {/* Desktop view - Optimized Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-brand-200/50">
                <thead className="bg-brand-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Leave Details
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Duration
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Info
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-200/50 bg-white">
                  {filteredRequests.map((request) => (
                    <tr
                      key={request.id}
                      tabIndex={0}
                      className="transition hover:bg-brand-50 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600"
                      onClick={() => handleViewDetails(request)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleViewDetails(request);
                        }
                      }}
                    >
                      {/* Leave Details - Combined Type + Reason */}
                      <td className="px-4 py-4">
                        <div className="flex items-center">
                          <div className="flex-shrink-0">
                            <div
                              className={`h-9 w-9 rounded-full flex items-center justify-center ${
                                request.leave_type === "Sick Leave"
                                  ? "bg-green-100"
                                  : request.leave_type === "Vacation Leave"
                                    ? "bg-blue-100"
                                    : request.leave_type === "Emergency Leave"
                                      ? "bg-red-100"
                                      : "bg-purple-100"
                              }`}
                            >
                              <CalendarIcon
                                className={`h-5 w-5 ${
                                  request.leave_type === "Sick Leave"
                                    ? "text-green-600"
                                    : request.leave_type === "Vacation Leave"
                                      ? "text-blue-600"
                                      : request.leave_type === "Emergency Leave"
                                        ? "text-red-600"
                                        : "text-purple-600"
                                }`}
                              />
                            </div>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900">
                              {request.leave_type}
                            </p>
                            <p
                              className="text-xs text-gray-500 truncate max-w-[200px]"
                              title={request.reason}
                            >
                              {request.reason || "No reason provided"}
                            </p>
                            {/* Medical Certificate Indicator */}
                            {request.leave_type === "Sick Leave" &&
                              hasMedicalCertificate(request) && (
                                <span className="inline-flex items-center mt-1 text-xs text-green-600">
                                  <DocumentTextIcon className="h-3 w-3 mr-0.5" />
                                  Med Cert attached
                                </span>
                              )}
                          </div>
                        </div>
                      </td>

                      {/* Duration - Start/End + Days */}
                      <td className="px-4 py-4">
                        <div className="text-sm text-gray-900">
                          {formatDate(request.start_date)}
                        </div>
                        <div className="text-xs text-gray-400">
                          to {formatDate(request.end_date)}
                        </div>
                        <div className="text-xs font-medium text-gray-500 mt-1">
                          {calculateDays(request.start_date, request.end_date)}{" "}
                          days
                        </div>
                      </td>

                      {/* Status + Pay Type */}
                      <td className="px-4 py-4">
                        <div>{getStatusBadge(request.status, request)}</div>
                        {request.status === "approved" &&
                          request.leave_pay_type &&
                          request.leave_pay_type !== "pending" && (
                            <div className="mt-1">
                              {getPayTypeBadge(
                                request.leave_pay_type,
                                request.status,
                              )}
                            </div>
                          )}
                      </td>

                      {/* Info - Approval Notes + Date Filed + Pay Type */}
                      <td className="px-4 py-4">
                        {/* Approval Notes (if any) */}
                        {request.status === "approved" &&
                          request.approval_notes && (
                            <div className="flex items-start mb-2">
                              <ChatBubbleLeftIcon className="h-3 w-3 text-blue-500 mr-1 mt-0.5 flex-shrink-0" />
                              <span
                                className="text-xs text-gray-500 truncate max-w-[180px]"
                                title={request.approval_notes}
                              >
                                {request.approval_notes}
                              </span>
                            </div>
                          )}
                        {/* Date Filed */}
                        <div className="text-xs text-gray-400">
                          Filed: {formatDate(request.created_at)}
                        </div>
                        {/* Date adjusted indicator */}
                        {request.dates_adjusted_by_admin && (
                          <div className="text-xs text-amber-600 mt-1">
                            Dates adjusted
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDetails(request);
                          }}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition mx-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                          title="View Details"
                          aria-label={`View details for ${request.leave_type}`}
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        {isEditable(request.status) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(request);
                            }}
                            className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-50 rounded-lg transition mx-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                            title="Edit Request"
                            aria-label={`Edit ${request.leave_type} request`}
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Leave Request Modal */}
      <LeaveRequestModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => {
          setShowModal(false);
          fetchLeaveRequests();
        }}
      />

      {/* Edit Leave Request Modal */}
      <EditLeaveRequestModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedRequest(null);
        }}
        onSuccess={handleEditSuccess}
        leaveRequest={selectedRequest}
      />

      {/* Details Modal for Mobile/Desktop View */}
      <Modal
        isOpen={showDetailsModal && !!selectedRequest}
        onClose={() => setShowDetailsModal(false)}
        title="Leave Request Details"
        size="lg"
      >
        {selectedRequest && (
          <div className="p-6">

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="text-gray-500">Leave Type:</div>
                <div className="font-medium text-gray-800">
                  {selectedRequest.leave_type}
                </div>

                <div className="text-gray-500">Status:</div>
                <div>{getStatusBadge(selectedRequest.status, selectedRequest)}</div>

                {selectedRequest.status === "approved" && (
                  <>
                    <div className="text-gray-500">Pay Type:</div>
                    <div className="font-medium">
                      {selectedRequest.leave_pay_type === "with_pay" ? (
                        <span className="text-green-600">With Pay</span>
                      ) : (
                        <span className="text-gray-600">Without Pay</span>
                      )}
                    </div>
                  </>
                )}

                <div className="text-gray-500">Duration:</div>
                <div className="font-medium text-gray-800">
                  {formatDate(selectedRequest.start_date)} -{" "}
                  {formatDate(selectedRequest.end_date)}
                </div>

                <div className="text-gray-500">Total Days:</div>
                <div className="font-medium text-gray-800">
                  {calculateDays(
                    selectedRequest.start_date,
                    selectedRequest.end_date,
                  )}{" "}
                  days
                </div>

                <div className="text-sm text-gray-500">Regular Day(s) Off:</div>
                <div className="text-sm font-medium text-gray-800">
                  {selectedRequest.regular_days_off || "Not specified"}
                </div>

                <div className="text-gray-500">Reason:</div>
                <div className="text-gray-700 break-words">
                  {selectedRequest.reason || "No reason provided"}
                </div>

                <div className="text-gray-500">Date Filed:</div>
                <div className="text-gray-600">
                  {formatDateTime(selectedRequest.created_at)}
                </div>
              </div>

              {(selectedRequest.status === "approved" ||
                selectedRequest.status === "rejected") && (
                <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <h4 className="mb-3 text-sm font-semibold text-gray-700">
                    Approval Details
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start">
                      <UserCircleIcon className="mr-2 h-4 w-4 text-gray-400 mt-0.5" />
                      <div>
                        <span className="text-gray-500">Approved by:</span>
                        <span className="ml-2 font-medium text-gray-800">
                          {getApproverName(selectedRequest)}
                        </span>
                      </div>
                    </div>

                    {selectedRequest.updated_at &&
                      selectedRequest.status === "approved" && (
                        <div className="flex items-start">
                          <ClockIcon className="mr-2 h-4 w-4 text-gray-400 mt-0.5" />
                          <div>
                            <span className="text-gray-500">Approved on:</span>
                            <span className="ml-2 text-gray-600">
                              {formatDateTime(selectedRequest.updated_at)}
                            </span>
                          </div>
                        </div>
                      )}

                    {selectedRequest.approval_notes && (
                      <div className="mt-2 rounded-lg bg-blue-50 p-3">
                        <div className="flex items-start">
                          <DocumentTextIcon className="mr-2 h-4 w-4 text-blue-500 mt-0.5" />
                          <div>
                            <p className="text-xs font-medium text-blue-700 mb-1">
                              Approval Notes:
                            </p>
                            <p className="text-sm text-blue-800">
                              {selectedRequest.approval_notes}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Show original vs adjusted dates if dates were modified by admin */}
                    {selectedRequest.dates_adjusted_by_admin && (
                      <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
                        <div className="flex items-start space-x-2">
                          <CalendarIcon className="h-4 w-4 text-yellow-600 mt-0.5" />
                          <div>
                            <p className="text-xs font-medium text-yellow-700 mb-1">
                              {" "}
                              Dates Adjusted by Admin
                            </p>
                            <div className="text-sm">
                              <p className="text-gray-600">
                                <span className="line-through text-gray-400">
                                  Original Request:{" "}
                                  {formatDate(
                                    selectedRequest.original_start_date,
                                  )}{" "}
                                  -{" "}
                                  {formatDate(
                                    selectedRequest.original_end_date,
                                  )}
                                </span>
                              </p>
                              <p className="text-green-700 font-medium mt-1">
                                Adjusted to:{" "}
                                {formatDate(selectedRequest.start_date)} -{" "}
                                {formatDate(selectedRequest.end_date)}
                              </p>
                              {selectedRequest.adjustment_reason && (
                                <p className="text-xs text-gray-600 mt-2">
                                  <strong>Reason for adjustment:</strong>{" "}
                                  {selectedRequest.adjustment_reason}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedRequest.medical_certificate && (
                      <div className="mt-2 rounded-lg bg-yellow-50 p-2">
                        <p className="text-xs text-yellow-700">
                          ⚠️ Medical Certificate required for this sick leave.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Medical Certificate Section - For Sick Leave */}
              {selectedRequest.leave_type === "Sick Leave" && (
                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <div className="flex items-start space-x-2">
                    <DocumentTextIcon className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-800">
                        Medical Certificate
                      </p>
                      {hasMedicalCertificate(selectedRequest) ? (
                        <div className="mt-2">
                          <p className="text-xs text-blue-700 mb-2">
                            Your medical certificate has been uploaded.
                          </p>
                          <a
                            href={getFileUrl(
                              selectedRequest.medical_certificate_url,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition"
                          >
                            <DocumentTextIcon className="h-4 w-4 mr-2" />
                            View Medical Certificate
                          </a>
                          {selectedRequest.medical_certificate_filename && (
                            <p className="text-xs text-gray-500 mt-2">
                              Filename:{" "}
                              {selectedRequest.medical_certificate_filename}
                              {selectedRequest.medical_certificate_size && (
                                <span className="ml-1">
                                  (
                                  {(
                                    selectedRequest.medical_certificate_size /
                                    1024 /
                                    1024
                                  ).toFixed(2)}{" "}
                                  MB)
                                </span>
                              )}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="mt-2">
                          <p className="text-sm text-amber-700">
                            ⚠️ No medical certificate uploaded for this sick
                            leave.
                          </p>
                          {isEditable(selectedRequest.status) && (
                            <p className="text-xs text-amber-600 mt-1">
                              You can edit this request to upload a medical
                              certificate.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {selectedRequest.supervisor_decision && (
                <div className="mt-4 rounded-lg bg-blue-50 p-3">
                  <p className="text-xs font-medium text-blue-700 mb-1">
                    Supervisor{" "}
                    {selectedRequest.supervisor_decision === "approved" ? "approved" : "rejected"}
                    {selectedRequest.supervisor_first_name &&
                      ` (${selectedRequest.supervisor_first_name} ${selectedRequest.supervisor_last_name || ""})`}
                  </p>
                  {selectedRequest.supervisor_notes && (
                    <p className="text-sm text-blue-800">{selectedRequest.supervisor_notes}</p>
                  )}
                </div>
              )}

              {isEditable(selectedRequest.status) && (
                <div className="mt-4 rounded-lg bg-yellow-50 p-3 text-center">
                  <ClockIcon className="mx-auto mb-1 h-5 w-5 text-yellow-500" />
                  <p className="text-sm text-yellow-700">
                    {selectedRequest.status === "pending_supervisor"
                      ? "Your request is waiting for your department supervisor, then the admin. You will be notified at each step."
                      : selectedRequest.supervisor_decision === "approved"
                      ? "Your supervisor approved this. It is now waiting for the admin. You will be notified once processed."
                      : "Your request is pending approval. You will be notified once processed."}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              {isEditable(selectedRequest.status) && (
                <Button
                  variant="secondary"
                  icon={PencilIcon}
                  onClick={() => {
                    setShowDetailsModal(false);
                    handleEdit(selectedRequest);
                  }}
                >
                  Edit Request
                </Button>
              )}
              <Button onClick={() => setShowDetailsModal(false)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MyLeaveRequests;
