import { EliotMessage, FilterState, LogFile } from '../types/eliot';

export function applyFilters(messages: EliotMessage[], filters: FilterState, logFile: LogFile | null): EliotMessage[] {
  let filtered = messages;

  const searchInputs = filters.searchFields.filter(s => s && s.trim());
  
  for (const searchInput of searchInputs) {
    const search = searchInput.toLowerCase();
    filtered = filtered.filter(msg => {
      const str = JSON.stringify(msg).toLowerCase();
      return str.includes(search);
    });
  }

  if (filters.actionTypes.length > 0) {
    filtered = filtered.filter(msg => 
      msg.action_type && filters.actionTypes.includes(msg.action_type)
    );
  }

  if (filters.actionStatuses.length > 0) {
    filtered = filtered.filter(msg => {
      if (msg.action_status && filters.actionStatuses.includes(msg.action_status)) {
        return true;
      }
      if (filters.actionStatuses.includes("failed") && 
          msg.message_type && 
          String(msg.message_type).startsWith("Traceback")) {
        return true;
      }
      return false;
    });
  }

  if (filters.taskUuids.length > 0) {
    filtered = filtered.filter(msg =>
      filters.taskUuids.includes(msg.task_uuid)
    );
  }

  if (filters.dateRange.start !== null) {
    filtered = filtered.filter(msg => msg.timestamp >= filters.dateRange.start!);
  }

  if (filters.dateRange.end !== null) {
    filtered = filtered.filter(msg => msg.timestamp <= filters.dateRange.end!);
  }

  if (filters.minDuration > 0 && logFile?.durations) {
    filtered = filtered.filter(msg => {
      const key = `${msg.task_uuid}-${msg.task_level.join("-")}`;
      const duration = logFile.durations.get(key);
      return duration !== undefined && duration >= filters.minDuration;
    });
  }

  return filtered;
}

export function getUniqueActionTypes(messages: EliotMessage[]): string[] {
  const types = new Set<string>();
  for (const msg of messages) {
    if (msg.action_type) types.add(msg.action_type);
  }
  return Array.from(types).sort();
}

export function getUniqueTaskUuids(messages: EliotMessage[]): string[] {
  const uuids = new Set<string>();
  for (const msg of messages) {
    uuids.add(msg.task_uuid);
  }
  return Array.from(uuids).sort();
}

export function getTimeRange(messages: EliotMessage[]): { min: number; max: number } {
  if (messages.length === 0) return { min: 0, max: 0 };
  let min = Infinity;
  let max = -Infinity;
  for (const msg of messages) {
    if (msg.timestamp < min) min = msg.timestamp;
    if (msg.timestamp > max) max = msg.timestamp;
  }
  return { min, max };
}
