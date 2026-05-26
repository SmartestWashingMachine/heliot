import { AggregationData, formatTimestampShort } from '../utils/aggregation';
import './StatsPanel.css';

interface StatsPanelProps {
  data: AggregationData | null;
  onFilterByActionType: (type: string) => void;
  onFilterByStatus: (status: string) => void;
}

export function StatsPanel({ data, onFilterByActionType, onFilterByStatus }: StatsPanelProps) {
  if (!data) return null;

  const maxCount = Math.max(...data.actionTypeCounts.map(a => a.count), 1);

  return (
    <div className="stats-panel">
      <div className="stats-section">
        <h4>Status</h4>
        <div className="status-pills">
          {data.statusCounts.map(item => (
            <span
              key={item.status}
              className={`status-pill ${item.status}`}
              onClick={() => onFilterByStatus(item.status)}
            >
              {item.status}: {item.count}
            </span>
          ))}
        </div>
      </div>

      <div className="stats-section">
        <h4>Action Types</h4>
        <div className="bar-chart">
          {data.actionTypeCounts.map(item => (
            <div
              key={item.type}
              className="bar-row"
              onClick={() => onFilterByActionType(item.type)}
              title={`Filter by ${item.type}`}
            >
              <span className="bar-label">{item.type.split(':').pop()}</span>
              <div className="bar-container">
                <div
                  className="bar-fill"
                  style={{ width: `${(item.count / maxCount) * 100}%` }}
                />
              </div>
              <span className="bar-value">{item.count}</span>
            </div>
          ))}
        </div>
      </div>

      {data.timelineBuckets.length > 0 && (
        <div className="stats-section">
          <h4>Timeline</h4>
          <div className="timeline-chart">
            {data.timelineBuckets.map((bucket, i) => {
              const maxBucket = Math.max(...data.timelineBuckets.map(b => b.count), 1);
              return (
                <div
                  key={i}
                  className="timeline-bar"
                  style={{ height: `${(bucket.count / maxBucket) * 100}%` }}
                  title={`${formatTimestampShort(bucket.time)}: ${bucket.count}`}
                />
              );
            })}
          </div>
          <div className="timeline-labels">
            <span>{formatTimestampShort(data.timelineBuckets[0]?.time || 0)}</span>
            <span>{formatTimestampShort(data.timelineBuckets[data.timelineBuckets.length - 1]?.time || 0)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
