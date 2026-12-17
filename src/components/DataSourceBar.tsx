import React, { useRef, useState } from 'react';
import {
  RefreshCw,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Upload,
  X,
  Database,
} from 'lucide-react';
import { LoadError, SalesStarModel } from '../types/sales';
import { formatDateTimeDisplay } from '../utils/formatters';

interface DataSourceBarProps {
  url: string;
  onUrlSubmit: (newUrl: string) => void;
  onRefresh: () => void;
  onUploadCsvFile: (file: File) => Promise<{ ok: boolean; errorMessage?: string }>;
  onSaveCurrentLiveToSite: () => Promise<{ ok: boolean; errorMessage?: string }>;
  onRestoreDefaultCsv: () => Promise<void>;
  isLoading: boolean;
  isSavingDataset: boolean;
  error: LoadError | null;
  model: SalesStarModel | null;
  onViewFlaggedTransactions?: () => void;
}

export const DataSourceBar: React.FC<DataSourceBarProps> = ({
  url,
  onUrlSubmit,
  onRefresh,
  onUploadCsvFile,
  onSaveCurrentLiveToSite,
  onRestoreDefaultCsv,
  isLoading,
  isSavingDataset,
  error,
  model,
  onViewFlaggedTransactions,
}) => {
  const [inputUrl, setInputUrl] = useState(url);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setInputUrl(url);
  }, [url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUrlSubmit(inputUrl.trim());
  };

  const handleFileChosen = async (file: File | null | undefined) => {
    if (!file) return;
    setModalError(null);
    setModalSuccess(null);
    const res = await onUploadCsvFile(file);
    if (!res.ok) {
      setModalError(res.errorMessage || 'Could not process the selected CSV file.');
      return;
    }
    setModalSuccess(`Saved "${file.name}" to the site permanently.`);
    window.setTimeout(() => {
      setUpdateModalOpen(false);
      setModalSuccess(null);
    }, 900);
  };

  const sourceLabel =
    model?.sourceType === 'uploaded'
      ? model.sheetName
      : model?.sourceType === 'csv'
        ? 'Case 1 CSV'
        : model?.sourceType === 'sample'
          ? 'Sample data'
          : 'Live sheet';

  return (
    <div className="space-y-3">
      <div className="card-surface px-4 py-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
            <label htmlFor="apps-script-url" className="sr-only">
              Google Apps Script Web App URL
            </label>
            <div className="relative flex-1 min-w-0">
              <input
                id="apps-script-url"
                type="url"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="Paste Google Apps Script web app URL (https://script.google.com/macros/s/.../exec)"
                className="w-full h-9 px-3 text-xs sm:text-sm bg-[#FBF6F3] border border-[#E8D2C8] rounded-lg text-[#280905] placeholder-[#6E4B42] focus:bg-white transition-colors"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isLoading || isSavingDataset}
                className="h-9 px-3.5 rounded-lg bg-[#740A03] text-white text-xs sm:text-sm font-medium hover:bg-[#590702] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLoading ? 'Loading…' : 'Load URL'}
              </button>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading || isSavingDataset}
                className="h-9 px-3 rounded-lg border border-[#E8D2C8] bg-white text-[#280905] text-xs sm:text-sm font-medium hover:bg-[#FBF6F3] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                title="Refresh data from the active source"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#740A03] ${isLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalError(null);
                  setModalSuccess(null);
                  setUpdateModalOpen(true);
                }}
                disabled={isLoading || isSavingDataset}
                className="h-9 px-3.5 rounded-lg bg-[#C3110C] text-white text-xs sm:text-sm font-semibold hover:bg-[#9E0D09] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                title="Upload a new CSV file or update the dataset saved on this site"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Update Dataset</span>
              </button>
            </div>
          </form>

          {model && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E4B42] lg:border-l lg:border-[#E8D2C8] lg:pl-3 shrink-0">
              {model.sourceType === 'live' ? (
                <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Live sheet
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FCECE6] text-[#740A03] font-semibold max-w-[170px] truncate"
                  title={sourceLabel}
                >
                  <Database className="w-3 h-3 shrink-0 text-[#C3110C]" />
                  <span className="truncate">{sourceLabel}</span>
                </span>
              )}

              {model.isSavedToSite && (
                <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Saved to site
                </span>
              )}

              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {model.verifiedCount.toLocaleString()} of {model.totalCount.toLocaleString()} rows verified
              </span>
              {model.flaggedCount > 0 && onViewFlaggedTransactions ? (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onViewFlaggedTransactions}
                    className="text-[#C3110C] font-semibold hover:underline cursor-pointer tabular-nums"
                  >
                    {model.flaggedCount.toLocaleString()} flagged
                  </button>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span title={`Loaded at ${model.loadedAt}`}>
                Updated {formatDateTimeDisplay(model.updatedAt)}
              </span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#F0B9B5] bg-[#FDF1F0] px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#C3110C] mt-0.5 shrink-0" />
            <div className="text-xs sm:text-sm text-[#280905] space-y-1 min-w-0">
              <p className="font-semibold text-[#C3110C]">{error.title}</p>
              <p className="text-[#6E4B42]">{error.message}</p>
              {error.missingColumns && error.missingColumns.length > 0 && (
                <p className="text-xs text-[#280905] break-words">
                  <span className="font-semibold">Missing columns:</span>{' '}
                  {error.missingColumns.join(', ')}
                </p>
              )}
              {model && (
                <p className="text-xs text-[#6E4B42]">
                  Showing last good data ({model.sourceType === 'csv' ? 'Case 1 CSV' : model.sourceType === 'sample' ? 'Sample data' : model.sheetName}, loaded{' '}
                  {formatDateTimeDisplay(model.loadedAt)}).
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="h-8 px-3 rounded-lg bg-[#C3110C] text-white text-xs font-medium hover:bg-[#9E0D09] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => void onRestoreDefaultCsv()}
              className="h-8 px-3 rounded-lg border border-[#E8D2C8] bg-white text-[#280905] text-xs font-medium hover:bg-[#FBF6F3] transition-colors whitespace-nowrap cursor-pointer"
            >
              Restore Case 1 CSV
            </button>
          </div>
        </div>
      )}

      {/* Update Dataset Modal */}
      {updateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#280905]/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="update-dataset-title"
        >
          <div className="w-full max-w-lg rounded-[16px] border border-[#E8D2C8] bg-white shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E8D2C8] bg-[#FBF6F3] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FCECE6] text-[#C3110C] flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="update-dataset-title" className="text-sm sm:text-base font-semibold text-[#740A03]">
                    Update Saved Site Dataset
                  </h2>
                  <p className="text-xs text-[#6E4B42]">
                    Uploaded datasets are saved permanently to this site across reloads.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                aria-label="Close update dataset modal"
                className="p-1.5 rounded-lg text-[#6E4B42] hover:bg-[#FCECE6] hover:text-[#740A03] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {model && (
                <div className="rounded-xl bg-[#FBF6F3] border border-[#E8D2C8] px-3.5 py-2.5 text-xs text-[#6E4B42] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#280905]">Active dataset:</span>{' '}
                    <span>{model.sheetName}</span>
                  </div>
                  <span className="tabular-nums font-medium text-[#740A03]">
                    {model.totalCount.toLocaleString()} rows · {formatDateTimeDisplay(model.updatedAt)}
                  </span>
                </div>
              )}

              {/* CSV Drag-and-Drop / Upload Box */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  void handleFileChosen(file);
                }}
                className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? 'border-[#C3110C] bg-[#FCECE6]'
                    : 'border-[#E8D2C8] bg-[#FBF6F3] hover:border-[#E6501B]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    void handleFileChosen(file);
                  }}
                />
                <div className="w-10 h-10 rounded-full bg-[#FCECE6] text-[#C3110C] flex items-center justify-center mx-auto mb-2.5">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-[#280905]">
                  Upload a new Metro Superstore CSV file
                </p>
                <p className="text-xs text-[#6E4B42] mt-1">
                  Must include the required transaction columns (Transaction ID, Date, Product, Category, Quantity, Unit Price, Discount Rate, Gross Sales, Discount Amount, Sales Amount, Store, Province, Sales Channel, Payment Method, Salesperson, Order ID).
                </p>
                <button
                  type="button"
                  disabled={isSavingDataset}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 h-9 px-4 rounded-lg bg-[#740A03] text-white text-xs sm:text-sm font-medium hover:bg-[#590702] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{isSavingDataset ? 'Saving dataset…' : 'Choose CSV File'}</span>
                </button>
              </div>

              {modalError && (
                <div className="rounded-lg border border-[#F0B9B5] bg-[#FDF1F0] px-3 py-2 text-xs text-[#C3110C] font-medium">
                  {modalError}
                </div>
              )}

              {modalSuccess && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#15803D] font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{modalSuccess}</span>
                </div>
              )}

              {/* Additional quick actions */}
              <div className="pt-2 border-t border-[#E8D2C8] flex flex-wrap items-center justify-between gap-2">
                {model?.sourceType === 'live' ? (
                  <button
                    type="button"
                    disabled={isSavingDataset}
                    onClick={async () => {
                      setModalError(null);
                      const res = await onSaveCurrentLiveToSite();
                      if (!res.ok) {
                        setModalError(res.errorMessage || 'Failed to save live sheet.');
                        return;
                      }
                      setModalSuccess('Saved current live Google Sheet to site permanently.');
                      window.setTimeout(() => {
                        setUpdateModalOpen(false);
                        setModalSuccess(null);
                      }, 900);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#E6501B] text-[#280905] text-xs font-semibold hover:bg-[#D14414] hover:text-white transition-colors cursor-pointer"
                  >
                    Save current Live Sheet to site
                  </button>
                ) : (
                  <span className="text-[11px] text-[#6E4B42]">
                    Or restore the original Case 1 dataset:
                  </span>
                )}

                <button
                  type="button"
                  disabled={isSavingDataset}
                  onClick={async () => {
                    setModalError(null);
                    await onRestoreDefaultCsv();
                    setModalSuccess('Restored original Case 1 CSV and saved to site.');
                    window.setTimeout(() => {
                      setUpdateModalOpen(false);
                      setModalSuccess(null);
                    }, 900);
                  }}
                  className="h-8 px-3 rounded-lg border border-[#E8D2C8] bg-white text-xs font-medium text-[#740A03] hover:bg-[#FCECE6] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Case 1 CSV</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
