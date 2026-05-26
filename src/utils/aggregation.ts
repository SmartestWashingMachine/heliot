import { EliotMessage, Task } from '../types/eliot';

export interface AggregationData {
  totalTasks: number;
  totalEvents: number;
  failedTasks: number;
  succeededTasks: number;
  actionTypeCounts: { type: string; count: number }[];
  statusCounts: { status: string; count: number }[];
  timelineBuckets: { time: number; count: number }[];
}

export function aggregateData(messages: EliotMessage[], tasks: Map<string, Task>): AggregationData {
  const actionTypeCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  const taskStatuses = new Map<string, string>();

  for (const msg of messages) {
    if (msg.action_type) {
      actionTypeCounts.set(msg.action_type, (actionTypeCounts.get(msg.action_type) || 0) + 1);
    }
    if (msg.action_status) {
      statusCounts.set(msg.action_status, (statusCounts.get(msg.action_status) || 0) + 1);
    }
    if (msg.action_status && msg.action_status !== 'started') {
      taskStatuses.set(msg.task_uuid, msg.action_status);
    }
  }

  const sortedMessages = [...messages].sort((a, b) => a.timestamp - b.timestamp);
  const timelineBuckets = createTimelineBuckets(sortedMessages, 60);

  const actionTypeArr = Array.from(actionTypeCounts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);

  const statusArr = Array.from(statusCounts.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);

  let failedTasks = 0;
  let succeededTasks = 0;
  for (const [, status] of taskStatuses) {
    if (status === 'failed') failedTasks++;
    else if (status === 'succeeded') succeededTasks++;
  }

  return {
    totalTasks: tasks.size,
    totalEvents: messages.length,
    failedTasks,
    succeededTasks,
    actionTypeCounts: actionTypeArr.slice(0, 10),
    statusCounts: statusArr,
    timelineBuckets,
  };
}

function createTimelineBuckets(messages: EliotMessage[], bucketSizeSeconds: number): { time: number; count: number }[] {
  if (messages.length === 0) return [];

  const minTs = messages[0].timestamp;
  const buckets = new Map<number, number>();

  for (const msg of messages) {
    const bucketIdx = Math.floor((msg.timestamp - minTs) / bucketSizeSeconds);
    const bucketTime = minTs + bucketIdx * bucketSizeSeconds;
    buckets.set(bucketTime, (buckets.get(bucketTime) || 0) + 1);
  }

  return Array.from(buckets.entries())
    .map(([time, count]) => ({ time, count }))
    .sort((a, b) => a.time - b.time);
}

export function formatTimestampShort(ts: number): string {
  const date = new Date(ts * 1000);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
