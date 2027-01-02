import { useEffect, useState } from 'react';
import Modal from '../Common/Modal';
import { getBalanceResetPreview, resetLeaveBalances } from '../../api/leave';

const ResetLeaveBalancesModal = ({ isOpen, onClose }) => {
  const [preview, setPreview] = useState(null);
  const [year, setYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setPreview(null);
    setYear('');
    setError('');
    setResult(null);
    setLoading(true);
    getBalanceResetPreview()
      .then((data) => {
        setPreview(data);
        setYear(String(data.proposedYear));
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Could not load the leave balance preview.');
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const yearNumber = Number(year);
  const yearValid = Boolean(preview)
    && Number.isInteger(yearNumber)
    && yearNumber > preview.activeYear
    && yearNumber <= 9999;

  const employees = preview?.employees || [];
  const missing = yearValid
    ? employees.filter((e) => !(e.balance_years || []).map(Number).includes(yearNumber))
    : [];
  const existing = yearValid ? employees.length - missing.length : 0;

  const handleReset = async () => {
    if (!yearValid) return;
    setLoading(true);
    setError('');
    try {
      const data = await resetLeaveBalances(yearNumber);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not reset leave balances.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? undefined : onClose}
      title="Reset leave balances"
      size="lg"
      closeOnBackdrop={!loading}
      closeOnEsc={!loading}
      showCloseButton={!loading}
      footer={result ? (
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg bg-[#800080] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#660066] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
        >
          Done
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={loading || !yearValid}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            {loading ? 'Resetting...' : `Start cycle ${yearValid ? yearNumber : ''}`}
          </button>
        </>
      )}
    >
      <div className="space-y-4 p-6 text-sm">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">{error}</div>
        )}

        {result ? (
          <div className="space-y-2">
            <p className="font-medium text-green-800">Leave balance cycle {result.activeYear} has started.</p>
            <p className="text-gray-600">
              {result.created} employee{result.created === 1 ? '' : 's'} received a new 0-day balance.
              {result.skipped > 0 && ` ${result.skipped} already had a row for this cycle and were left untouched.`}
            </p>
            <p className="text-gray-600">
              Assign each employee's days from Employees → Edit → Leave Balances. Cycle {result.previousYear} stays available as read-only history.
            </p>
          </div>
        ) : !preview && loading ? (
          <p className="text-gray-500">Loading preview…</p>
        ) : preview && (
          <>
            <p>
              The active leave cycle is <strong>{preview.activeYear}</strong>. Starting a new cycle creates a row at{' '}
              <strong>0 vacation / 0 sick / 0 emergency / 0 special</strong> for every active employee. Nothing is carried over.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700" htmlFor="new-cycle-year">
                New cycle year
              </label>
              <input
                id="new-cycle-year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                min={preview.activeYear + 1}
                className="w-40 rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#800080]"
              />
              {year !== '' && !yearValid && (
                <p className="mt-1 text-xs text-red-600">Enter a year after {preview.activeYear}.</p>
              )}
            </div>
            {yearValid && (
              <>
                <p className="text-gray-700">
                  <strong>{missing.length}</strong> active employee{missing.length === 1 ? '' : 's'} will get 0 balances for {yearNumber}.
                  {existing > 0 && ` ${existing} already have a row for ${yearNumber} and are left untouched.`}
                  {' '}Inactive employees are skipped.
                </p>
                {missing.length > 0 && (
                  <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50 text-left text-gray-500">
                        <tr>
                          <th className="px-3 py-2 font-medium">Employee</th>
                          <th className="px-3 py-2 font-medium">Department</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {missing.map((e) => (
                          <tr key={e.id}>
                            <td className="px-3 py-1.5">{e.first_name} {e.last_name}</td>
                            <td className="px-3 py-1.5 text-gray-500">{e.department || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  Cycle {preview.activeYear} balances are kept as read-only history. After this, leave approvals with pay
                  are charged to cycle {yearNumber}, and employees start with 0 days until you assign their balances.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export default ResetLeaveBalancesModal;
