import { useState, useCallback } from 'react';
import { Task, TaskNode } from '../types/eliot';
import { formatTimestamp, formatDuration, truncateUuid } from '../parsers/eliotParser';
import './TreeView.css';

interface TreeViewProps {
  tasks: Map<string, Task>;
  onSelectTask: (taskUuid: string) => void;
}

export function TreeView({ tasks, onSelectTask }: TreeViewProps) {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());

  const toggleTask = useCallback((uuid: string) => {
    setExpandedTasks(prev => {
      const next = new Set(prev);
      if (next.has(uuid)) next.delete(uuid);
      else next.add(uuid);
      return next;
    });
  }, []);

  return (
    <div className="tree-view">
      {Array.from(tasks.values()).map(task => (
        <TaskTreeItem
          key={task.uuid}
          task={task}
          isExpanded={expandedTasks.has(task.uuid)}
          onToggle={() => toggleTask(task.uuid)}
          onSelectTask={onSelectTask}
          depth={0}
        />
      ))}
    </div>
  );
}

interface TaskTreeItemProps {
  task: Task;
  isExpanded: boolean;
  onToggle: () => void;
  onSelectTask: (uuid: string) => void;
  depth: number;
}

function TaskTreeItem({ task, isExpanded, onToggle, onSelectTask, depth }: TaskTreeItemProps) {
  const hasChildren = task.children.length > 0;
  const statusClass = task.endAction?.action_status === 'failed' ? 'failed' : 
                      task.endAction?.action_status === 'succeeded' ? 'succeeded' : '';

  return (
    <div className="task-tree-item">
      <div className={`task-header ${statusClass}`} style={{ paddingLeft: depth * 20 }}>
        <span className="tree-toggle" onClick={onToggle}>
          {hasChildren ? (isExpanded ? '▼' : '▶') : '•'}
        </span>
        <span className="task-uuid" onClick={() => onSelectTask(task.uuid)}>
          {truncateUuid(task.uuid)}
        </span>
        {task.rootAction && (
          <>
            <span className="task-action">{task.rootAction.action_type}</span>
            <span className="task-time">{formatTimestamp(task.rootAction.timestamp)}</span>
            {task.duration !== undefined && (
              <span className="task-duration">⧖ {formatDuration(task.duration)}</span>
            )}
            <span className={`task-status ${statusClass}`}>{task.endAction?.action_status || 'running'}</span>
          </>
        )}
      </div>
      {isExpanded && task.children.map((node, i) => (
        <TreeNode key={i} node={node} onSelectTask={onSelectTask} />
      ))}
    </div>
  );
}

interface TreeNodeProps {
  node: TaskNode;
  onSelectTask: (uuid: string) => void;
}

function TreeNode({ node, onSelectTask }: TreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = node.children.length > 0;
  const msg = node.message;
  const statusClass = msg.action_status === 'failed' ? 'failed' : 
                      msg.action_status === 'succeeded' ? 'succeeded' : '';

  return (
    <div className="tree-node">
      <div className={`node-row ${statusClass}`} style={{ paddingLeft: node.depth * 20 + 24 }}>
        <span className="tree-toggle" onClick={() => setIsExpanded(!isExpanded)}>
          {hasChildren ? (isExpanded ? '▼' : '▶') : '•'}
        </span>
        <span className="node-level">[{msg.task_level.join('.')}]</span>
        <span className="node-action">{msg.action_type || msg.message_type}</span>
        <span className="node-status">{msg.action_status || '-'}</span>
        <span className="node-time">{formatTimestamp(msg.timestamp)}</span>
      </div>
      {isExpanded && node.children.map((child, i) => (
        <TreeNode key={i} node={child} onSelectTask={onSelectTask} />
      ))}
    </div>
  );
}
