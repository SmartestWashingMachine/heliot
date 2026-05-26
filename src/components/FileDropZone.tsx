import { useState, useCallback, DragEvent, ChangeEvent } from 'react';
import { parseEliotLog } from '../parsers/eliotParser';
import { LogFile } from '../types/eliot';
import './FileDropZone.css';

interface FileDropZoneProps {
  onFileLoaded: (logFile: LogFile) => void;
  isLoading: boolean;
}

export function FileDropZone({ onFileLoaded, isLoading }: FileDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.jsonl') && !file.name.endsWith('.log') && !file.name.endsWith('.txt')) {
      setError('Please drop a JSONL log file');
      return;
    }

    setError(null);
    try {
      const content = await file.text();
      const logFile = parseEliotLog(content);
      onFileLoaded(logFile);
    } catch (e) {
      setError('Failed to parse log file: ' + (e instanceof Error ? e.message : 'Unknown error'));
    }
  }, [onFileLoaded]);

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div
      className={`file-drop-zone ${isDragging ? 'dragging' : ''} ${isLoading ? 'loading' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isLoading ? (
        <div className="loading-content">
          <div className="spinner" />
          <p>Loading log file...</p>
        </div>
      ) : (
        <div className="drop-content">
          <p>Drag & drop your Eliot log file here</p>
          <p className="sub">or</p>
          <label className="file-button">
            Browse Files
            <input type="file" accept=".jsonl,.log,.txt" onChange={handleInputChange} />
          </label>
          {error && <p className="error">{error}</p>}
        </div>
      )}
    </div>
  );
}
