import { FilterState } from '../types/eliot';
import './FilterBar.css';

interface FilterBarProps {
  filters: FilterState;
  onFilterChange: (filters: Partial<FilterState>) => void;
}

export function FilterBar({ filters, onFilterChange }: FilterBarProps) {
  const formatDate = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10);
  const formatTime = (ts: number) => new Date(ts * 1000).toISOString().slice(11, 16);

  const handleStatusToggle = (status: 'started' | 'succeeded' | 'failed') => {
    const current = filters.actionStatuses;
    if (current.includes(status)) {
      onFilterChange({ actionStatuses: current.filter(s => s !== status) });
    } else {
      onFilterChange({ actionStatuses: [...current, status] });
    }
  };

  const handleSearchFieldChange = (index: number, value: string) => {
    const newFields = [...filters.searchFields];
    newFields[index] = value;
    onFilterChange({ searchFields: newFields });
  };

  const handleAddSearchField = () => {
    onFilterChange({ searchFields: [...filters.searchFields, ''] });
  };

  const handleRemoveSearchField = (index: number) => {
    const newFields = filters.searchFields.filter((_, i) => i !== index);
    onFilterChange({ searchFields: newFields });
  };

  return (
    <div className="filter-bar">
      <div className="filter-group search-fields">
        {filters.searchFields.map((field, index) => (
          <div key={index} className="search-field-wrapper">
            <input
              type="text"
              placeholder="Search..."
              value={field}
              onChange={e => handleSearchFieldChange(index, e.target.value)}
              className="search-input"
            />
            {filters.searchFields.length > 1 && (
              <button
                type="button"
                className="remove-search-btn"
                onClick={() => handleRemoveSearchField(index)}
                title="Remove search field"
              >
                ×
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          className="add-search-btn"
          onClick={handleAddSearchField}
          title="Add another search field"
        >
          +
        </button>
      </div>

      <div className="filter-group status-filters">
        <label className={`status-chip ${filters.actionStatuses.includes('started') ? 'active' : ''}`}>
          <input
            type="checkbox"
            checked={filters.actionStatuses.includes('started')}
            onChange={() => handleStatusToggle('started')}
          />
          started
        </label>
        <label className={`status-chip success ${filters.actionStatuses.includes('succeeded') ? 'active' : ''}`}>
          <input
            type="checkbox"
            checked={filters.actionStatuses.includes('succeeded')}
            onChange={() => handleStatusToggle('succeeded')}
          />
          succeeded
        </label>
        <label className={`status-chip failed ${filters.actionStatuses.includes('failed') ? 'active' : ''}`}>
          <input
            type="checkbox"
            checked={filters.actionStatuses.includes('failed')}
            onChange={() => handleStatusToggle('failed')}
          />
          failed
        </label>
      </div>

      <div className="filter-group date-filters">
        <input
          type="date"
          value={filters.dateRange.start ? formatDate(filters.dateRange.start) : ''}
          onChange={e => {
            const current = filters.dateRange.start ? new Date(filters.dateRange.start * 1000) : new Date();
            const newDate = e.target.value ? new Date(e.target.value) : null;
            if (newDate) {
              current.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
              onFilterChange({
                dateRange: { ...filters.dateRange, start: current.getTime() / 1000 }
              });
            } else {
              onFilterChange({
                dateRange: { ...filters.dateRange, start: null }
              });
            }
          }}
          className="date-input"
          title="Start date"
        />
        <input
          type="time"
          value={filters.dateRange.start ? formatTime(filters.dateRange.start) : ''}
          onChange={e => {
            if (!filters.dateRange.start) return;
            const current = new Date(filters.dateRange.start * 1000);
            const [hours, minutes] = e.target.value.split(':').map(Number);
            current.setHours(hours, minutes, 0, 0);
            onFilterChange({
              dateRange: { ...filters.dateRange, start: current.getTime() / 1000 }
            });
          }}
          className="time-input"
          title="Start time"
        />
        <span className="date-separator">to</span>
        <input
          type="date"
          value={filters.dateRange.end ? formatDate(filters.dateRange.end) : ''}
          onChange={e => {
            const current = filters.dateRange.end ? new Date(filters.dateRange.end * 1000) : new Date();
            const newDate = e.target.value ? new Date(e.target.value) : null;
            if (newDate) {
              current.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
              onFilterChange({
                dateRange: { ...filters.dateRange, end: current.getTime() / 1000 }
              });
            } else {
              onFilterChange({
                dateRange: { ...filters.dateRange, end: null }
              });
            }
          }}
          className="date-input"
          title="End date"
        />
        <input
          type="time"
          value={filters.dateRange.end ? formatTime(filters.dateRange.end) : ''}
          onChange={e => {
            if (!filters.dateRange.end) return;
            const current = new Date(filters.dateRange.end * 1000);
            const [hours, minutes] = e.target.value.split(':').map(Number);
            current.setHours(hours, minutes, 59, 999);
            onFilterChange({
              dateRange: { ...filters.dateRange, end: current.getTime() / 1000 }
            });
          }}
          className="time-input"
          title="End time"
        />
      </div>

      <div className="filter-group">
        <input
          type="text"
          placeholder="Min duration (ms)"
          value={filters.minDuration || ''}
          onChange={e => {
            const val = e.target.value;
            const parsed = parseInt(val, 10);
            onFilterChange({ minDuration: val && !isNaN(parsed) ? parsed : 0 });
          }}
          className="duration-input"
        />
      </div>
    </div>
  );
}
