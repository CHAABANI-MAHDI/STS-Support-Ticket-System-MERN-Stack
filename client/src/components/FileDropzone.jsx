import { useRef, useState } from 'react';
import { Paperclip, X, FileText, UploadCloud } from 'lucide-react';
import { fileSize, mergeFiles, MAX_FILES } from '../lib/format';

/** Drag & drop + click-to-pick uploader with client-side limits matching the server. */
export default function FileDropzone({ files, onChange, onError }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const add = (list) => {
    const { files: next, error } = mergeFiles(files, Array.from(list));
    onChange(next);
    if (error) onError?.(error);
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        role="button" tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-5 text-center text-sm transition-colors ${
          dragging ? 'border-purple-500 bg-purple-500/10' : 'border-slate-300 hover:border-purple-400 dark:border-slate-600'
        }`}
      >
        <UploadCloud className="h-5 w-5 text-purple-500" />
        <span className="text-slate-600 dark:text-slate-300"><b className="text-purple-600 dark:text-purple-400">Click to attach</b> or drag files here</span>
        <span className="text-xs text-slate-400">Up to {MAX_FILES} files · 5 MB each</span>
        <input ref={inputRef} type="file" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      </div>
      <FileChips files={files} onRemove={(i) => onChange(files.filter((_, idx) => idx !== i))} />
    </div>
  );
}

export function FileChips({ files, onRemove }) {
  if (!files.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`} className="flex max-w-full items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-700 dark:bg-slate-700 dark:text-slate-200">
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{f.name}</span>
          <span className="shrink-0 text-slate-400">{fileSize(f.size)}</span>
          <button type="button" onClick={() => onRemove(i)} aria-label={`Remove ${f.name}`} className="shrink-0 text-slate-400 hover:text-red-500"><X className="h-3.5 w-3.5" /></button>
        </li>
      ))}
    </ul>
  );
}

export const AttachButton = Paperclip;
