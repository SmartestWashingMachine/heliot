import { useState, useCallback } from "react";
import { Virtuoso } from "react-virtuoso";
import { EliotMessage } from "../types/eliot";
import { formatTimestamp, formatDuration, truncateUuid } from "../parsers/eliotParser";
import { getLevelColor } from "../utils/colors";
import "./FlatTable.css";

interface FlatTableProps {
  messages: EliotMessage[];
  durations?: Map<string, number>;
  onSelectTask: (taskUuid: string) => void;
}

const DEFAULT_FIELDS = new Set([
  "task_uuid",
  "task_level",
  "timestamp",
  "action_status",
  "exception",
  "reason",
  "traceback",
]);

function filterCustomFields(msg: EliotMessage): EliotMessage {
  if (msg.message_type === "eliot:stdlib") {
    const filtered: Record<string, unknown> = {};
    if (msg.message !== undefined) filtered.message = msg.message;
    if (msg.message_type !== undefined) filtered.message_type = msg.message_type;
    return filtered as EliotMessage;
  }
  const filtered: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(msg)) {
    if (!DEFAULT_FIELDS.has(key)) {
      filtered[key] = value;
    }
  }
  return filtered as EliotMessage;
}

export function FlatTable({ messages, durations, onSelectTask }: FlatTableProps) {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());

  const toggleColumn = useCallback((col: string) => {
    setHiddenColumns((prev) => {
      const next = new Set(prev);
      if (next.has(col)) next.delete(col);
      else next.add(col);
      return next;
    });
  }, []);

  const toggleExpand = useCallback((key: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const getStatusClass = (msg: EliotMessage) => {
    if (msg.action_status === "succeeded") return "status-succeeded";
    if (msg.action_status === "failed") return "status-failed";
    if (msg.action_status === "started") return "status-started";
    if (msg.message_type && String(msg.message_type).startsWith("Traceback")) return "status-failed";
    return "";
  };

  const rowRenderer = useCallback((index: number) => {
    const msg = messages[index];
    const key = `${msg.task_uuid}-${msg.task_level.join("-")}`;
    const isExpanded = expandedRows.has(key);
    const isEven = index % 2 === 0;

    return (
      <div
        className={`table-row ${getStatusClass(msg)} ${
          isEven ? "even" : "odd"
        } ${isExpanded ? "expanded" : ""}`}
        style={{
          backgroundColor: getLevelColor(msg.task_level),
        }}
      >
        <div className="row-main" onClick={() => toggleExpand(key)}>
          {!hiddenColumns.has("time") && (
            <span className="col-time">
              {formatTimestamp(msg.timestamp)}
            </span>
          )}
          {!hiddenColumns.has("uuid") && (
            <span
              className="col-uuid"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTask(msg.task_uuid);
              }}
            >
              {truncateUuid(msg.task_uuid)}
            </span>
          )}
          {!hiddenColumns.has("level") && (
            <span
              className="col-level"
              title={`[${msg.task_level.join(".")}]`}
            >
              {`[${msg.task_level.join(".")}]`}
            </span>
          )}
          {!hiddenColumns.has("duration") && (
            <span
              className={`col-duration ${
                durations?.get(key)
                  ? durations.get(key)! > 5000
                    ? "duration-very-slow"
                    : durations.get(key)! > 1000
                    ? "duration-slow"
                    : ""
                  : ""
              }`}
            >
              {durations?.get(key) ? formatDuration(durations.get(key)!) : "-"}
            </span>
          )}
          {!hiddenColumns.has("status") && (
            <span
              className={`col-status ${getStatusClass(msg)}`}
            >
              {msg.action_status || (msg.message_type && String(msg.message_type).startsWith("Traceback") ? "failed" : "-")}
            </span>
          )}
          {!hiddenColumns.has("type") && (
            <span className="col-type">
              {msg.message_type === "eliot:stdlib" && msg.message
                ? `${msg.message} (eliot:stdlib)`
                : msg.action_type || msg.message_type || "-"}
            </span>
          )}
        </div>
        {isExpanded && (
          <div className="row-expanded">
            <pre>{JSON.stringify(filterCustomFields(msg), null, 2)}</pre>
          </div>
        )}
      </div>
    );
  }, [messages, durations, expandedRows, hiddenColumns, onSelectTask, toggleExpand]);

  return (
    <div className="flat-table">
      <div className="table-header">
        <div
          className={`col-time ${hiddenColumns.has("time") ? "hidden" : ""}`}
          onClick={() => toggleColumn("time")}
        >
          Time
        </div>
        <div
          className={`col-uuid ${hiddenColumns.has("uuid") ? "hidden" : ""}`}
          onClick={() => toggleColumn("uuid")}
        >
          Task
        </div>
        <div
          className={`col-level ${hiddenColumns.has("level") ? "hidden" : ""}`}
          onClick={() => toggleColumn("level")}
        >
          Level
        </div>
        <div
          className={`col-duration ${
            hiddenColumns.has("duration") ? "hidden" : ""
          }`}
          onClick={() => toggleColumn("duration")}
        >
          Duration
        </div>
        <div
          className={`col-status ${
            hiddenColumns.has("status") ? "hidden" : ""
          }`}
          onClick={() => toggleColumn("status")}
        >
          Status
        </div>
        <div
          className={`col-type ${hiddenColumns.has("type") ? "hidden" : ""}`}
          onClick={() => toggleColumn("type")}
        >
          Type
        </div>
      </div>
      <div className="table-body">
        <Virtuoso
          style={{ height: "100%" }}
          totalCount={messages.length}
          itemContent={rowRenderer}
        />
      </div>
    </div>
  );
}
