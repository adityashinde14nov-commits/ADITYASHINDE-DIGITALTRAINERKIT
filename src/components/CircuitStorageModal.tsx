import React, { useRef, useState } from 'react';
import { Download, FilePlus2, FolderOpen, Save, Trash2, Upload, X } from 'lucide-react';
import { CircuitFile } from '../types/trainer';

interface CircuitStorageModalProps {
  open: boolean;
  onClose: () => void;
  savedCircuits: CircuitFile[];
  currentName: string;
  onSaveCircuit: (name: string) => void;
  onLoadCircuit: (circuit: CircuitFile) => void;
  onDeleteSaved: (name: string) => void;
  onNewCircuit: () => void;
  onExportJson: () => void;
  onImportJson: (file: CircuitFile) => void;
}

export const CircuitStorageModal: React.FC<CircuitStorageModalProps> = ({
  open,
  onClose,
  savedCircuits,
  currentName,
  onSaveCircuit,
  onLoadCircuit,
  onDeleteSaved,
  onNewCircuit,
  onExportJson,
  onImportJson,
}) => {
  const [nameInput, setNameInput] = useState(currentName || 'My Digital Circuit');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CircuitFile;
        if (!parsed || !parsed.sockets || !Array.isArray(parsed.wires)) {
          setImportError('Invalid circuit JSON file format.');
          return;
        }
        setImportError(null);
        onImportJson(parsed);
        onClose();
      } catch {
        setImportError('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl shadow-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Save, Load & Export Circuits
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-900 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4">
          {/* Save Current Circuit */}
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Circuit Name (Browser Storage)
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                placeholder="e.g. 74LS153 4-to-1 Mux Test"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (nameInput.trim()) onSaveCircuit(nameInput.trim());
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-600 text-white rounded-md hover:bg-sky-700 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Circuit</span>
            </button>
          </div>

          {/* File Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onNewCircuit();
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-md hover:bg-slate-100"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>New Blank Circuit</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-md hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-md hover:bg-slate-100"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {importError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded px-3 py-2">
              {importError}
            </div>
          )}

          {/* Saved Circuits List */}
          <div className="border border-slate-200 rounded-md overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
              Saved Circuits in Browser ({savedCircuits.length})
            </div>
            {savedCircuits.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No circuits saved yet. Enter a name above and click Save Circuit.
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                {savedCircuits.map((c) => (
                  <div
                    key={c.name}
                    className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {Object.values(c.sockets).filter(Boolean).length} ICs · {c.wires.length} wires ·{' '}
                        {new Date(c.savedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadCircuit(c);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-900 text-white rounded hover:bg-slate-800"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>Load</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSaved(c.name)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded"
                        title="Delete saved circuit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
