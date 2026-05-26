import { useReducer, useCallback, useMemo, useEffect, useRef } from "react";
import { AppState, AppAction, FilterState, LogFile, Task } from "./types/eliot";
import { FileDropZone } from "./components/FileDropZone";
import { FilterBar } from "./components/FilterBar";
import { FlatTable } from "./components/FlatTable";
import { StatsPanel } from "./components/StatsPanel";
import { DetailPanel } from "./components/DetailPanel";
import {
  applyFilters,
  getTimeRange,
} from "./utils/filters";
import { aggregateData, AggregationData } from "./utils/aggregation";
import "./App.css";

const initialFilters: FilterState = {
  searchFields: [""],
  actionTypes: [],
  actionStatuses: [],
  taskUuids: [],
  dateRange: { start: null, end: null },
  minDuration: 0,
};

const initialState: AppState = {
  logFile: null,
  filteredMessages: [],
  filters: initialFilters,
  selectedTaskUuid: null,
  isLoading: false,
  error: null,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_LOG_FILE":
      return {
        ...state,
        logFile: action.payload,
        filteredMessages: action.payload.messages,
      };
    case "SET_FILTERED_MESSAGES":
      return { ...state, filteredMessages: action.payload };
    case "SET_FILTERS":
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
      };
    case "SELECT_TASK":
      return { ...state, selectedTaskUuid: action.payload };
    case "SET_LOADING":
      return { ...state, isLoading: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "CLEAR":
      return initialState;
    default:
      return state;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const handleFileLoaded = useCallback((logFile: LogFile) => {
    const timeRange = getTimeRange(logFile.messages);
    dispatch({ type: "SET_LOG_FILE", payload: logFile });
    dispatch({
      type: "SET_FILTERS",
      payload: {
        ...initialFilters,
        dateRange: { start: timeRange.min, end: timeRange.max },
      },
    });
  }, []);

  const handleFilterChange = useCallback((newFilters: Partial<FilterState>) => {
    dispatch({ type: "SET_FILTERS", payload: newFilters });
  }, []);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      if (state.logFile) {
        const filtered = applyFilters(
          state.logFile.messages,
          state.filters,
          state.logFile
        );
        dispatch({ type: "SET_FILTERED_MESSAGES", payload: filtered });
      }
    }, 250);
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [state.filters, state.logFile]);

  const aggData = useMemo((): AggregationData | null => {
    if (!state.logFile) return null;
    return aggregateData(state.filteredMessages, state.logFile.tasks);
  }, [state.logFile, state.filteredMessages]);

  const selectedTask = useMemo((): Task | null => {
    if (!state.logFile || !state.selectedTaskUuid) return null;
    return state.logFile.tasks.get(state.selectedTaskUuid) || null;
  }, [state.logFile, state.selectedTaskUuid]);

  const handleSelectTask = useCallback((taskUuid: string) => {
    dispatch({ type: "SELECT_TASK", payload: taskUuid });
  }, []);

  const handleCloseDetail = useCallback(() => {
    dispatch({ type: "SELECT_TASK", payload: null });
  }, []);

  const handleFilterByActionType = useCallback((type: string) => {
    dispatch({ type: "SET_FILTERS", payload: { actionTypes: [type] } });
  }, []);

  const handleFilterByStatus = useCallback((status: string) => {
    const currentStatuses = state.filters.actionStatuses;
    const statusType = status as "started" | "succeeded" | "failed";
    if (currentStatuses.includes(statusType)) {
      dispatch({
        type: "SET_FILTERS",
        payload: {
          actionStatuses: currentStatuses.filter(s => s !== statusType),
        },
      });
    } else {
      dispatch({
        type: "SET_FILTERS",
        payload: {
          actionStatuses: [...currentStatuses, statusType],
        },
      });
    }
  }, [state.filters.actionStatuses]);

  if (!state.logFile) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Heliot</h1>
          <p className="tagline">Eliot Log Viewer</p>
        </header>
        <main className="app-main empty">
          <FileDropZone
            onFileLoaded={handleFileLoaded}
            isLoading={state.isLoading}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>Heliot</h1>
          <span className="file-info">
            {state.logFile.messages.length.toLocaleString()} events,{" "}
            {state.logFile.tasks.size.toLocaleString()} tasks
          </span>
        </div>
        <div className="header-right">
          <button
            className="clear-btn"
            onClick={() => dispatch({ type: "CLEAR" })}
          >
            Clear
          </button>
        </div>
      </header>

      <FilterBar
        filters={state.filters}
        onFilterChange={handleFilterChange}
      />

      <div className="app-content">
        <aside className="sidebar">
          <StatsPanel
            data={aggData}
            onFilterByActionType={handleFilterByActionType}
            onFilterByStatus={handleFilterByStatus}
          />
        </aside>
        <main className="main-content">
          <FlatTable
            messages={state.filteredMessages}
            durations={state.logFile?.durations}
            onSelectTask={handleSelectTask}
          />
        </main>
      </div>

      <DetailPanel task={selectedTask} onClose={handleCloseDetail} />
    </div>
  );
}
