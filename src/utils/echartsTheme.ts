import * as echarts from 'echarts';

export const CHART_PALETTE = [
  '#280905', // Deep Mahogany
  '#740A03', // Rich Oxblood
  '#C3110C', // Scarlet Crimson
  '#E6501B', // Blazing Ember
  '#B87462', // Warm Terracotta Neutral
] as const;

export const CHART_COLORS = {
  mahogany: '#280905',
  oxblood: '#740A03',
  crimson: '#C3110C',
  ember: '#E6501B',
  emberText: '#B23A0E',
  tint: '#FCECE6',
  taupe: '#B87462',
  positive: '#15803D',
  red: '#C3110C',
  ink: '#280905',
  muted: '#6E4B42',
  border: '#E8D2C8',
} as const;

let themeRegistered = false;

export function ensureMetroChartTheme(): void {
  if (themeRegistered) return;
  echarts.registerTheme('metro-light', {
    color: [...CHART_PALETTE],
    backgroundColor: 'transparent',
    textStyle: {
      fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      color: CHART_COLORS.ink,
    },
    title: {
      textStyle: {
        color: CHART_COLORS.oxblood,
        fontWeight: 600,
      },
      subtextStyle: {
        color: CHART_COLORS.muted,
      },
    },
    legend: {
      textStyle: {
        color: CHART_COLORS.muted,
        fontSize: 12,
      },
      itemWidth: 12,
      itemHeight: 8,
    },
    tooltip: {
      backgroundColor: '#FFFFFF',
      borderColor: '#E8D2C8',
      borderWidth: 1,
      textStyle: {
        color: CHART_COLORS.ink,
        fontSize: 12,
      },
      extraCssText: 'box-shadow: 0 6px 18px rgba(40, 9, 5, 0.14); border-radius: 10px;',
    },
    categoryAxis: {
      axisLine: {
        show: true,
        lineStyle: { color: '#E8D2C8' },
      },
      axisTick: { show: false },
      axisLabel: {
        color: CHART_COLORS.muted,
        fontSize: 11,
      },
      splitLine: { show: false }, // Never vertical gridlines
    },
    valueAxis: {
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: CHART_COLORS.muted,
        fontSize: 11,
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: '#F2E3DC',
          type: 'solid',
        },
      },
    },
  });
  themeRegistered = true;
}
