import { useState, useEffect } from 'react';
import { 
  PlusIcon, 
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FunnelIcon,
  UserCircleIcon,
  XMarkIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowsUpDownIcon,
  KeyIcon,
  ClipboardDocumentIcon,
  CheckIcon,
  UserGroupIcon,
  IdentificationIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { getEmployees, deleteEmployee, getDepartments, updateEmployee, resetEmployeePassword } from '../api/employees';
import { useAuth } from '../context/AuthContext';
import EmployeeModal from '../components/Employees/EmployeeModal';
import DeleteConfirmModal from '../components/Employees/DeleteConfirmModal';
import ReactivateConfirmModal from '../components/Employees/ReactivateConfirmModal';
import SupervisorModal from '../components/Employees/SupervisorModal';
import ResetLeaveBalancesModal from '../components/Employees/ResetLeaveBalancesModal';
import { getSupervisorAssignments } from '../api/leave';
import { getDepartmentStyle } from '../utils/departments';
import RowActionsMenu from '../components/LeaveRequests/RowActionsMenu';
import CredentialCard from '../components/Employees/CredentialCard';
import Modal from '../components/Common/Modal';
import ConfirmModal from '../components/Common/ConfirmModal';
import { useNavigate, useSearchParams } from 'react-router-dom';

const DEFAULT_STATUS = 'active';

const Employees = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Links from the dashboard open the list already filtered, e.g. ?department=Kitchen&status=all
  const [searchParams] = useSearchParams();
  const [cardInfo, setCardInfo] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [selectedDepartment, setSelectedDepartment] = useState(searchParams.get('department') || '');
  // The list opens on Active employees; admins can switch to Inactive or All.
  const [selectedStatus, setSelectedStatus] = useState(() => {
    const q = searchParams.get('status');
    if (q === 'all') return '';
    return q === 'active' || q === 'inactive' ? q : DEFAULT_STATUS;
  });
  const [showFilters, setShowFilters] = useState(Boolean(searchParams.get('department')));
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEmployees, setTotalEmployees] = useState(0);
  
  // Sorting state
  const [sortField, setSortField] = useState('employee_code');
  const [sortDirection, setSortDirection] = useState('asc');

  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showResetBalancesModal, setShowResetBalancesModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showReactivateModal, setShowReactivateModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [modalMode, setModalMode] = useState('add');
  const [resetPasswordData, setResetPasswordData] = useState({
    password: '',
    employeeName: '',
    employeeEmail: ''
  });
  const [copied, setCopied] = useState(false);
  // user id -> departments that person supervises
  const [supervisorMap, setSupervisorMap] = useState({});
  const [showSupervisorModal, setShowSupervisorModal] = useState(false);
  const [supervisorNotice, setSupervisorNotice] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'resetPassword' | 'credentialCard', employee }
  const [confirmLoading, setConfirmLoading] = useState(false);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const timer = setTimeout(() => {
      if (debouncedSearch !== searchTerm) {
        setDebouncedSearch(searchTerm);
        setCurrentPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, debouncedSearch]);

  useEffect(() => {
    if (isAdmin) {
      fetchEmployees();
      fetchDepartments();
      fetchSupervisors();
    }
  }, [currentPage, debouncedSearch, selectedDepartment, selectedStatus, sortField, sortDirection, isAdmin]);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 6000);
  };

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const params = {
        page: currentPage,
        limit: 10,
        sort: sortField,
        order: sortDirection,
        ...(debouncedSearch && { search: debouncedSearch }),
        ...(selectedDepartment && { department: selectedDepartment }),
        ...(selectedStatus && { status: selectedStatus })
      };
      const data = await getEmployees(params);
      setEmployees(data.employees);
      setTotalPages(data.pagination.totalPages);
      setTotalEmployees(data.pagination.total);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSupervisors = async () => {
    try {
      const data = await getSupervisorAssignments();
      const map = {};
      (data.supervisors || []).forEach((s) => {
        map[s.user_id] = s.departments || [];
      });
      setSupervisorMap(map);
    } catch (error) {
      // Not available (e.g. migration not applied): the page works without it
      setSupervisorMap({});
    }
  };

  const handleSupervisorClick = (emp) => {
    setSelectedEmployee(emp);
    setShowSupervisorModal(true);
  };

  const handleSupervisorSaved = (result) => {
    setShowSupervisorModal(false);
    setSelectedEmployee(null);
    const count = result.departments?.length || 0;
    setSupervisorNotice(
      (count > 0 ? `Supervisor updated (${result.departments.join(', ')}).` : 'Supervisor role removed.') +
        (result.requeued ? ` ${result.requeued} waiting request(s) moved to the admin.` : '')
    );
    setTimeout(() => setSupervisorNotice(''), 8000);
    fetchSupervisors();
  };

  const fetchDepartments = async () => {
    try {
      const data = await getDepartments();
      setDepartments(data);
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    if (debouncedSearch !== searchTerm) {
      setDebouncedSearch(searchTerm);
    } else {
      fetchEmployees();
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const getSortIcon = (field) => {
    if (sortField !== field) {
      return <ArrowsUpDownIcon className="h-4 w-4 ml-1 inline text-gray-400" />;
    }
    return sortDirection === 'asc' 
      ? <ArrowUpIcon className="h-4 w-4 ml-1 inline text-purple-600" />
      : <ArrowDownIcon className="h-4 w-4 ml-1 inline text-purple-600" />;
  };

  const handleDelete = async () => {
    if (!selectedEmployee) return;
    try {
      await deleteEmployee(selectedEmployee.id);
      fetchEmployees();
      setShowDeleteModal(false);
      setSelectedEmployee(null);
    } catch (error) {
      console.error('Error deleting employee:', error);
    }
  };

  const handleReactivate = (employee) => {
    setSelectedEmployee(employee);
    setShowReactivateModal(true);
  };

  const confirmReactivate = async () => {
    if (!selectedEmployee) return;
    try {
      await updateEmployee(selectedEmployee.id, { is_active: true });
      showFeedback('success', 'Employee reactivated successfully!');
      fetchEmployees();
      setShowReactivateModal(false);
      setSelectedEmployee(null);
    } catch (error) {
      console.error('Error reactivating employee:', error);
      showFeedback('error', 'Error reactivating employee');
    }
  };

  const handleResetPassword = (employee) => {
    setConfirmAction({ type: 'resetPassword', employee });
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(resetPasswordData.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Editing happens on the employee's profile page (opens with the edit form ready).
  const handleEdit = (employee) => {
    navigate(`/employees/${employee.id}`, { state: { edit: true } });
  };

  const handleCredentialCard = (employee) => {
    setConfirmAction({ type: 'credentialCard', employee });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction?.employee) return;
    const { type, employee } = confirmAction;
    setConfirmLoading(true);
    try {
      const response = await resetEmployeePassword(employee.id);
      if (response.success) {
        if (type === 'resetPassword') {
          setResetPasswordData({
            password: response.temporary_password,
            employeeName: response.employee_name,
            employeeEmail: response.employee_email,
            department: employee.department,
            employeeCode: employee.employee_code
          });
          setShowPasswordModal(true);
        } else {
          setCardInfo({
            password: response.temporary_password,
            employee: {
              name: response.employee_name,
              email: response.employee_email,
              department: employee.department,
              employee_code: employee.employee_code
            }
          });
        }
      }
      setConfirmAction(null);
    } catch (error) {
      console.error('Error resetting password:', error);
      showFeedback('error', 'Error resetting password: ' + (error.response?.data?.error || 'Please try again.'));
      setConfirmAction(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  // Less-used row actions live in the "⋯" menu.
  const getMenuItems = (emp) => {
    if (!emp.is_active) {
      return [{ label: 'Reactivate', icon: ArrowPathIcon, onClick: () => handleReactivate(emp) }];
    }
    const isSupervisor = supervisorMap[emp.id]?.length > 0;
    return [
      { label: 'Credential card', icon: IdentificationIcon, onClick: () => handleCredentialCard(emp) },
      { label: 'Reset password', icon: KeyIcon, onClick: () => handleResetPassword(emp) },
      { label: isSupervisor ? 'Supervisor settings' : 'Set as supervisor', icon: UserGroupIcon, onClick: () => handleSupervisorClick(emp) },
      {
        label: 'Deactivate',
        icon: TrashIcon,
        danger: true,
        onClick: () => {
          setSelectedEmployee(emp);
          setShowDeleteModal(true);
        }
      }
    ];
  };

  const handleView = (employee) => {
    navigate(`/employees/${employee.id}`);
  };

  const handleAdd = () => {
    setSelectedEmployee(null);
    setModalMode('add');
    setShowEmployeeModal(true);
  };

  const handleModalClose = () => {
    setShowEmployeeModal(false);
    setSelectedEmployee(null);
    fetchEmployees();
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('');
    setSelectedStatus(DEFAULT_STATUS);
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || selectedDepartment || selectedStatus !== DEFAULT_STATUS;

  const getStatusBadge = (isActive) => {
    return isActive ? (
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
        Active
      </span>
    ) : (
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">
        Inactive
      </span>
    );
  };

  const checkForDuplicates = () => {
    const codes = employees.map(emp => emp.employee_code).filter(code => code);
    const duplicates = codes.filter((code, index) => codes.indexOf(code) !== index);
    if (duplicates.length > 0) {
      console.warn('Duplicate employee codes found:', [...new Set(duplicates)]);
      return duplicates;
    }
    return [];
  };

  useEffect(() => {
    if (employees.length > 0) {
      const duplicates = checkForDuplicates();
      if (duplicates.length > 0) {
        console.warn(`Found ${duplicates.length} duplicate employee codes`);
      }
    }
  }, [employees]);

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <UserCircleIcon className="h-16 w-16 text-purple-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-gradient-to-br from-purple-50 via-white to-indigo-50 p-4 rounded-2xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-[#800080] p-6 rounded-2xl text-white shadow-md">
        <div>
          <h1 className="text-2xl font-bold">Employees</h1>
          <p className="text-purple-100 mt-1">Manage your team members</p>
          {hasActiveFilters && (
            <p className="text-purple-200 text-sm mt-2">
              Filtered: {totalEmployees} employee{totalEmployees !== 1 ? 's' : ''} found
            </p>
          )}
        </div>
        <div className="mt-4 sm:mt-0 flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              onClick={() => setShowResetBalancesModal(true)}
              className="inline-flex items-center px-4 py-2.5 bg-white/10 text-white border border-white/40 rounded-xl font-medium hover:bg-white/20 transition"
            >
              <ArrowPathIcon className="h-5 w-5 mr-2" />
              Reset Leave Balances
            </button>
          )}
          <button
            onClick={handleAdd}
            className="inline-flex items-center px-5 py-2.5 bg-white text-[#800080] rounded-xl font-medium hover:bg-[#f5e6f7] transition"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Employee
          </button>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-green-200 bg-green-50 text-green-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="ml-3 rounded p-1 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white border border-purple-100 rounded-2xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="h-5 w-5 text-purple-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, email, or employee code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-2 border border-purple-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-label="Filter employees"
            aria-expanded={showFilters}
            className={`px-4 py-2 border rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080] ${
              showFilters 
                ? 'bg-[#800080] text-white border-[#800080]' 
                : 'border-[#e6cce6] hover:bg-[#f5e6f7]'
            }`}
          >
            <FunnelIcon className="h-5 w-5" />
          </button>
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-[#800080] text-white rounded-xl hover:bg-[#660066] transition"
          >
            Search
          </button>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50 transition flex items-center gap-2"
            >
              <XMarkIcon className="h-4 w-4" />
              Clear Filters
            </button>
          )}
        </div>

        {/* Filter Panel */}
        {selectedStatus && (
          <p className="mt-3 text-sm text-gray-600">
            Showing <strong>{selectedStatus}</strong> employees only.{' '}
            <button
              type="button"
              onClick={() => { setSelectedStatus(''); setCurrentPage(1); }}
              className="text-purple-700 hover:text-purple-900 underline"
            >
              Show all
            </button>
          </p>
        )}

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Department
                </label>
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.name}>{dept.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table - Responsive */}
      <div className="bg-white border border-purple-100 rounded-2xl shadow-sm overflow-hidden">
        {/* Mobile view - Card layout */}
        <div className="block md:hidden divide-y divide-gray-200">
          {loading ? (
            <div className="p-6 text-center">
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
              </div>
              <p className="mt-2 text-gray-500">Loading employees...</p>
            </div>
          ) : employees.length === 0 ? (
            <div className="p-6 text-center text-gray-400">
              <UserCircleIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <p>No employees found</p>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="mt-2 text-purple-600 hover:text-purple-700 text-sm">
                  Clear filters to see all employees
                </button>
              )}
            </div>
          ) : (
            employees.map((emp) => (
              <div key={emp.id} className="p-4 hover:bg-purple-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="flex items-center space-x-3 cursor-pointer min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
                    role="link"
                    tabIndex={0}
                    onClick={() => handleView(emp)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleView(emp);
                      }
                    }}
                  >
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center font-semibold shadow ring-2 ring-purple-200">
                      {emp.first_name?.[0]}{emp.last_name?.[0]}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {emp.first_name} {emp.last_name}
                      </p>
                      <p className="text-xs text-gray-500">{emp.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleEdit(emp)}
                      className="p-2 text-indigo-600 hover:text-indigo-800 transition rounded-lg hover:bg-indigo-50"
                      title="Edit"
                      aria-label={`Edit ${emp.first_name} ${emp.last_name}`}
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <RowActionsMenu items={getMenuItems(emp)} label={`More actions for ${emp.first_name} ${emp.last_name}`} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Employee Code</p>
                    <p className="font-medium text-gray-800">{emp.employee_code || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Department</p>
                    {emp.department ? (
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${getDepartmentStyle(emp.department).color}`}>
                        {emp.department}
                      </span>
                    ) : (
                      <p className="font-medium text-gray-800">-</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Position</p>
                    <p className="font-medium text-gray-800">{emp.position || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Status</p>
                    {getStatusBadge(emp.is_active)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop view - Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-purple-50">
              <tr>
                <th 
                  className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-purple-500 uppercase tracking-wider cursor-pointer hover:bg-purple-100 transition whitespace-nowrap"
                  onClick={() => handleSort('first_name')}
                >
                  Employee {getSortIcon('first_name')}
                </th>
                <th 
                  className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-purple-500 uppercase tracking-wider cursor-pointer hover:bg-purple-100 transition whitespace-nowrap"
                  onClick={() => handleSort('employee_code')}
                >
                  Code {getSortIcon('employee_code')}
                </th>
                <th 
                  className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-purple-500 uppercase tracking-wider cursor-pointer hover:bg-purple-100 transition whitespace-nowrap"
                  onClick={() => handleSort('department')}
                >
                  Department {getSortIcon('department')}
                </th>
                <th 
                  className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-purple-500 uppercase tracking-wider cursor-pointer hover:bg-purple-100 transition whitespace-nowrap"
                  onClick={() => handleSort('position')}
                >
                  Position {getSortIcon('position')}
                </th>
                <th 
                  className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-purple-500 uppercase tracking-wider cursor-pointer hover:bg-purple-100 transition whitespace-nowrap"
                  onClick={() => handleSort('is_active')}
                >
                  Status {getSortIcon('is_active')}
                </th>
                <th className="px-4 lg:px-6 py-3 text-right text-xs font-medium text-purple-500 uppercase tracking-wider whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                    </div>
                    <p className="mt-2 text-gray-500">Loading employees...</p>
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-400">
                    <UserCircleIcon className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>No employees found</p>
                    {hasActiveFilters && (
                      <button onClick={clearFilters} className="mt-2 text-purple-600 hover:text-purple-700 text-sm">
                        Clear filters to see all employees
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                employees.map(emp => (
                  <tr
                    key={emp.id}
                    tabIndex={0}
                    className="hover:bg-purple-50 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#800080]"
                    onClick={() => handleView(emp)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleView(emp);
                      }
                    }}
                  >
                    <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-9 w-9 lg:h-10 lg:w-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center font-semibold shadow ring-2 ring-purple-200">
                          {emp.first_name?.[0]}{emp.last_name?.[0]}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {emp.first_name} {emp.last_name}
                          </div>
                          <div className="text-xs text-gray-500 truncate max-w-[120px] lg:max-w-none">
                            {emp.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {emp.employee_code || '-'}
                    </td>
                    <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                      {emp.department ? (
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDepartmentStyle(emp.department).color}`}>
                          {emp.department}
                        </span>
                      ) : '-'}
                      {supervisorMap[emp.id]?.length > 0 && (
                        <span
                          className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-medium text-teal-800"
                          title={`Supervisor of ${supervisorMap[emp.id].join(', ')}`}
                        >
                          Supervisor
                        </span>
                      )}
                    </td>
                    <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {emp.position || '-'}
                    </td>
                    <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(emp.is_active)}
                    </td>
                    <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleEdit(emp)}
                          className="p-2 text-indigo-600 hover:text-indigo-800 transition rounded-lg hover:bg-indigo-50"
                          title="Edit"
                          aria-label={`Edit ${emp.first_name} ${emp.last_name}`}
                        >
                          <PencilIcon className="h-4 w-4 lg:h-5 lg:w-5" />
                        </button>
                        <RowActionsMenu items={getMenuItems(emp)} label={`More actions for ${emp.first_name} ${emp.last_name}`} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 lg:px-6 py-4 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-gray-700 text-center sm:text-left">
              Showing page {currentPage} of {totalPages} ({totalEmployees} total employees)
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition text-sm"
              >
                Previous
              </button>
              <span className="px-3 py-1.5 text-sm hidden sm:inline-block">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition text-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Password Reset Modal */}
      <Modal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title="Password Reset"
        size="md"
      >
        <div className="p-6">
          <p className="text-sm text-gray-600 mb-2">
            New temporary password for <strong>{resetPasswordData.employeeName}</strong> ({resetPasswordData.employeeEmail}):
          </p>
          
          <div className="bg-yellow-50 p-3 rounded-lg mb-4 flex items-center justify-between">
            <code className="text-lg font-mono font-bold text-yellow-800">
              {resetPasswordData.password}
            </code>
            <button
              type="button"
              onClick={handleCopyPassword}
              aria-label="Copy temporary password"
              className="p-1.5 text-yellow-600 hover:text-yellow-800 hover:bg-yellow-100 rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              title="Copy to clipboard"
            >
              {copied ? (
                <CheckIcon className="h-5 w-5 text-green-600" />
              ) : (
                <ClipboardDocumentIcon className="h-5 w-5" />
              )}
            </button>
          </div>
          
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
            <p className="text-xs text-amber-800">
              ⚠️ <strong>Important:</strong> Please save this password now and provide it to the employee. 
              This is the only time it will be displayed. The employee will be prompted to change it on first login.
            </p>
          </div>
          
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleCopyPassword}
              className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
            >
              <ClipboardDocumentIcon className="h-4 w-4" />
              Copy Password
            </button>
            <button
              type="button"
              onClick={() => setCardInfo({
                password: resetPasswordData.password,
                employee: {
                  name: resetPasswordData.employeeName,
                  email: resetPasswordData.employeeEmail,
                  department: resetPasswordData.department,
                  employee_code: resetPasswordData.employeeCode
                }
              })}
              className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
            >
              Credential card
            </button>
            <button
              type="button"
              onClick={() => setShowPasswordModal(false)}
              className="flex-1 px-4 py-2 bg-[#800080] text-white rounded-lg hover:bg-[#660066] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={!!confirmAction}
        onClose={() => !confirmLoading && setConfirmAction(null)}
        onConfirm={handleConfirmAction}
        title={confirmAction?.type === 'credentialCard' ? 'Print Credential Card' : 'Reset Password'}
        message={
          confirmAction?.employee
            ? confirmAction.type === 'credentialCard'
              ? `Print a credential card for ${confirmAction.employee.first_name} ${confirmAction.employee.last_name}? This resets their password to a new temporary one, and the old password stops working.`
              : `Reset password for ${confirmAction.employee.first_name} ${confirmAction.employee.last_name}? They will need to use the new temporary password to log in.`
            : ''
        }
        confirmText={confirmAction?.type === 'credentialCard' ? 'Reset & print' : 'Reset password'}
        variant="primary"
        loading={confirmLoading}
      />

      {supervisorNotice && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900 shadow-lg">
          {supervisorNotice}
        </div>
      )}

      <SupervisorModal
        isOpen={showSupervisorModal}
        onClose={() => {
          setShowSupervisorModal(false);
          setSelectedEmployee(null);
        }}
        onSaved={handleSupervisorSaved}
        employee={selectedEmployee}
        departments={departments}
        current={selectedEmployee ? supervisorMap[selectedEmployee.id] || [] : []}
      />

      {/* Modals */}
      <ResetLeaveBalancesModal
        isOpen={showResetBalancesModal}
        onClose={() => setShowResetBalancesModal(false)}
      />

      <EmployeeModal
        isOpen={showEmployeeModal}
        onClose={handleModalClose}
        employee={selectedEmployee}
        mode={modalMode}
        departments={departments}
      />

      <CredentialCard
        isOpen={!!cardInfo}
        onClose={() => setCardInfo(null)}
        employee={cardInfo?.employee}
        password={cardInfo?.password}
      />

      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedEmployee(null);
        }}
        onConfirm={handleDelete}
        employeeName={selectedEmployee ? `${selectedEmployee.first_name} ${selectedEmployee.last_name}` : ''}
      />

      <ReactivateConfirmModal
        isOpen={showReactivateModal}
        onClose={() => {
          setShowReactivateModal(false);
          setSelectedEmployee(null);
        }}
        onConfirm={confirmReactivate}
        employeeName={selectedEmployee ? `${selectedEmployee.first_name} ${selectedEmployee.last_name}` : ''}
      />
    </div>
  );
};

export default Employees;