import {
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import Modal from "./Modal";

const VARIANT_CONFIG = {
  primary: {
    icon: InformationCircleIcon,
    iconBg: "bg-purple-50",
    iconColor: "text-brand-600",
    confirmBtn: "bg-brand-600 hover:bg-brand-700 focus-visible:ring-brand-600",
  },
  info: {
    icon: InformationCircleIcon,
    iconBg: "bg-purple-50",
    iconColor: "text-brand-600",
    confirmBtn: "bg-brand-600 hover:bg-brand-700 focus-visible:ring-brand-600",
  },
  warning: {
    icon: ExclamationTriangleIcon,
    iconBg: "bg-yellow-50",
    iconColor: "text-yellow-600",
    confirmBtn: "bg-yellow-600 hover:bg-yellow-700 focus-visible:ring-yellow-500",
  },
  danger: {
    icon: ExclamationCircleIcon,
    iconBg: "bg-red-50",
    iconColor: "text-red-600",
    confirmBtn: "bg-red-600 hover:bg-red-700 focus-visible:ring-red-500",
  },
};

const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText = "Cancel",
  variant = "primary",
  showCancel = true,
  loading = false,
  children,
}) => {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.primary;
  const Icon = config.icon;

  const resolvedTitle = title || (showCancel ? "Confirm Action" : "Notice");
  const resolvedConfirmText = confirmText || (showCancel ? "Confirm" : "OK");

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    } else {
      onClose?.();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? undefined : onClose}
      title={resolvedTitle}
      size="sm"
      closeOnBackdrop={!loading}
      closeOnEsc={!loading}
      showCloseButton={!loading}
    >
      <div className="p-6">
        <div className="flex items-start space-x-3">
          <div className={`flex-shrink-0 rounded-full p-2 ${config.iconBg}`}>
            <Icon className={`h-6 w-6 ${config.iconColor}`} />
          </div>
          <div className="flex-1 text-sm text-gray-600">
            {message && <p className="leading-relaxed">{message}</p>}
            {children}
          </div>
        </div>

        <div className="mt-6 flex justify-end space-x-3">
          {showCancel && (
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${config.confirmBtn}`}
          >
            {loading ? "Processing..." : resolvedConfirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmModal;
