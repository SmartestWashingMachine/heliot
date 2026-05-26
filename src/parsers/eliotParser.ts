import { EliotMessage, LogFile, Task, TaskNode } from '../types/eliot';

export function parseEliotLog(content: string): LogFile {
  const lines = content.trim().split('\n');
  const messages: EliotMessage[] = [];
  const fieldIndex = new Map<string, Set<unknown>>();

  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const parsed = JSON.parse(line) as EliotMessage;
      if (parsed.task_uuid && parsed.task_level) {
        messages.push(parsed);
        indexField(parsed, fieldIndex);
      }
    } catch {
      // Skip malformed lines
    }
  }

  const tasks = buildTaskTree(messages);
  const durations = calculateDurations(messages);

  return { messages, tasks, fieldIndex, durations };
}

function indexField(msg: EliotMessage, fieldIndex: Map<string, Set<unknown>>): void {
  for (const [key, value] of Object.entries(msg)) {
    if (key === 'task_level') continue;
    if (!fieldIndex.has(key)) {
      fieldIndex.set(key, new Set());
    }
    if (value !== undefined && value !== null) {
      fieldIndex.get(key)!.add(value);
    }
  }
}

function buildTaskTree(messages: EliotMessage[]): Map<string, Task> {
  const taskMap = new Map<string, Task>();

  for (const msg of messages) {
    const { task_uuid } = msg;
    if (!taskMap.has(task_uuid)) {
      taskMap.set(task_uuid, {
        uuid: task_uuid,
        messages: [],
        children: [],
      });
    }
    const task = taskMap.get(task_uuid)!;
    task.messages.push(msg);

    if (!task.rootAction && msg.action_status === 'started' && msg.task_level.length === 1) {
      task.rootAction = msg;
    }
  }

  for (const [_uuid, task] of taskMap) {
    task.children = buildTaskNodes(task.messages);
    const endAction = task.messages.find(
      m => m.action_status === 'succeeded' || m.action_status === 'failed'
    );
    if (endAction && task.rootAction) {
      task.endAction = endAction;
      task.duration = endAction.timestamp - task.rootAction.timestamp;
    }
  }

  return taskMap;
}

function buildTaskNodes(messages: EliotMessage[]): TaskNode[] {
  const nodeMap = new Map<string, TaskNode>();
  const roots: TaskNode[] = [];

  const sorted = [...messages].sort((a, b) => {
    const levelA = a.task_level.join(',');
    const levelB = b.task_level.join(',');
    return levelA.localeCompare(levelB);
  });

  for (const msg of sorted) {
    const levelKey = msg.task_level.join(',');
    const node: TaskNode = {
      message: msg,
      children: [],
      depth: msg.task_level.length,
    };
    nodeMap.set(levelKey, node);

    if (msg.task_level.length === 1) {
      roots.push(node);
    } else {
      const parentLevel = msg.task_level.slice(0, -1).join(',');
      const parent = nodeMap.get(parentLevel);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  return roots;
}

export function formatTimestamp(ts: number): string {
  const date = new Date(ts * 1000);
  return date.toISOString().replace('T', ' ').slice(0, 23);
}

export function formatDuration(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)}μs`;
  if (ms < 1000) return `${ms.toFixed(0)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export function truncateUuid(uuid: string): string {
  return uuid.slice(0, 8);
}

export function calculateDurations(messages: EliotMessage[]): Map<string, number> {
  const durations = new Map<string, number>();
  const sorted = [...messages].sort((a, b) => a.timestamp - b.timestamp);
  
  if (sorted.length === 0) return durations;
  
  const latestTimestamp = sorted[sorted.length - 1].timestamp;
  
  const taskStacks = new Map<string, { level: string; timestamp: number; status: string }[]>();
  
  for (const msg of sorted) {
    const key = `${msg.task_uuid}-${msg.task_level.join("-")}`;
    
    if (!taskStacks.has(msg.task_uuid)) {
      taskStacks.set(msg.task_uuid, []);
    }
    const stack = taskStacks.get(msg.task_uuid)!;
    
    if (msg.action_status === "started") {
      stack.push({
        level: msg.task_level.join(","),
        timestamp: msg.timestamp,
        status: msg.action_status,
      });
    } else if (msg.action_status === "succeeded" || msg.action_status === "failed") {
      let matchedStart = null;
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].status === "started") {
          matchedStart = stack.splice(i, 1)[0];
          break;
        }
      }
      
      if (matchedStart) {
        const durationMs = (msg.timestamp - matchedStart.timestamp) * 1000;
        durations.set(key, durationMs);
        const startKey = `${msg.task_uuid}-${matchedStart.level.replace(/,/g, "-")}`;
        durations.set(startKey, durationMs);
      }
    }
  }
  
  for (const [uuid, stack] of taskStacks) {
    for (const started of stack) {
      if (started.status === "started") {
        const matchingMsg = messages.find(m => 
          m.task_uuid === uuid && m.task_level.join(",") === started.level
        );
        if (matchingMsg) {
          const actualKey = `${matchingMsg.task_uuid}-${matchingMsg.task_level.join("-")}`;
          if (!durations.has(actualKey)) {
            const durationMs = (latestTimestamp - started.timestamp) * 1000;
            durations.set(actualKey, durationMs);
          }
        }
      }
    }
  }
  
  return durations;
}
