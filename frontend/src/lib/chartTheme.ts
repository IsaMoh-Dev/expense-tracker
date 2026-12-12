/**
 * Returns chart style objects that work in both light and dark mode.
 * Pass `isDark` from useTheme().
 */
export function getChartTheme(isDark: boolean) {
  const bg         = isDark ? '#161b22'  : '#ffffff';
  const border     = isDark ? '#30363d'  : '#e2e8f0';
  const textColor  = isDark ? '#94a3b8'  : '#64748b';
  const gridColor  = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

  return {
    tooltipStyle: {
      backgroundColor: bg,
      border: `1px solid ${border}`,
      borderRadius: 10,
      fontSize: 12,
      color: isDark ? '#e2e8f0' : '#1e293b',
      boxShadow: isDark
        ? '0 4px 20px rgba(0,0,0,0.5)'
        : '0 4px 16px rgba(0,0,0,0.10)',
    },
    tickStyle:  { fontSize: 11, fill: textColor },
    gridColor,
    legendStyle: { fontSize: 11, color: textColor },
  };
}
