import { useState, useMemo } from 'react';
import { Kaizen } from '../../../types';
import EmployeeKaizenChart from './EmployeeKaizenChart';
import { useExecutiveAnalytics } from './hooks/useAnalytics';
import { niceMax, donutArcs, buildLinePath, generateAxisTicks, Point2D } from '../../../lib/charts/chartPrimitives';
import { ExecutiveYoYSections } from './ExecutiveYoYSections';
import { ExecutiveManagementCharts } from './ExecutiveManagementCharts';

interface ExecutiveAnalyticsBoardProps {
  kaizens?: Kaizen[];
  onSelectKaizen?: (k: Kaizen) => void;
}

export default function ExecutiveAnalyticsBoard({ kaizens = [], onSelectKaizen }: ExecutiveAnalyticsBoardProps) {
  // Slicer States
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number | string>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<'ALL' | 'Idea' | 'Kaizen'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'Closed' | 'Open' | 'Reject'>('ALL');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  // Query live executive analytics from PostgreSQL
  const { data, isLoading, isFetching, error, refetch } = useExecutiveAnalytics({
    year: selectedYear,
    month: selectedMonth,
    type: selectedType,
    status: selectedStatus,
    dept: selectedDept,
  });

  const total = data?.total ?? 0;
  const yoy = data?.yoy || [];
  const typeSplit = data?.typeSplit || [];
  const statusSummary = data?.statusSummary || [];
  const monthTrend = data?.monthTrend || [];
  const deptVolume = data?.deptVolume || [];
  const deptSavings = data?.deptSavings || [];
  const options = data?.options || { years: [currentYear], departments: [] };

  // ── 1. Section 1 YoY Chart Geometry (SVG 500 x 240) ────────────────────────
  const { yoyCountMax, yoyBarTopPoints, yoyPerEmpPoints, yoyPerEmpMax } = useMemo(() => {
    if (yoy.length === 0) {
      return { yoyCountMax: 100, yoyBarTopPoints: [], yoyPerEmpPoints: [], yoyPerEmpMax: 2 };
    }
    const maxCount = Math.max(...yoy.map(d => d.kaizens), 1);
    const countMax = niceMax(maxCount);

    const maxEmpRate = Math.max(...yoy.map(d => d.perEmployee || 0), 1);
    const empMax = Math.max(niceMax(maxEmpRate), 2);

    const countPts: Point2D[] = [];
    const empPts: Point2D[] = [];

    const len = yoy.length;
    const chartW = 440;
    const startX = 40;
    const barW = Math.min(54, Math.floor(chartW / len) - 16);

    yoy.forEach((d, i) => {
      const xCenter = startX + (i + 0.5) * (chartW / len);
      const barH = (d.kaizens / countMax) * 150;
      const yTop = 200 - barH;
      countPts.push({ x: xCenter, y: yTop });

      const empY = 200 - ((d.perEmployee || 0) / empMax) * 150;
      empPts.push({ x: xCenter, y: Math.max(30, empY) });
    });

    return {
      yoyCountMax: countMax,
      yoyBarTopPoints: countPts,
      yoyPerEmpPoints: empPts,
      yoyPerEmpMax: empMax,
    };
  }, [yoy]);

  // ── 2. Section 2 Financial Savings YoY Chart Geometry (SVG 600 x 280) ──────
  const { maxSavingsVal, savingsAxisTicks, savingsTopPoints } = useMemo(() => {
    if (yoy.length === 0) {
      return { maxSavingsVal: 100000, savingsAxisTicks: [100000, 50000, 0], savingsTopPoints: [] };
    }
    const maxRaw = Math.max(...yoy.map(d => d.savings), 10000);
    const maxVal = niceMax(maxRaw);
    const ticks = generateAxisTicks(maxVal, 4);

    const pts: Point2D[] = [];
    const len = yoy.length;
    const startX = 110;
    const usableW = 440;

    yoy.forEach((d, i) => {
      const x = len > 1 ? startX + (i / (len - 1)) * usableW : startX + usableW / 2;
      const barH = (d.savings / maxVal) * 200;
      const y = 240 - barH;
      pts.push({ x, y });
    });

    return {
      maxSavingsVal: maxVal,
      savingsAxisTicks: ticks,
      savingsTopPoints: pts,
    };
  }, [yoy]);

  // ── 3. Section 3 Donut Arcs Calculations ──────────────────────────────────
  // Type Donut (Kaizen vs Idea)
  const typeDonutArcs = useMemo(() => {
    const kaizenCount = typeSplit.find(t => t.key.toLowerCase() === 'kaizen')?.count || 0;
    const ideaCount = typeSplit.find(t => t.key.toLowerCase() === 'idea')?.count || 0;
    return donutArcs([kaizenCount, ideaCount]);
  }, [typeSplit]);

  // Dept Volume Donut
  const deptVolumeArcs = useMemo(() => {
    return donutArcs(deptVolume.map(d => d.count));
  }, [deptVolume]);

  // Dept Savings Donut
  const deptSavingsArcs = useMemo(() => {
    return donutArcs(deptSavings.map(d => d.savings));
  }, [deptSavings]);

  // Status Summary Bars Geometry
  const { statusMax, statusBars } = useMemo(() => {
    const maxVal = niceMax(Math.max(...statusSummary.map(s => s.count), 1));
    const bars = statusSummary.map(s => {
      const h = Math.max(4, (s.count / maxVal) * 110);
      const y = 130 - h;
      return { ...s, height: h, y };
    });
    return { statusMax: maxVal, statusBars: bars };
  }, [statusSummary]);

  // Month on Month Trend Geometry (SVG 450 x 160)
  const { monthPoints, maxMonthVal, monthLinePath } = useMemo(() => {
    if (monthTrend.length === 0) {
      return { monthPoints: [], maxMonthVal: 10, monthLinePath: '' };
    }
    const maxRaw = Math.max(...monthTrend.map(d => d.count), 1);
    const maxVal = niceMax(maxRaw);

    const len = monthTrend.length;
    const startX = 30;
    const endX = 420;
    const usableW = endX - startX;

    const pts: Point2D[] = monthTrend.map((d, i) => {
      const x = len > 1 ? startX + (i / (len - 1)) * usableW : startX + usableW / 2;
      const h = (d.count / maxVal) * 105;
      const y = 125 - h;
      return { x, y };
    });

    return {
      monthPoints: pts,
      maxMonthVal: maxVal,
      monthLinePath: buildLinePath(pts),
    };
  }, [monthTrend]);

  return (
    <div data-theme="control-room" className="bg-canvas text-ink p-4 sm:p-6 rounded-lg space-y-6">

      <ExecutiveYoYSections
        isLoading={isLoading}
        hasData={Boolean(data)}
        error={error}
        isFetching={isFetching}
        generatedAt={data?.generatedAt}
        onRefetch={refetch}
        yoy={yoy}
        yoyCountMax={yoyCountMax}
        yoyBarTopPoints={yoyBarTopPoints}
        yoyPerEmpPoints={yoyPerEmpPoints}
        yoyPerEmpMax={yoyPerEmpMax}
        maxSavingsVal={maxSavingsVal}
        savingsAxisTicks={savingsAxisTicks}
        savingsTopPoints={savingsTopPoints}
      />

      <ExecutiveManagementCharts
        isLoading={isLoading}
        hasData={Boolean(data)}
        isFetching={isFetching}
        generatedAt={data?.generatedAt}
        onRefetch={refetch}
        total={total}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedType={selectedType}
        setSelectedType={setSelectedType}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        selectedDept={selectedDept}
        setSelectedDept={setSelectedDept}
        options={options}
        typeSplit={typeSplit}
        typeDonutArcs={typeDonutArcs}
        statusMax={statusMax}
        statusBars={statusBars}
        monthTrend={monthTrend}
        monthPoints={monthPoints}
        maxMonthVal={maxMonthVal}
        monthLinePath={monthLinePath}
        deptVolume={deptVolume}
        deptVolumeArcs={deptVolumeArcs}
        deptSavings={deptSavings}
        deptSavingsArcs={deptSavingsArcs}
      />

      {/* SECTION 4: EMPLOYEE-WISE KAIZEN SUBMISSION & PARTICIPATION LEADERBOARD */}
      {/* Slicers from the board drive this component directly */}
      <div id="employee-kaizen-chart-section">
        <EmployeeKaizenChart
          filters={{
            year: selectedYear,
            month: selectedMonth,
            type: selectedType,
            status: selectedStatus,
            dept: selectedDept,
          }}
          darkMode={true}
          onSelectKaizen={onSelectKaizen}
        />
      </div>

    </div>
  );
}
