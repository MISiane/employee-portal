import { useState } from 'react';
import {
  CalendarDaysIcon, UsersIcon, InboxIcon,
} from '@heroicons/react/24/outline';
import {
  Badge, Button, Card, DataTable, EmptyState, Field, FilterBar, Input, Modal, Notice, PageHeader,
  Pagination, Select, Tabs, Textarea, TableSkeleton, STATUS_TONE,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';

// Preview of the shared parts (admins only, not in the menu): /ui-kit
// Use it to check a part in light, dark and phone width before using it on a page.

const SAMPLE = [
  { id: 1, name: 'Maria Santos', dept: 'Front Office', dates: 'Jan 12 – Jan 14', days: 3, status: 'pending' },
  { id: 2, name: 'Jun Cruz', dept: 'Housekeeping', dates: 'Jan 18', days: 1, status: 'approved' },
  { id: 3, name: 'Lea Tan', dept: 'Food and Beverage', dates: 'Jan 25 – Jan 29', days: 5, status: 'rejected' },
  { id: 4, name: 'Ana Reyes', dept: 'Front Office', dates: 'Feb 1 – Feb 2', days: 2, status: 'pending_supervisor' },
];
const LABEL = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', pending_supervisor: 'With supervisor' };

const Section = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold text-brand-900">{title}</h2>
    {children}
  </section>
);

const UiKit = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('pending');
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [page, setPage] = useState(2);
  const [open, setOpen] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false);
  const [showLoading, setShowLoading] = useState(false);

  if (user?.role !== 'admin') return <p className="p-6 text-sm text-gray-600">Only admins can open the UI kit preview.</p>;

  const rows = SAMPLE.filter(
    (r) => (!dept || r.dept === dept) && (!q || r.name.toLowerCase().includes(q.toLowerCase()))
  );

  const columns = [
    {
      key: 'name',
      header: 'Employee',
      render: (r) => (
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-900">
            {r.name.split(' ').map((w) => w[0]).join('')}
          </span>
          <div>
            <p className="font-semibold">{r.name}</p>
            <p className="text-xs text-gray-500">{r.dept}</p>
          </div>
        </div>
      ),
    },
    { key: 'dates', header: 'Dates' },
    { key: 'days', header: 'Days', align: 'right' },
    { key: 'status', header: 'Status', render: (r) => <Badge tone={STATUS_TONE[r.status]}>{LABEL[r.status]}</Badge> },
    { key: 'act', header: '', align: 'right', render: () => <Button variant="secondary" size="sm">View</Button> },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        icon={CalendarDaysIcon}
        title="UI kit"
        subtitle="The shared parts every page will use."
        actions={<><Button variant="secondary">Secondary</Button><Button>Primary</Button></>}
      >
        <Tabs
          items={[{ key: 'pending', label: 'Pending', count: 4 }, { key: 'approved', label: 'Approved' }, { key: 'all', label: 'All' }]}
          value={tab}
          onChange={setTab}
        />
      </PageHeader>

      <Section title="Buttons and badges">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Save changes</Button>
            <Button variant="secondary">Export</Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="danger">Delete</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
            <Button icon={UsersIcon} variant="secondary" size="sm">With icon</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ok">Approved</Badge><Badge tone="warn">Pending</Badge><Badge tone="bad">Rejected</Badge>
            <Badge tone="info">Info</Badge><Badge tone="rose">Holiday</Badge><Badge tone="brand">Brand</Badge><Badge tone="mute">Inactive</Badge>
          </div>
        </Card>
      </Section>

      <Section title="Filter bar, table and pagination">
        <FilterBar
          search={{ value: q, onChange: setQ, placeholder: 'Search by name' }}
          filters={[
            {
              key: 'dept', label: 'Department', value: dept, onChange: setDept,
              options: [{ value: '', label: 'All departments' }, { value: 'Front Office', label: 'Front Office' }, { value: 'Housekeeping', label: 'Housekeeping' }],
            },
          ]}
          count={rows.length}
          showClear={Boolean(q || dept)}
          onClear={() => { setQ(''); setDept(''); }}
        >
          <Button variant="secondary" size="sm" onClick={() => setShowEmpty((v) => !v)}>{showEmpty ? 'Show rows' : 'Show empty'}</Button>
          <Button variant="secondary" size="sm" onClick={() => setShowLoading((v) => !v)}>{showLoading ? 'Stop loading' : 'Show loading'}</Button>
        </FilterBar>
        <DataTable
          columns={columns}
          rows={showEmpty ? [] : rows}
          loading={showLoading}
          empty={<EmptyState icon={InboxIcon} title="No leave requests yet" text="When your team files a request, it shows up here." action={<Button variant="secondary" size="sm" onClick={() => { setQ(''); setDept(''); setShowEmpty(false); }}>Clear filters</Button>} />}
          footer={<Pagination page={page} pageSize={10} total={124} onChange={setPage} />}
        />
      </Section>

      <Section title="Notices and cards">
        <div className="grid gap-4 md:grid-cols-3">
          <Card><p className="text-3xl font-bold tabular-nums">12</p><p className="text-sm text-gray-600">On leave this week</p></Card>
          <Card><p className="font-semibold">Today is a holiday</p><p className="text-sm text-gray-600">Rizal Day · Regular Holiday · 100% premium pay</p></Card>
          <Card variant="quiet"><p className="font-semibold">Quiet card</p><p className="text-sm text-gray-600">Secondary information.</p></Card>
        </div>
        <div className="space-y-2">
          <Notice tone="info">Payslips for the Jan 11–25 cutoff are released on Jan 28.</Notice>
          <Notice tone="warn" title="Possible clash">Two other people from Front Office are on leave on these dates.</Notice>
          <Notice tone="ok">Your leave request was submitted.</Notice>
          <Notice tone="bad">We could not save your changes. Check the highlighted fields and try again.</Notice>
        </div>
      </Section>

      <Section title="Dialog and form fields">
        <Card className="flex flex-wrap items-center gap-3">
          <Button onClick={() => setOpen(true)}>Open dialog</Button>
          <span className="text-sm text-gray-600">Uses the shared Modal with a footer.</span>
        </Card>
        <Modal
          isOpen={open}
          onClose={() => setOpen(false)}
          title="Add a holiday"
          size="md"
          footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => setOpen(false)}>Save holiday</Button></>}
        >
          <div className="space-y-4 p-6">
            <Field label="Name" required>{(id) => <Input id={id} defaultValue="Araw ng Kagitingan" />}</Field>
            <Field label="Type" hint="Premium pay fills in from the type. You can change it.">
              {(id) => <Select id={id}><option>Regular Holiday</option><option>Special Non-Working</option></Select>}
            </Field>
            <Field label="Note" error="Add at least 20 characters.">{(id) => <Textarea id={id} placeholder="Optional" />}</Field>
          </div>
        </Modal>
      </Section>

      <Section title="Loading">
        <Card padded={false}><TableSkeleton rows={3} cols={4} /></Card>
      </Section>
    </div>
  );
};

export default UiKit;
