import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SantaHat from './SantaHat';
import { 
  CurrencyDollarIcon,
  HomeIcon,
  UsersIcon,
  CalendarIcon,
  MegaphoneIcon,
  UserCircleIcon,
  XMarkIcon,
  BookOpenIcon,
  ChatBubbleLeftIcon, 
  QuestionMarkCircleIcon,
  ClipboardDocumentCheckIcon  ,
  UserGroupIcon,
  LightBulbIcon,
  CalendarDaysIcon,
  SunIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';
import {
  HomeIcon as HomeIconSolid,
  UsersIcon as UsersIconSolid,
} from '@heroicons/react/24/solid';


// One menu entry: icon tile, label, and a dot when it is the current page.
const NavItem = ({ item, onNavigate }) => (
  <NavLink
    to={item.href}
    onClick={onNavigate}
    className={({ isActive }) =>
      `group flex items-center rounded-xl px-3 py-2 transition-all duration-200 ${
        isActive
          ? 'border border-brand-200 bg-[#f3e5f5] text-brand-600 shadow-sm'
          : 'border border-transparent text-[#5f5f6b] hover:bg-[#f8ecf8] hover:text-brand-600'
      }`
    }
  >
    {({ isActive }) => (
      <>
        <div
          className={`mr-3 flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-200 ${
            isActive ? 'bg-white text-brand-600 shadow-sm' : 'bg-transparent text-current group-hover:bg-white/70'
          }`}
        >
          {isActive && item.iconSolid ? <item.iconSolid className="h-5 w-5" /> : <item.icon className="h-5 w-5" />}
        </div>
        <span className="text-sm font-medium">{item.name}</span>
        {isActive && <div className="ml-auto h-2 w-2 rounded-full bg-brand-600" />}
      </>
    )}
  </NavLink>
);

const Sidebar = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === 'admin';

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Close menu on escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  // Dashboard stands alone at the top; everything else lives in a collapsible group.
  const dashboardItem = { name: 'Dashboard', href: '/dashboard', icon: HomeIcon, iconSolid: HomeIconSolid };

  const adminGroups = [
    {
      key: 'people',
      label: 'People & Pay',
      items: [
        { name: 'Employees', href: '/employees', icon: UsersIcon, iconSolid: UsersIconSolid },
        { name: 'Payslips', href: '/payslips', icon: CurrencyDollarIcon },
      ],
    },
    {
      key: 'leave',
      label: 'Leave',
      items: [
        { name: 'Leave Requests', href: '/leave-requests', icon: CalendarIcon },
        { name: 'Leave Calendar', href: '/leave-calendar', icon: CalendarDaysIcon },
        { name: 'Holidays', href: '/holidays', icon: SunIcon },
      ],
    },
    {
      key: 'engage',
      label: 'Communication',
      items: [
        { name: 'Announcements', href: '/announcements', icon: MegaphoneIcon },
        { name: 'Daily Trivia', href: '/trivia', icon: LightBulbIcon },
      ],
    },
    {
      key: 'resources',
      label: 'Resources',
      items: [
        { name: 'Employee Handbook', href: '/policies', icon: BookOpenIcon },
        { name: 'Feedback', href: '/feedback', icon: ChatBubbleLeftIcon },
      ],
    },
  ];

  // Employees who supervise a department also get the team approval page
  const isSupervisor = !isAdmin && (user?.supervised_departments?.length || 0) > 0;
  const supervisorItem = { name: 'Team Leave Requests', href: '/team-leave-requests', icon: CalendarIcon };

  const employeeGroups = [
    {
      key: 'me',
      label: 'My Work',
      items: [
        { name: 'My Profile', href: '/my-profile', icon: UserCircleIcon },
        { name: 'My Payslips', href: '/my-payslips', icon: CurrencyDollarIcon },
      ],
    },
    {
      key: 'leave',
      label: 'Leave',
      items: [
        { name: 'My Leave Requests', href: '/my-leave-requests', icon: CalendarIcon },
        ...(isSupervisor ? [supervisorItem] : []),
        { name: 'Leave Calendar', href: '/leave-calendar', icon: CalendarDaysIcon },
      ],
    },
    {
      key: 'community',
      label: 'Community',
      items: [
        { name: 'Announcements', href: '/announcements', icon: MegaphoneIcon },
        { name: 'Meet the Team', href: '/directory', icon: UserGroupIcon },
      ],
    },
    {
      key: 'help',
      label: 'Help & Resources',
      items: [
        { name: 'Employee Handbook', href: '/policies', icon: BookOpenIcon },
        { name: 'Support', href: '/support', icon: ChatBubbleLeftIcon },
      ],
    },
  ];
  const groups = isAdmin ? adminGroups : employeeGroups;

  // Which groups the person has folded away. Remembered on this device; if the browser
  // will not let us store it, the menu simply starts open each time.
  const STORAGE_KEY = 'sidebar-collapsed-groups';
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const saveCollapsed = (next) => {
    setCollapsed(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* private mode or storage blocked: ignore */
    }
  };
  const toggleGroup = (key) =>
    saveCollapsed(collapsed.includes(key) ? collapsed.filter((k) => k !== key) : [...collapsed, key]);

  // Going to a page inside a folded group opens that group, so the current page is never hidden.
  const activeGroupKey = groups.find((g) =>
    g.items.some((i) => location.pathname === i.href || location.pathname.startsWith(`${i.href}/`))
  )?.key;
  useEffect(() => {
    if (activeGroupKey && collapsed.includes(activeGroupKey)) {
      saveCollapsed(collapsed.filter((k) => k !== activeGroupKey));
    }
  }, [location.pathname]);

  // Sidebar content component
  const SidebarContent = () => (
    <>
      {/* Header */}
      <div className="flex h-16 items-center justify-start gap-3 border-b border-[#993399] bg-brand-600 pl-4 pr-14 lg:pr-4">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
          <SantaHat />
          <img
            src="https://lemonethotel.ph/wp-content/uploads/2025/12/le-monet-logo-1024x909.png"
            alt="Lemonet Logo"
            className="h-7 w-7 object-contain"
          />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">
          EmployeePortal
        </h1>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4" aria-label="Main">
        <div className="space-y-1">
          <NavItem item={dashboardItem} onNavigate={() => setIsMobileMenuOpen(false)} />
        </div>

        {groups.map((group) => {
          const open = !collapsed.includes(group.key);
          const panelId = `sidebar-group-${group.key}`;
          return (
            <div key={group.key} className="mt-4">
              <button
                type="button"
                onClick={() => toggleGroup(group.key)}
                aria-expanded={open}
                aria-controls={panelId}
                className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 transition hover:bg-[#f8ecf8] hover:text-brand-600"
              >
                <span>{group.label}</span>
                <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${open ? '' : '-rotate-90'}`} />
              </button>
              {open && (
                <div id={panelId} className="mt-1 space-y-1">
                  {group.items.map((item) => (
                    <NavItem key={item.name} item={item} onNavigate={() => setIsMobileMenuOpen(false)} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-brand-200 p-4">
        <div className="rounded-2xl border border-brand-200 bg-brand-100 p-4 shadow-sm">
          <div className="flex items-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white shadow-sm">
              {user?.first_name?.charAt(0) || 'U'}
              {user?.last_name?.charAt(0) || ''}
            </div>

            <div className="ml-3 flex-1">
              <p className="text-xs font-medium text-[#a64ca6]">Logged in as</p>
              <p className="text-sm font-semibold text-gray-800 truncate">
                {user?.first_name || 'User'} {user?.last_name || ''}
              </p>
              <p className="text-xs capitalize text-gray-500">{user?.role}</p>
            </div>

            <div
              className={`h-2.5 w-2.5 rounded-full ${
                user?.is_active ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar - Static, not fixed */}
      <div className="hidden lg:block w-64 bg-[#fbf7fc] border-r border-brand-200 shadow-sm overflow-y-auto shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden transition-opacity duration-300"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          
          {/* Mobile Sidebar */}
          <div className="fixed left-0 top-0 z-50 h-full w-64 bg-[#fbf7fc] border-r border-brand-200 shadow-xl lg:hidden transform transition-transform duration-300 ease-out">
            {/* Close Button */}
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-lg bg-white/20 p-1.5 text-white hover:bg-white/30 transition-colors"
              aria-label="Close menu"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
            
            <div className="h-full overflow-y-auto">
              <SidebarContent />
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Sidebar;