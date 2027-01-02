import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import {
  PencilIcon,
  EnvelopeIcon,
  PhoneIcon,
  BriefcaseIcon,
  CalendarIcon,
  MapPinIcon,
  UserGroupIcon,
  CheckBadgeIcon,
  XMarkIcon,
  KeyIcon,
  IdentificationIcon,
  DocumentTextIcon,
  CakeIcon,
  PhotoIcon,
  CameraIcon,
  UserIcon,
  AdjustmentsHorizontalIcon,
  CheckCircleIcon,
  PaintBrushIcon,
  SwatchIcon,
  TrashIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import { getEmployeeById, updateEmployee, updateAboutMe, updateAvatarConfig } from "../api/employees";
import { uploadAvatar, deleteAvatar } from "../api/auth";
import ChangePasswordModal from "../components/Profile/ChangePasswordModal";
import Modal from "../components/Common/Modal";
import ConfirmModal from "../components/Common/ConfirmModal";
import EmployeeAvatar from "../components/Common/EmployeeAvatar";
import { buildJonnaAvatarUrl } from "../utils/jonnaAvatar";

const themes = [
  {
    name: "Ocean Blue",
    value: "ocean",
    primary: "from-blue-600 to-blue-700",
    primarySolid: "bg-blue-600",
    primaryHover: "hover:bg-blue-700",
    accent: "from-blue-500 to-blue-600",
    accentSolid: "bg-blue-500",
    button: "bg-blue-600",
    buttonHover: "hover:bg-blue-700",
    cardBorder: "border-blue-100",
    statGradient: "from-blue-500 to-blue-600",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
  },
  {
    name: "Sunset Orange",
    value: "sunset",
    primary: "from-orange-600 to-red-700",
    primarySolid: "bg-orange-600",
    primaryHover: "hover:bg-orange-700",
    accent: "from-orange-500 to-red-600",
    accentSolid: "bg-orange-500",
    button: "bg-orange-600",
    buttonHover: "hover:bg-orange-700",
    cardBorder: "border-orange-100",
    statGradient: "from-orange-500 to-red-600",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
  },
  {
    name: "Forest Green",
    value: "forest",
    primary: "from-green-700 to-emerald-700",
    primarySolid: "bg-green-700",
    primaryHover: "hover:bg-green-800",
    accent: "from-green-600 to-emerald-600",
    accentSolid: "bg-green-600",
    button: "bg-green-600",
    buttonHover: "hover:bg-green-700",
    cardBorder: "border-green-100",
    statGradient: "from-green-600 to-emerald-600",
    iconBg: "bg-green-100",
    iconColor: "text-green-600",
  },
  {
    name: "Royal Purple",
    value: "purple",
    primary: "from-purple-600 to-indigo-700",
    primarySolid: "bg-purple-600",
    primaryHover: "hover:bg-purple-700",
    accent: "from-purple-500 to-indigo-600",
    accentSolid: "bg-purple-500",
    button: "bg-purple-600",
    buttonHover: "hover:bg-purple-700",
    cardBorder: "border-purple-100",
    statGradient: "from-purple-500 to-indigo-600",
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
  },
  {
    name: "Rose Pink",
    value: "rose",
    primary: "from-rose-600 to-pink-700",
    primarySolid: "bg-rose-600",
    primaryHover: "hover:bg-rose-700",
    accent: "from-rose-500 to-pink-600",
    accentSolid: "bg-rose-500",
    button: "bg-rose-600",
    buttonHover: "hover:bg-rose-700",
    cardBorder: "border-rose-100",
    statGradient: "from-rose-500 to-pink-600",
    iconBg: "bg-rose-100",
    iconColor: "text-rose-600",
  },
  {
    name: "Teal Dreams",
    value: "teal",
    primary: "from-teal-600 to-cyan-700",
    primarySolid: "bg-teal-600",
    primaryHover: "hover:bg-teal-700",
    accent: "from-teal-500 to-cyan-600",
    accentSolid: "bg-teal-500",
    button: "bg-teal-600",
    buttonHover: "hover:bg-teal-700",
    cardBorder: "border-teal-100",
    statGradient: "from-teal-500 to-cyan-600",
    iconBg: "bg-teal-100",
    iconColor: "text-teal-600",
  },
  {
    name: "Midnight",
    value: "midnight",
    primary: "from-slate-700 to-gray-800",
    primarySolid: "bg-slate-700",
    primaryHover: "hover:bg-slate-800",
    accent: "from-slate-600 to-gray-700",
    accentSolid: "bg-slate-600",
    button: "bg-slate-600",
    buttonHover: "hover:bg-slate-700",
    cardBorder: "border-slate-100",
    statGradient: "from-slate-600 to-gray-700",
    iconBg: "bg-slate-100",
    iconColor: "text-slate-600",
  },
  {
    name: "Amber Glow",
    value: "amber",
    primary: "from-amber-600 to-yellow-700",
    primarySolid: "bg-amber-600",
    primaryHover: "hover:bg-amber-700",
    accent: "from-amber-500 to-yellow-600",
    accentSolid: "bg-amber-500",
    button: "bg-amber-600",
    buttonHover: "hover:bg-amber-700",
    cardBorder: "border-amber-100",
    statGradient: "from-amber-500 to-yellow-600",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
  },
];

const CUSTOMIZATION_TABS = [
  { id: "picture", label: "Photo", icon: CameraIcon },
  { id: "avatar", label: "Avatar", icon: UserIcon },
  { id: "theme", label: "Theme color", icon: SwatchIcon },
];

// Jonna avatar customization options (only the friendly subset of DiceBear options).
const JONNA_HAIRSTYLES = [
  "afro", "bob", "bobPart", "boxBraids", "braid", "buzz", "cornrows", "crop", "curls",
  "curly", "curlyBob", "curtains", "fade", "fringe", "halfUp", "headband", "headscarf",
  "highTop", "locs", "long", "lowBun", "ponytail", "puffs", "quiff", "shag", "sidePart",
  "spaceBuns", "topKnot", "twinBraids", "undercut", "wavy",
];
const JONNA_OUTFITS = [
  "apron", "blazer", "bowTie", "cardigan", "crew", "knitVest", "pinstripe", "polo",
  "roundCollar", "shirt", "tie", "turtleneck", "workVest",
];
const JONNA_SKIN_COLORS = ["#7d4a38", "#8f5740", "#a0643e", "#b5774a", "#cd884b", "#dea569", "#f2ba8f", "#fccca6"];
const JONNA_HAIR_COLORS = ["#241d22", "#2c282b", "#3c231b", "#4a2c1f", "#65402a", "#9b3025", "#9c7443", "#d9ad5c", "#aab3c7"];
const JONNA_CLOTHES_COLORS = ["#2b3560", "#1fa393", "#2f67cd", "#7e5bd2", "#e53a44", "#f6aa25", "#f88cb0", "#ffffff"];
const JONNA_BACKGROUNDS = ["#f5e6f7", "#cef0e9", "#d2f0df", "#e1e9fe", "#ece6fb", "#f9e7d0", "#fde4dc", "#feeec5"];
const JONNA_EYES = ["aside", "downturned", "happy", "lashes", "round", "tapered", "upturned", "wink"];
const JONNA_MOUTHS = ["beam", "cheer", "content", "flat", "grin", "laugh", "lips", "smile", "smirk"];
const JONNA_GLASSES = ["browline", "catEye", "panto", "pantoShades", "shades", "square"];
const JONNA_FACIAL_HAIR = ["circle", "full", "goatee", "long", "mustache", "mustacheGoatee", "walrus"];

// Small row of color swatches used in the avatar customizer.
const ColorSwatches = ({ label, colors, value, onChange }) => (
  <div>
    <span className="mb-1 block text-xs font-medium text-gray-600">{label}</span>
    <div className="flex flex-wrap gap-2">
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          style={{ backgroundColor: c }}
          className={`h-7 w-7 rounded-full border-2 transition ${
            value === c ? "border-brand-600 ring-2 ring-brand-200" : "border-gray-200 hover:border-gray-300"
          }`}
        />
      ))}
      {value && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="rounded-full border border-gray-200 px-2 text-xs text-gray-500 hover:bg-gray-50"
        >
          Default
        </button>
      )}
    </div>
  </div>
);

const DEFAULT_FORM = {
  phone: "",
  address: "",
  city: "",
  state: "",
  zip_code: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  date_of_birth: "",
  sss_number: "",
  philhealth_number: "",
  pagibig_number: "",
  tin_number: "",
};

const fmtDate = (value) => {
  if (!value) return "";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
};

const tenure = (hireDate) => {
  const match = String(hireDate || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;
  if (months < 0) return "Not started";
  if (months < 1) return "Less than a month";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years ? `${years} yr${years > 1 ? "s" : ""}` : "", rest ? `${rest} mo` : ""].filter(Boolean).join(" ");
};

const inputClass =
  "mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

const InfoField = ({
  label,
  value,
  icon: Icon,
  editField,
  type = "text",
  isEditable = true,
  editing,
  formData,
  onInputChange,
  placeholder,
  className = "",
}) => (
  <div className={className}>
    <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500">
      {Icon && <Icon className="h-3.5 w-3.5 text-gray-400" />}
      <span>{label}</span>
    </div>
    {editing && editField && isEditable ? (
      <input
        type={type}
        name={editField}
        value={formData[editField] || ""}
        onChange={onInputChange}
        placeholder={placeholder}
        className={inputClass}
      />
    ) : (
      <p className={`mt-1 break-words text-sm ${value ? "font-medium text-gray-900" : "text-gray-400"}`}>
        {value || "Not provided"}
      </p>
    )}
  </div>
);

const SectionCard = ({ title, children, className = "" }) => (
  <section className={`rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 ${className}`}>
    <h2 className="mb-4 text-base font-semibold text-gray-900">{title}</h2>
    {children}
  </section>
);

const MyProfile = () => {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [aboutText, setAboutText] = useState("");
  const [aboutEditing, setAboutEditing] = useState(false);
  const [aboutSaving, setAboutSaving] = useState(false);
  const [aboutError, setAboutError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [showRemoveAvatarConfirm, setShowRemoveAvatarConfirm] = useState(false);
  const fileInputRef = useRef(null);
  const [completion, setCompletion] = useState({ percentage: 0, missingFields: [] });
  const [showCustomizationModal, setShowCustomizationModal] = useState(false);
  const [activeTab, setActiveTab] = useState("theme");
  const [avatarConfig, setAvatarConfig] = useState(null);
  const [savingAvatarConfig, setSavingAvatarConfig] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem("profileTheme") || "ocean");

  const isAdmin = user?.role === "admin";
  const theme = themes.find((t) => t.value === currentTheme) || themes[0];
  const initials = `${profile?.first_name?.charAt(0) || ""}${profile?.last_name?.charAt(0) || ""}`.toUpperCase();

  const flashSuccess = (message, duration = 3000) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(""), duration);
  };

  const formFromProfile = (data) => ({
    ...DEFAULT_FORM,
    phone: data?.phone || "",
    address: data?.address || "",
    city: data?.city || "",
    state: data?.state || "",
    zip_code: data?.zip_code || "",
    emergency_contact_name: data?.emergency_contact_name || "",
    emergency_contact_phone: data?.emergency_contact_phone || "",
    date_of_birth: data?.date_of_birth ? String(data.date_of_birth).split("T")[0] : "",
    sss_number: data?.sss_number || "",
    philhealth_number: data?.philhealth_number || "",
    pagibig_number: data?.pagibig_number || "",
    tin_number: data?.tin_number || "",
    gender: data?.gender || "",
  });

  useEffect(() => {
    if (user?.id) fetchProfile();
  }, [user?.id]);

  useEffect(() => {
    if (profile) calculateCompletion();
  }, [profile]);

  useEffect(() => {
    localStorage.setItem("profileTheme", currentTheme);
  }, [currentTheme]);

  // Keep the Jonna preview in sync with the editor state. An empty/null config
  // shows the default avatar; a saved config shows the customized look.
  useEffect(() => {
    if (!user?.id) return;
    const person = {
      id: user.id,
      first_name: profile?.first_name,
      last_name: profile?.last_name,
      gender: profile?.gender,
    };
    setAvatarPreview(buildJonnaAvatarUrl(person, avatarConfig || {}));
  }, [avatarConfig, profile, user?.id]);

  const fetchProfile = async () => {
    setLoadError("");
    try {
      const data = await getEmployeeById(user.id);
      setProfile(data);
      setAboutText(data.about_me || "");
      setFormData(formFromProfile(data));
    } catch (error) {
      console.error("Error fetching profile:", error);
      setLoadError("Could not load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const retryLoad = () => {
    setLoading(true);
    fetchProfile();
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage("File too large. Maximum 2MB.");
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      setErrorMessage("Only JPG and PNG files are allowed");
      return;
    }

    setUploadingAvatar(true);
    const uploadData = new FormData();
    uploadData.append("avatar", file);

    try {
      const response = await uploadAvatar(uploadData);
      setProfile((prev) => ({ ...prev, avatar_url: response.avatarUrl }));
      if (updateUser && user) updateUser({ ...user, avatar_url: response.avatarUrl });
      flashSuccess("Profile picture updated.");
    } catch (error) {
      console.error("Upload error:", error);
      setErrorMessage("Error uploading picture. Please try again.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setRemovingAvatar(true);
    try {
      await deleteAvatar();
      setProfile((prev) => ({ ...prev, avatar_url: null }));
      if (updateUser && user) updateUser({ ...user, avatar_url: null });
      setShowRemoveAvatarConfirm(false);
      flashSuccess("Profile picture removed.");
    } catch (error) {
      setErrorMessage("Error removing picture. Please try again.");
    } finally {
      setRemovingAvatar(false);
    }
  };

  const calculateCompletion = () => {
    const requiredFields = [
      { name: "Phone number", value: profile?.phone, weight: 10 },
      { name: "Address", value: profile?.address, weight: 10 },
      { name: "City", value: profile?.city, weight: 5 },
      { name: "Birth date", value: profile?.date_of_birth, weight: 10 },
      { name: "Emergency contact name", value: profile?.emergency_contact_name, weight: 10 },
      { name: "Emergency contact phone", value: profile?.emergency_contact_phone, weight: 10 },
    ];

    let totalWeight = 0;
    let achievedWeight = 0;
    const missing = [];
    requiredFields.forEach((field) => {
      totalWeight += field.weight;
      if (field.value) achievedWeight += field.weight;
      else missing.push(field.name);
    });

    setCompletion({
      percentage: Math.round((achievedWeight / totalWeight) * 100),
      missingFields: missing,
    });
  };

  const handleSaveAbout = async () => {
    setAboutSaving(true);
    setAboutError("");
    try {
      const res = await updateAboutMe(aboutText);
      setProfile((prev) => ({ ...prev, about_me: res.about_me }));
      setAboutText(res.about_me);
      setAboutEditing(false);
      flashSuccess("About me saved. It now shows on your Meet the Team card.");
    } catch (error) {
      setAboutError(error.response?.data?.error || "Could not save. Please try again.");
    } finally {
      setAboutSaving(false);
    }
  };

  const handleCancelAbout = () => {
    setAboutText(profile?.about_me || "");
    setAboutError("");
    setAboutEditing(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await updateEmployee(user.id, formData);
      setProfile((prev) => ({ ...prev, ...response.profile }));
      setFormData(formFromProfile({ ...profile, ...response.profile }));
      setEditing(false);
      if (updateUser) updateUser({ ...user, ...response.user });
      flashSuccess("Profile updated successfully.");
      document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Error updating profile:", error);
      setErrorMessage(error.response?.data?.error || "Error updating profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setFormData(formFromProfile(profile));
    setErrorMessage("");
  };

  const openCustomization = () => {
    // Load any saved avatar config into the editor and open on the Avatar tab.
    setAvatarConfig(profile?.avatar_config || null);
    setActiveTab("avatar");
    setShowCustomizationModal(true);
  };

  const handleSaveAvatarConfig = async () => {
    setSavingAvatarConfig(true);
    try {
      const response = await updateAvatarConfig(avatarConfig, profile?.gender ?? "");
      setAvatarConfig(response.avatar_config || avatarConfig);
      // Keep the logged-in user in sync so the header avatar updates immediately.
      if (updateUser && user) {
        updateUser({ ...user, avatar_config: response.avatar_config, gender: response.gender });
      }
      // Refresh profile so the saved config (and gender) is reflected everywhere.
      await fetchProfile();
      flashSuccess("Avatar saved.");
    } catch (error) {
      setErrorMessage(error.response?.data?.error || "Could not save your avatar. Please try again.");
    } finally {
      setSavingAvatarConfig(false);
    }
  };

  if (loading && !profile) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-brand-200 border-b-brand-600"></div>
          <p className="text-sm text-gray-500">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <ExclamationCircleIcon className="mx-auto h-10 w-10 text-red-500" />
        <h1 className="mt-3 text-lg font-semibold text-gray-900">Profile unavailable</h1>
        <p className="mt-1 text-sm text-gray-500">{loadError || "Could not load your profile."}</p>
        <button
          type="button"
          onClick={retryLoad}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <ArrowPathIcon className="h-4 w-4" />
          Try again
        </button>
      </div>
    );
  }

  const statusLabel = profile.employment_status
    ? profile.employment_status.charAt(0).toUpperCase() + profile.employment_status.slice(1)
    : "Regular";
  const fullName = `${profile.first_name || ""} ${profile.last_name || ""}`.trim();

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Alerts */}
      {successMessage && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircleIcon className="h-5 w-5 shrink-0 text-green-600" />
            {successMessage}
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss message"
            className="rounded p-0.5 text-green-700 hover:bg-green-100"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span className="flex items-center gap-2">
            <ExclamationCircleIcon className="h-5 w-5 shrink-0 text-red-600" />
            {errorMessage}
          </span>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            aria-label="Dismiss message"
            className="rounded p-0.5 text-red-700 hover:bg-red-100"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Profile header */}
      <div className={`rounded-2xl bg-gradient-to-r ${theme.primary} p-5 text-white sm:p-6`}>
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <div className="relative mx-auto shrink-0 md:mx-0">
            <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-white/50 sm:h-28 sm:w-28">
              <EmployeeAvatar
                person={{
                  id: profile.id,
                  first_name: profile.first_name,
                  last_name: profile.last_name,
                  gender: profile.gender,
                  avatar_url: profile.avatar_url,
                  avatar_config: profile.avatar_config,
                }}
                className="h-full w-full"
                textClassName="text-3xl text-white"
                alt="Profile"
              />
            </div>
            <button
              type="button"
              onClick={openCustomization}
              title="Customize profile"
              aria-label="Customize profile"
              className="absolute bottom-0 right-0 rounded-full bg-white p-2 text-brand-600 shadow-md transition hover:scale-105 hover:bg-brand-50"
            >
              <PaintBrushIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="min-w-0 flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <h1 className="text-2xl font-bold sm:text-3xl">{fullName || "Employee"}</h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  profile.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                }`}
              >
                {profile.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="mt-1 text-sm text-white/90 sm:text-base">
              {[profile.position, profile.department].filter(Boolean).join(" · ") || "No position set"}
            </p>
            {profile.employee_code && (
              <span className="mt-2 inline-block rounded-md bg-white/20 px-2 py-1 font-mono text-xs">
                {profile.employee_code}
              </span>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-2 md:flex-col">
            {!editing ? (
              <>
                <button
                  type="button"
                  onClick={openCustomization}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <SwatchIcon className="h-4 w-4" />
                  Customize
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <KeyIcon className="h-4 w-4" />
                  Change password
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <PencilIcon className="h-4 w-4" />
                  Edit profile
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={loading}
                  className="inline-flex items-center justify-center rounded-xl bg-white/15 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/25 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-b-brand-600" />
                      Saving...
                    </>
                  ) : (
                    "Save changes"
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
        {/* Main column */}
        <div className="order-2 space-y-4 sm:space-y-5 lg:order-1 lg:col-span-2">
          {/* About me */}
          <SectionCard title="About me">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500">Shown to teammates on the Meet the Team card.</p>
              {!aboutEditing && (
                <button
                  type="button"
                  onClick={() => setAboutEditing(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-brand-600 hover:bg-brand-50"
                >
                  <PencilIcon className="h-3.5 w-3.5" />
                  {profile.about_me ? "Edit" : "Add"}
                </button>
              )}
            </div>

            {aboutEditing ? (
              <div className="mt-3">
                <textarea
                  value={aboutText}
                  onChange={(e) => setAboutText(e.target.value)}
                  maxLength={300}
                  rows={4}
                  placeholder="Tell your teammates a little about yourself: what you do, what you enjoy, a fun fact."
                  className={inputClass}
                />
                <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                  <span>Visible to everyone in the company.</span>
                  <span>{aboutText.length}/300</span>
                </div>
                {aboutError && <p className="mt-2 text-sm text-red-600">{aboutError}</p>}
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCancelAbout}
                    disabled={aboutSaving}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAbout}
                    disabled={aboutSaving}
                    className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {aboutSaving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            ) : profile.about_me ? (
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                {profile.about_me}
              </p>
            ) : (
              <p className="mt-3 text-sm text-gray-400">
                Nothing here yet. Add a short intro so teammates can get to know you.
              </p>
            )}
          </SectionCard>

          {/* Personal information */}
          <SectionCard title="Personal information">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <InfoField
                label="Email address"
                value={user?.email}
                icon={EnvelopeIcon}
                isEditable={false}
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Phone number"
                value={profile.phone}
                icon={PhoneIcon}
                editField="phone"
                type="tel"
                placeholder="e.g. 0917 123 4567"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Birth date"
                value={fmtDate(profile.date_of_birth)}
                icon={CakeIcon}
                editField="date_of_birth"
                type="date"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
            </div>
          </SectionCard>

          {/* Address */}
          <SectionCard title="Address">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <InfoField
                label="Street address"
                value={profile.address}
                icon={MapPinIcon}
                editField="address"
                placeholder="House/unit, street, barangay"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
                className="sm:col-span-2"
              />
              <InfoField
                label="City"
                value={profile.city}
                icon={MapPinIcon}
                editField="city"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Province / State"
                value={profile.state}
                icon={MapPinIcon}
                editField="state"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="ZIP code"
                value={profile.zip_code}
                icon={MapPinIcon}
                editField="zip_code"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
            </div>
          </SectionCard>

          {/* Emergency contact */}
          <SectionCard title="Emergency contact">
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <InfoField
                label="Contact name"
                value={profile.emergency_contact_name}
                icon={UserGroupIcon}
                editField="emergency_contact_name"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Contact phone"
                value={profile.emergency_contact_phone}
                icon={PhoneIcon}
                editField="emergency_contact_phone"
                type="tel"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
            </div>
          </SectionCard>
        </div>

        {/* Side column: flattened on mobile so Profile completion sits first */}
        <div className="contents lg:order-2 lg:flex lg:flex-col lg:gap-5">
          {/* Profile completion */}
          <section className="order-1 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2.5 text-base font-semibold text-gray-900">
                <span className={`rounded-lg p-1.5 ${completion.percentage === 100 ? "bg-green-100" : theme.iconBg}`}>
                  <CheckCircleIcon
                    className={`h-4 w-4 ${completion.percentage === 100 ? "text-green-600" : theme.iconColor}`}
                  />
                </span>
                Profile completion
              </h2>
              <span
                className={`text-xl font-bold ${
                  completion.percentage === 100 ? "text-green-600" : "text-gray-900"
                }`}
              >
                {completion.percentage}%
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  completion.percentage === 100 ? "bg-green-500" : theme.accentSolid
                }`}
                style={{ width: `${completion.percentage}%` }}
              />
            </div>

            {completion.percentage === 100 ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-green-700">
                <CheckBadgeIcon className="h-4 w-4 shrink-0" />
                Your profile is complete.
              </p>
            ) : (
              <>
                <p className="mt-3 text-sm text-gray-600">
                  Complete your profile so HR has your current details.
                </p>
                {completion.missingFields.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {completion.missingFields.map((field) => (
                      <li
                        key={field}
                        className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs text-amber-800"
                      >
                        {field}
                      </li>
                    ))}
                  </ul>
                )}
                {!editing && (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className={`mt-4 w-full rounded-xl px-4 py-2 text-sm font-medium text-white transition ${theme.button} ${theme.buttonHover}`}
                  >
                    Complete your profile
                  </button>
                )}
              </>
            )}
          </section>

          {/* Employment information */}
          <SectionCard title="Employment" className="order-3">
            <div className="space-y-4">
              <InfoField
                label="Employee ID"
                value={profile.employee_code}
                icon={IdentificationIcon}
                isEditable={false}
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Date joined"
                value={
                  profile.hire_date ? (
                    <span>
                      {fmtDate(profile.hire_date)}
                      {tenure(profile.hire_date) && (
                        <span className="block text-xs font-normal text-gray-500">
                          {tenure(profile.hire_date)} with the company
                        </span>
                      )}
                    </span>
                  ) : (
                    ""
                  )
                }
                icon={CalendarIcon}
                isEditable={false}
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Employment status"
                value={
                  <span>
                    {statusLabel}
                    {profile.employment_status === "probationary" && profile.probationary_end_date && (
                      <span className="block text-xs font-normal text-amber-700">
                        Probationary until {fmtDate(profile.probationary_end_date)}
                      </span>
                    )}
                  </span>
                }
                icon={BriefcaseIcon}
                isEditable={false}
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              {profile.regularization_date && (
                <InfoField
                  label="Regularization date"
                  value={fmtDate(profile.regularization_date)}
                  icon={CalendarIcon}
                  isEditable={false}
                  editing={editing}
                  formData={formData}
                  onInputChange={handleInputChange}
                />
              )}
            </div>
          </SectionCard>

          {/* Government IDs */}
          <SectionCard title="Government IDs" className="order-4">
            <div className="space-y-4">
              <InfoField
                label="SSS number"
                value={profile.sss_number}
                icon={DocumentTextIcon}
                editField="sss_number"
                isEditable={isAdmin}
                placeholder="XX-XXXXXXX-X"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="PhilHealth number"
                value={profile.philhealth_number}
                icon={DocumentTextIcon}
                editField="philhealth_number"
                isEditable={isAdmin}
                placeholder="XX-XXXXXXXXX-X"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="Pag-IBIG number"
                value={profile.pagibig_number}
                icon={DocumentTextIcon}
                editField="pagibig_number"
                isEditable={isAdmin}
                placeholder="XXXXXXXXXXXX"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
              <InfoField
                label="TIN number"
                value={profile.tin_number}
                icon={DocumentTextIcon}
                editField="tin_number"
                isEditable={isAdmin}
                placeholder="XXX-XXX-XXX-XXX"
                editing={editing}
                formData={formData}
                onInputChange={handleInputChange}
              />
            </div>
            {!isAdmin && (
              <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                Government ID numbers can only be updated by HR/Admin. Contact HR for changes.
              </p>
            )}
          </SectionCard>
        </div>
      </div>

      {/* Sticky save bar while editing */}
      {editing && (
        <div className="sticky bottom-4 z-30 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-600">You are editing your profile. Save your changes before leaving.</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancel}
              disabled={loading}
              className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      )}

      {/* Customization modal */}
      <Modal
        isOpen={showCustomizationModal}
        onClose={() => setShowCustomizationModal(false)}
        title="Customize profile"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCustomizationModal(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCustomizationModal(false);
                flashSuccess("Your customization has been saved.");
              }}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Done
            </button>
          </>
        }
      >
        <div className="px-6 pt-4">
          <div role="tablist" aria-label="Customization options" className="flex gap-1 rounded-xl bg-gray-100 p-1">
            {CUSTOMIZATION_TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition sm:text-sm ${
                    isActive ? "bg-white text-brand-700 shadow-sm" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <TabIcon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="py-4">
            {/* Profile picture */}
            {activeTab === "picture" && (
              <div>
                <div className="mb-4 text-center">
                  {uploadingAvatar ? (
                    <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gray-100">
                      <div className="h-7 w-7 animate-spin rounded-full border-2 border-brand-200 border-b-brand-600" />
                    </div>
                  ) : (
                    <div className="mx-auto h-24 w-24 shadow-md">
                      <EmployeeAvatar
                        person={{
                          id: profile.id,
                          first_name: profile.first_name,
                          last_name: profile.last_name,
                          gender: profile.gender,
                          avatar_url: profile.avatar_url,
                          avatar_config: profile.avatar_config,
                        }}
                        className="h-24 w-24"
                        textClassName="text-3xl"
                        alt="Profile"
                      />
                    </div>
                  )}
                  <p className="mt-3 text-sm text-gray-600">Upload a profile picture</p>
                  <p className="text-xs text-gray-400">JPG or PNG, up to 2MB</p>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/jpeg,image/png,image/jpg"
                  onChange={handleAvatarUpload}
                />
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingAvatar}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    <PhotoIcon className="h-4 w-4" />
                    {uploadingAvatar ? "Uploading..." : "Choose picture"}
                  </button>
                  {profile.avatar_url && (
                    <button
                      type="button"
                      onClick={() => setShowRemoveAvatarConfirm(true)}
                      disabled={uploadingAvatar || removingAvatar}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <TrashIcon className="h-4 w-4" />
                      Remove picture
                    </button>
                  )}
                </div>
                <p className="mt-4 border-t border-gray-100 pt-3 text-center text-xs text-gray-400">
                  Your picture is stored securely on Cloudinary. If you remove your picture,
                  your Jonna avatar is shown instead.
                </p>
              </div>
            )}

            {/* Jonna avatar customizer */}
            {activeTab === "avatar" && (
              <div>
                <div className="mb-4 text-center">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Your avatar"
                      className="mx-auto h-24 w-24 rounded-full bg-brand-50 shadow-md"
                    />
                  ) : (
                    <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 shadow-md">
                      <span className="text-sm text-gray-400">Avatar</span>
                    </div>
                  )}
                  <p className="mt-3 text-sm text-gray-600">Customize your Jonna avatar</p>
                  <p className="text-xs text-gray-400">
                    Your photo (if any) still takes priority over this avatar.
                  </p>
                </div>

                <div className="space-y-4">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-gray-600">
                      Gender (shapes your default avatar's hairstyle)
                    </span>
                    <select
                      value={profile?.gender || ""}
                      onChange={(e) =>
                        setProfile((prev) => ({ ...prev, gender: e.target.value }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                    >
                      <option value="">Prefer not to say</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                    </select>
                    <span className="mt-1 block text-[11px] text-gray-400">
                      Only used to pick your default avatar. You can change every detail below.
                    </span>
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gray-600">Hairstyle</span>
                      <select
                        value={avatarConfig?.hairVariant || ""}
                        onChange={(e) =>
                          setAvatarConfig((prev) => ({ ...(prev || {}), hairVariant: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm capitalize focus:border-brand-600 focus:outline-none"
                      >
                        <option value="">Default</option>
                        {JONNA_HAIRSTYLES.map((h) => (
                          <option key={h} value={h}>{h.replace(/([A-Z])/g, " $1").toLowerCase()}</option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gray-600">Outfit</span>
                      <select
                        value={avatarConfig?.clothesVariant || ""}
                        onChange={(e) =>
                          setAvatarConfig((prev) => ({ ...(prev || {}), clothesVariant: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm capitalize focus:border-brand-600 focus:outline-none"
                      >
                        <option value="">Default</option>
                        {JONNA_OUTFITS.map((o) => (
                          <option key={o} value={o}>{o.replace(/([A-Z])/g, " $1").toLowerCase()}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <ColorSwatches
                    label="Skin tone"
                    colors={JONNA_SKIN_COLORS}
                    value={avatarConfig?.skinColor}
                    onChange={(v) => setAvatarConfig((prev) => ({ ...(prev || {}), skinColor: v }))}
                  />
                  <ColorSwatches
                    label="Hair color"
                    colors={JONNA_HAIR_COLORS}
                    value={avatarConfig?.hairColor}
                    onChange={(v) => setAvatarConfig((prev) => ({ ...(prev || {}), hairColor: v }))}
                  />
                  <ColorSwatches
                    label="Outfit color"
                    colors={JONNA_CLOTHES_COLORS}
                    value={avatarConfig?.clothesColor}
                    onChange={(v) => setAvatarConfig((prev) => ({ ...(prev || {}), clothesColor: v }))}
                  />
                  <ColorSwatches
                    label="Background"
                    colors={JONNA_BACKGROUNDS}
                    value={avatarConfig?.backgroundColor}
                    onChange={(v) => setAvatarConfig((prev) => ({ ...(prev || {}), backgroundColor: v }))}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gray-600">Eyes</span>
                      <select
                        value={avatarConfig?.eyesVariant || ""}
                        onChange={(e) =>
                          setAvatarConfig((prev) => ({ ...(prev || {}), eyesVariant: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm capitalize focus:border-brand-600 focus:outline-none"
                      >
                        <option value="">Default</option>
                        {JONNA_EYES.map((v) => (
                          <option key={v} value={v}>{v.replace(/([A-Z])/g, " $1").toLowerCase()}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gray-600">Mouth</span>
                      <select
                        value={avatarConfig?.mouthVariant || ""}
                        onChange={(e) =>
                          setAvatarConfig((prev) => ({ ...(prev || {}), mouthVariant: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm capitalize focus:border-brand-600 focus:outline-none"
                      >
                        <option value="">Default</option>
                        {JONNA_MOUTHS.map((v) => (
                          <option key={v} value={v}>{v.replace(/([A-Z])/g, " $1").toLowerCase()}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gray-600">Glasses</span>
                      <select
                        value={avatarConfig?.glassesVariant || ""}
                        onChange={(e) =>
                          setAvatarConfig((prev) => ({ ...(prev || {}), glassesVariant: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm capitalize focus:border-brand-600 focus:outline-none"
                      >
                        <option value="">Default</option>
                        {JONNA_GLASSES.map((v) => (
                          <option key={v} value={v}>{v.replace(/([A-Z])/g, " $1").toLowerCase()}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-gray-600">Facial hair</span>
                      <select
                        value={avatarConfig?.facialHairVariant || ""}
                        onChange={(e) =>
                          setAvatarConfig((prev) => ({ ...(prev || {}), facialHairVariant: e.target.value }))
                        }
                        className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm capitalize focus:border-brand-600 focus:outline-none"
                      >
                        <option value="">Default</option>
                        {JONNA_FACIAL_HAIR.map((v) => (
                          <option key={v} value={v}>{v.replace(/([A-Z])/g, " $1").toLowerCase()}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="flex gap-2 border-t border-gray-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setAvatarConfig(null)}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAvatarConfig}
                      disabled={savingAvatarConfig}
                      className="flex-1 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      {savingAvatarConfig ? "Saving..." : "Save avatar"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Theme colors */}
            {activeTab === "theme" && (
              <div>
                <div className="mb-4 text-center">
                  <div
                    className={`mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-r ${theme.primary} shadow-md`}
                  >
                    <span className="text-2xl font-bold text-white">{initials}</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    Choose a color scheme. It applies to your profile header and buttons.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {themes.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setCurrentTheme(option.value);
                        flashSuccess(`Theme changed to ${option.name}.`, 2000);
                      }}
                      aria-pressed={currentTheme === option.value}
                      className={`rounded-xl border-2 p-3 text-left transition hover:border-brand-200 ${
                        currentTheme === option.value ? "border-brand-600" : "border-gray-200"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r ${option.primary} text-xs font-bold text-white`}
                        >
                          {initials}
                        </span>
                        <span className={`h-9 flex-1 rounded-lg bg-gradient-to-r ${option.primary}`} />
                      </div>
                      <div className="mt-2 flex gap-1">
                        <span className={`h-3 w-3 rounded ${option.accentSolid}`} />
                        <span className={`h-3 w-3 rounded ${option.primarySolid}`} />
                        <span className="h-3 w-3 rounded bg-gray-200" />
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-gray-700">{option.name}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={showRemoveAvatarConfirm}
        onClose={() => {
          if (!removingAvatar) setShowRemoveAvatarConfirm(false);
        }}
        onConfirm={handleRemoveAvatar}
        title="Remove profile picture?"
        message="Your Jonna avatar will be shown instead until you upload a new picture."
        confirmText="Remove picture"
        variant="danger"
        loading={removingAvatar}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={() => {
          setShowPasswordModal(false);
          flashSuccess("Password changed successfully.");
        }}
      />
    </div>
  );
};

export default MyProfile;
