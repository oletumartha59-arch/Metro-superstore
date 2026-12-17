import React, { useState } from 'react';
import {
  RefreshCw,
  Database,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { LoadError, SalesStarModel } from '../types/sales';
import { formatDateTimeDisplay } from '../utils/formatters';

interface DataSourceBarProps {
  url: string;
  defaultUrl: string;
  onUrlSubmit: (newUrl: string) => void;
  onRefresh: () => void;
  onUseSampleData: () => void;
  onResetToMainSheet: () => void;
  isLoading: boolean;
  error: LoadError | null;
  model: SalesStarModel | null;
  onViewFlaggedTransactions?: () => void;
}

export const DataSourceBar: React.FC<DataSourceBarProps> = ({
  url,
  defaultUrl,
  onUrlSubmit,
  onRefresh,
  onUseSampleData,
  onResetToMainSheet,
  isLoading,
  error,
  model,
  onViewFlaggedTransactions,
}) => {
  const [inputUrl, setInputUrl] = useState(url);

  React.useEffect(() => {
    setInputUrl(url);
  }, [url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUrlSubmit(inputUrl.trim());
  };

  const isUsingCustomUrl = url.trim() !== defaultUrl.trim();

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
                disabled={isLoading}
                className="h-9 px-3.5 rounded-lg bg-[#740A03] text-white text-xs sm:text-sm font-medium hover:bg-[#590702] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLoading ? 'Loading…' : 'Load URL'}
              </button>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="h-9 px-3 rounded-lg border border-[#E8D2C8] bg-white text-[#280905] text-xs sm:text-sm font-medium hover:bg-[#FBF6F3] disabled:opacity-60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                title="Refresh live data from Google Sheet"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#740A03] ${isLoading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={onUseSampleData}
                disabled={isLoading}
                className="h-9 px-3 rounded-lg border border-[#E8D2C8] bg-white text-[#740A03] text-xs sm:text-sm font-medium hover:bg-[#FCECE6] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Preview built-in sample transactions without saving"
              >
                Use sample data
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
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FCECE6] text-[#740A03] font-semibold">
                  <Database className="w-3 h-3 shrink-0 text-[#C3110C]" />
                  Sample data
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
                  Showing {model.sourceType === 'sample' ? 'Sample data' : model.sheetName} (loaded{' '}
                  {formatDateTimeDisplay(model.loadedAt)}).
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="h-8 px-3 rounded-lg bg-[#C3110C] text-white text-xs font-medium hover:bg-[#9E0D09] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            {isUsingCustomUrl && (
              <button
                type="button"
                onClick={onResetToMainSheet}
                className="h-8 px-3 rounded-lg border border-[#E8D2C8] bg-white text-[#740A03] text-xs font-medium hover:bg-[#FCECE6] transition-colors whitespace-nowrap cursor-pointer"
              >
                Use main Google Sheet
              </button>
            )}
            <button
              type="button"
              onClick={onUseSampleData}
              className="h-8 px-3 rounded-lg border border-[#E8D2C8] bg-white text-[#280905] text-xs font-medium hover:bg-[#FBF6F3] transition-colors whitespace-nowrap cursor-pointer"
            >
              Use sample data
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
