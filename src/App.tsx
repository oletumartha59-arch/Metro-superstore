import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FilterState,
  LoadError,
  PageId,
  RawSheetResponse,
  SalesStarModel,
  TrendGranularity,
} from './types/sales';
import { buildSampleSheetResponse } from './data/sampleData';
import { cleanAndValidateSheet } from './utils/dataCleaning';
import { useAnalytics } from './hooks/useAnalytics';
import {
  DEFAULT_FILTERS,
  describeActiveFilters,
  readStateFromUrl,
  writeStateToUrl,
} from './utils/urlSync';
import { LayoutShell } from './components/LayoutShell';
import { DataSourceBar } from './components/DataSourceBar';
import { SlicerBar } from './components/SlicerBar';
import { OverviewPage } from './pages/OverviewPage';
import { StoresPage } from './pages/StoresPage';
import { DiscountsPage } from './pages/DiscountsPage';
import { SalespeoplePage } from './pages/SalespeoplePage';
import { ProductsPage } from './pages/ProductsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { AssistantPage } from './pages/AssistantPage';

const PREVIOUS_DEFAULT_URLS = new Set([
  'https://script.google.com/macros/s/AKfycbzyVH9uXjj-l2NDL_RqJxbfb39z3wi4FtzpOArPRxnwtZcFvBrMgEIbz0f7fsBCMs7aFQ/exec',
  'https://script.google.com/macros/s/AKfycbwsuMyA5E6IvsJmKJWVOdq481xz4bcItTF2FcJyGhmqte_-KLQ3P9SK0Rhm2WrO6wZ22A/exec',
]);

const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwsuMyA5E6IvsJmKJWVOdq481xz4bcItTF2FcJyGhmqte_-KLQ3P9SK0Rhm2WrO6wZ22A/exec?sheet=Sheet1';
const STORAGE_KEY_URL = 'metro_superstore_apps_script_url';

function readStoredUrl(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY_URL);
    if (!saved || !saved.trim() || PREVIOUS_DEFAULT_URLS.has(saved.trim())) {
      window.localStorage.setItem(STORAGE_KEY_URL, DEFAULT_APPS_SCRIPT_URL);
      return DEFAULT_APPS_SCRIPT_URL;
    }
    return saved.trim();
  } catch {
    return DEFAULT_APPS_SCRIPT_URL;
  }
}

function saveStoredUrl(url: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_URL, url);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function isValidHttpUrl(str: string): boolean {
  try {
    const u = new URL(str);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export default function App() {
  const initialUrlState = useMemo(() => readStateFromUrl(), []);
  const [activePage, setActivePage] = useState<PageId>(initialUrlState.page);
  const [filters, setFilters] = useState<FilterState>(initialUrlState.filters);
  const [appsScriptUrl, setAppsScriptUrl] = useState<string>(() => readStoredUrl());
  const [model, setModel] = useState<SalesStarModel | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [thresholdPct, setThresholdPct] = useState<number>(20);
  const [granularity, setGranularity] = useState<TrendGranularity>('monthly');
  const [txFlaggedOnlyIntent, setTxFlaggedOnlyIntent] = useState<boolean>(false);

  // Sync page + filters to URL query string
  useEffect(() => {
    writeStateToUrl(activePage, filters);
  }, [activePage, filters]);

  const loadSampleData = useCallback((preserveError = false) => {
    const samplePayload = buildSampleSheetResponse();
    const { model: cleaned } = cleanAndValidateSheet(samplePayload, 'sample');
    if (cleaned) {
      setModel(cleaned);
    }
    if (!preserveError) {
      setLoadError(null);
    }
    setIsLoading(false);
  }, []);

  const fetchLiveSheet = useCallback(
    async (targetUrl: string, fallbackToSampleOnFirstLoad = false) => {
      const trimmed = targetUrl.trim();
      if (!trimmed || !isValidHttpUrl(trimmed)) {
        setLoadError({
          type: 'bad_url',
          title: 'Invalid Apps Script URL',
          message:
            'Enter a valid https:// Google Apps Script web app URL ending in /exec, or use sample data.',
        });
        if (fallbackToSampleOnFirstLoad && !model) {
          loadSampleData(true);
        } else {
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      setLoadError(null);

      try {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 25_000);
        const res = await fetch(trimmed, {
          method: 'GET',
          redirect: 'follow',
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);

        if (res.status === 401 || res.status === 403) {
          setLoadError({
            type: 'no_permission',
            title: 'No permission to read sheet',
            message: `HTTP ${res.status} returned. In Apps Script, deploy the web app with "Who has access: Anyone".`,
          });
          if (fallbackToSampleOnFirstLoad && !model) loadSampleData(true);
          return;
        }

        if (!res.ok) {
          setLoadError({
            type: 'network_error',
            title: `Request failed (HTTP ${res.status})`,
            message: 'The Apps Script URL returned an unexpected status code.',
          });
          if (fallbackToSampleOnFirstLoad && !model) loadSampleData(true);
          return;
        }

        const text = await res.text();
        let json: RawSheetResponse;
        try {
          json = JSON.parse(text) as RawSheetResponse;
        } catch {
          const looksLikeHtml = /<!doctype|<html/i.test(text);
          setLoadError({
            type: looksLikeHtml ? 'no_permission' : 'bad_url',
            title: looksLikeHtml
              ? 'Permission required or login redirect'
              : 'Response was not valid JSON',
            message: looksLikeHtml
              ? 'Google returned an HTML page instead of JSON. Deploy the Apps Script web app with access set to "Anyone".'
              : 'The URL did not return JSON in the expected { ok, sheet, headers, rows } shape.',
          });
          if (fallbackToSampleOnFirstLoad && !model) loadSampleData(true);
          return;
        }

        if (
          json &&
          json.ok === false &&
          typeof json.error === 'string' &&
          /sheet tab not found/i.test(json.error)
        ) {
          const parsedUrl = new URL(trimmed);
          if (!parsedUrl.searchParams.has('sheet')) {
            try {
              parsedUrl.searchParams.set('sheet', 'Sheet1');
              const retryUrl = parsedUrl.toString();
              const retryController = new AbortController();
              const retryTimeoutId = window.setTimeout(() => retryController.abort(), 25_000);
              const retryRes = await fetch(retryUrl, {
                method: 'GET',
                redirect: 'follow',
                signal: retryController.signal,
              });
              window.clearTimeout(retryTimeoutId);
              if (retryRes.ok) {
                const retryText = await retryRes.text();
                const retryJson = JSON.parse(retryText) as RawSheetResponse;
                const retryResult = cleanAndValidateSheet(retryJson, 'live');
                if (retryResult.model && !retryResult.error) {
                  setAppsScriptUrl(retryUrl);
                  saveStoredUrl(retryUrl);
                  setModel(retryResult.model);
                  setLoadError(null);
                  return;
                }
              }
            } catch {
              // Fall through to report original response error
            }
          }
        }

        const { model: cleaned, error } = cleanAndValidateSheet(json, 'live');
        if (error || !cleaned) {
          setLoadError(
            error ?? {
              type: 'network_error',
              title: 'Unable to parse sheet',
              message: 'Check the sheet format and try again.',
            }
          );
          if (fallbackToSampleOnFirstLoad && !model) loadSampleData(true);
          return;
        }

        setModel(cleaned);
        setLoadError(null);
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        setLoadError({
          type: 'network_error',
          title: isAbort ? 'Request timed out' : 'Network error',
          message:
            'Could not reach the Apps Script web app. Check your connection, URL, and CORS/deployment settings.',
        });
        if (fallbackToSampleOnFirstLoad && !model) {
          loadSampleData(true);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [loadSampleData, model]
  );

  // Initial load on mount: always fetch live data from the main Google Sheet (never save dataset forever)
  useEffect(() => {
    try {
      window.indexedDB?.deleteDatabase('metro_superstore_site_db');
    } catch {
      // Ignore cleanup errors
    }
    void fetchLiveSheet(appsScriptUrl, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUrlSubmit = (newUrl: string) => {
    const target = newUrl.trim() || DEFAULT_APPS_SCRIPT_URL;
    setAppsScriptUrl(target);
    saveStoredUrl(target);
    void fetchLiveSheet(target, false);
  };

  const handleRefresh = () => {
    void fetchLiveSheet(appsScriptUrl, false);
  };

  const handleResetToMainSheet = () => {
    setAppsScriptUrl(DEFAULT_APPS_SCRIPT_URL);
    saveStoredUrl(DEFAULT_APPS_SCRIPT_URL);
    void fetchLiveSheet(DEFAULT_APPS_SCRIPT_URL, false);
  };

  const { analytics, isComputing } = useAnalytics(
    model,
    filters,
    thresholdPct,
    granularity
  );

  const toggleFilterMember = useCallback(
    (
      key:
        | 'stores'
        | 'categories'
        | 'salespeople'
        | 'provinces'
        | 'channels'
        | 'paymentMethods'
        | 'products',
      value: string
    ) => {
      setFilters((prev) => {
        const list = prev[key];
        const exists = list.includes(value);
        return {
          ...prev,
          [key]: exists ? list.filter((item) => item !== value) : [...list, value],
        };
      });
    },
    []
  );

  const handleClearAllFilters = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
  }, []);

  const filterSummary = useMemo(() => {
    if (!analytics) return 'All dates';
    return describeActiveFilters(
      filters,
      analytics.activeDateWindow.fromKey,
      analytics.activeDateWindow.toKey
    );
  }, [filters, analytics]);

  const emptyFacets = useMemo(
    () => ({
      years: [],
      stores: [],
      categories: [],
      salespeople: [],
      provinces: [],
      channels: [],
      paymentMethods: [],
    }),
    []
  );

  return (
    <LayoutShell
      activePage={activePage}
      onSelectPage={setActivePage}
      topSlot={
        <DataSourceBar
          url={appsScriptUrl}
          defaultUrl={DEFAULT_APPS_SCRIPT_URL}
          onUrlSubmit={handleUrlSubmit}
          onRefresh={handleRefresh}
          onUseSampleData={() => loadSampleData(false)}
          onResetToMainSheet={handleResetToMainSheet}
          isLoading={isLoading}
          error={loadError}
          model={model}
          onViewFlaggedTransactions={() => {
            setTxFlaggedOnlyIntent(true);
            setActivePage('transactions');
          }}
        />
      }
      slicerSlot={
        <SlicerBar
          filters={filters}
          facets={analytics?.facets ?? emptyFacets}
          matchingCount={analytics?.matchingCount ?? 0}
          minDateKey={model?.minDateKey ?? null}
          maxDateKey={model?.maxDateKey ?? null}
          onChangeFilters={setFilters}
          onClearAll={handleClearAllFilters}
        />
      }
    >
      {!model || !analytics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card-surface p-4 h-32 animate-pulse bg-white">
              <div className="h-3 w-24 bg-[#F2E3DC] rounded" />
              <div className="h-7 w-32 bg-[#F2E3DC] rounded mt-4" />
              <div className="h-3 w-20 bg-[#F2E3DC] rounded mt-4" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {activePage === 'overview' && (
            <OverviewPage
              analytics={analytics}
              filterSummary={filterSummary}
              loading={isLoading || isComputing}
              granularity={granularity}
              onChangeGranularity={setGranularity}
              filters={filters}
              onToggleFilter={toggleFilterMember}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'stores' && (
            <StoresPage
              analytics={analytics}
              filterSummary={filterSummary}
              loading={isLoading || isComputing}
              thresholdPct={thresholdPct}
              onChangeThresholdPct={setThresholdPct}
              onToggleStoreFilter={(store) => toggleFilterMember('stores', store)}
            />
          )}

          {activePage === 'discounts' && (
            <DiscountsPage
              analytics={analytics}
              filterSummary={filterSummary}
              loading={isLoading || isComputing}
              onToggleFilter={toggleFilterMember}
            />
          )}

          {activePage === 'salespeople' && (
            <SalespeoplePage
              analytics={analytics}
              filterSummary={filterSummary}
              loading={isLoading || isComputing}
              onToggleSalespersonFilter={(sp) => toggleFilterMember('salespeople', sp)}
            />
          )}

          {activePage === 'products' && (
            <ProductsPage
              analytics={analytics}
              filterSummary={filterSummary}
              loading={isLoading || isComputing}
              onToggleFilter={toggleFilterMember}
            />
          )}

          {activePage === 'transactions' && (
            <TransactionsPage
              model={model}
              filteredIndices={analytics.filteredIndices}
              initialFlaggedOnly={txFlaggedOnlyIntent}
              onConsumeFlaggedOnly={() => setTxFlaggedOnlyIntent(false)}
            />
          )}

          {activePage === 'assistant' && (
            <AssistantPage
              model={model}
              analytics={analytics}
              filterSummary={filterSummary}
            />
          )}
        </>
      )}
    </LayoutShell>
  );
}
