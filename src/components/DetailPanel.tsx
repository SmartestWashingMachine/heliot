import { useMemo } from 'react';
import { Virtuoso } from 'react-virtuoso';
import { Task, EliotMessage } from '../types/eliot';
import { formatTimestamp, formatDuration } from '../parsers/eliotParser';
import './DetailPanel.css';

interface DetailPanelProps {
  task: Task | null;
  onClose: () => void;
}

function sortMessages(messages: EliotMessage[]): EliotMessage[] {
  return [...messages].sort((a, b) => {
    const levelA = a.task_level.join(',');
    const levelB = b.task_level.join(',');
    return levelA.localeCompare(levelB);
  });
}

export function DetailPanel({ task, onClose }: DetailPanelProps) {
  if (!task) return null;

  const sortedMessages = useMemo(() => sortMessages(task.messages), [task.messages]);

  const messageRenderer = (index: number) => {
    const msg = sortedMessages[index];
    return (
      <div key={index} className={`message-item ${msg.action_status || ''}`}>
        <div className="message-header">
          <span className="message-level">[{msg.task_level.join('.')}]</span>
          <span className="message-type">{msg.action_type || msg.message_type}</span>
          <span className={`message-status ${msg.action_status}`}>{msg.action_status || '-'}</span>
          <span className="message-time">{formatTimestamp(msg.timestamp)}</span>
        </div>
        <pre className="message-body">{JSON.stringify(msg, null, 2)}</pre>
      </div>
    );
  };

  return (
    <div className="detail-panel">
      <div className="detail-header">
        <h3>Task: {task.uuid}</h3>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>
      <div className="detail-content">
        <div className="detail-stats">
          <div className="detail-stat">
            <span className="label">Events</span>
            <span className="value">{task.messages.length}</span>
          </div>
          {task.duration !== undefined && (
            <div className="detail-stat">
              <span className="label">Duration</span>
              <span className="value">{formatDuration(task.duration)}</span>
            </div>
          )}
          <div className="detail-stat">
            <span className="label">Status</span>
            <span className={`value ${task.endAction?.action_status}`}>
              {task.endAction?.action_status || 'running'}
            </span>
          </div>
        </div>

        <h4>Messages</h4>
        <div className="message-list">
          <Virtuoso
            style={{ height: '100%' }}
            totalCount={sortedMessages.length}
            itemContent={messageRenderer}
          />
        </div>
      </div>
    </div>
  );
}
