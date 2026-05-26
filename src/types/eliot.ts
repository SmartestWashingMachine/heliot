export interface EliotMessage {
  task_uuid: string;
  task_level: number[];
  timestamp: number;
  action_type?: string;
  action_status?: 'started' | 'succeeded' | 'failed';
  message_type?: string;
  [key: string]: unknown;
}

export interface Task {
  uuid: string;
  messages: EliotMessage[];
  rootAction?: EliotMessage;
  endAction?: EliotMessage;
  duration?: number;
  children: TaskNode[];
}

export interface TaskNode {
  message: EliotMessage;
  children: TaskNode[];
  depth: number;
}

export interface LogFile {
  messages: EliotMessage[];
  tasks: Map<string, Task>;
  fieldIndex: Map<string, Set<unknown>>;
  durations: Map<string, number>;
}

export interface FilterState {
  searchFields: string[];
  actionTypes: string[];
  actionStatuses: ('started' | 'succeeded' | 'failed')[];
  taskUuids: string[];
  dateRange: {
    start: number | null;
    end: number | null;
  };
  minDuration: number;
}

export interface AppState {
  logFile: LogFile | null;
  filteredMessages: EliotMessage[];
  filters: FilterState;
  selectedTaskUuid: string | null;
  isLoading: boolean;
  error: string | null;
}

export type AppAction =
  | { type: 'SET_LOG_FILE'; payload: LogFile }
  | { type: 'SET_FILTERED_MESSAGES'; payload: EliotMessage[] }
  | { type: 'SET_FILTERS'; payload: Partial<FilterState> }
  | { type: 'SELECT_TASK'; payload: string | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'CLEAR' };
