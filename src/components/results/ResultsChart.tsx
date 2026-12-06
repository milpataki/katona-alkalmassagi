import {
	BarController,
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Legend,
	LinearScale,
	Tooltip,
	type ChartData,
	type ChartType,
	type ChartOptions,
	type Plugin,
} from 'chart.js';
import { useMemo } from 'preact/hooks';
import { Bar } from 'react-chartjs-2';
import { getExercise } from '../../domain/exercises';
import { EXERCISE_GROUPS } from '../../domain/types';
import { useI18n } from '../../i18n/I18nContext';
import type { EvaluatedSession } from '../../state/useEvaluations';
import { useTheme } from '../../theme/ThemeContext';
import { formatResult } from '../common/format';
import { chartChrome, seriesColor } from './chartColors';

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface ResultsChartProps {
	evaluated: readonly EvaluatedSession[];
	/** Required total, drawn as a dashed reference line. */
	threshold?: number;
}

interface ThresholdOptions {
	value?: number;
	color: string;
	label: string;
}

/** Draws a dashed horizontal reference line at the required total. */
const thresholdPlugin: Plugin<'bar', ThresholdOptions> = {
	id: 'threshold',
	afterDatasetsDraw(chart, _args, options) {
		if (options.value === undefined) return;
		const { ctx, chartArea, scales } = chart;
		const y = scales.y.getPixelForValue(options.value);
		ctx.save();
		ctx.strokeStyle = options.color;
		ctx.lineWidth = 1.5;
		ctx.setLineDash([6, 4]);
		ctx.beginPath();
		ctx.moveTo(chartArea.left, y);
		ctx.lineTo(chartArea.right, y);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.fillStyle = options.color;
		ctx.font = '12px system-ui, sans-serif';
		ctx.textAlign = 'right';
		ctx.textBaseline = 'bottom';
		ctx.fillText(options.label, chartArea.right, y - 3);
		ctx.restore();
	},
};

declare module 'chart.js' {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	interface PluginOptionsByType<TType extends ChartType> {
		threshold?: ThresholdOptions;
	}
}

/** Stacked bar per test session; each segment is the points of one exercise. */
export function ResultsChart({ evaluated, threshold }: ResultsChartProps) {
	const { t, formatDate } = useI18n();
	const { resolved } = useTheme();
	const chrome = chartChrome(resolved);

	const data = useMemo<ChartData<'bar', number[], string>>(
		() => ({
			labels: evaluated.map(({ session }) => formatDate(session.date)),
			datasets: EXERCISE_GROUPS.map((group, i) => ({
				label: t(`group.${group}`),
				data: evaluated.map(({ evaluation }) => evaluation.groupPoints[group] ?? 0),
				backgroundColor: seriesColor(resolved, group),
				// 2px surface gap between stacked segments, 4px rounded top on the topmost segment.
				borderColor: chrome.surface,
				borderWidth: { top: 2 },
				borderSkipped: 'bottom',
				borderRadius: i === EXERCISE_GROUPS.length - 1 ? { topLeft: 4, topRight: 4 } : 0,
				maxBarThickness: 56,
			})),
		}),
		[evaluated, resolved, chrome.surface, t, formatDate],
	);

	const options = useMemo<ChartOptions<'bar'>>(
		() => ({
			responsive: true,
			maintainAspectRatio: false,
			interaction: { mode: 'index', intersect: false },
			scales: {
				x: { stacked: true, grid: { display: false }, ticks: { color: chrome.text } },
				y: {
					stacked: true,
					beginAtZero: true,
					suggestedMax: Math.max(threshold ?? 0, 100) + 40,
					grid: { color: chrome.grid },
					border: { display: false },
					ticks: { color: chrome.text },
					title: { display: true, text: t('common.points'), color: chrome.text },
				},
			},
			plugins: {
				legend: { position: 'bottom', labels: { color: chrome.text, usePointStyle: true, pointStyle: 'rectRounded' } },
				tooltip: {
					callbacks: {
						label: (ctx) => {
							const group = EXERCISE_GROUPS[ctx.datasetIndex];
							const result = evaluated[ctx.dataIndex].evaluation.scored.find((s) => s.group === group);
							if (!result) return `${ctx.dataset.label}: ${t('eval.noResult')}`;
							const exercise = getExercise(result.exerciseId);
							const points = result.points === null ? t('eval.noTable') : `${result.points} ${t('common.points')}`;
							return `${t(`exercise.${exercise.id}`)}: ${formatResult(result.value, exercise.unit, t)} → ${points}`;
						},
						footer: (items) =>
							items.length ? t('chart.total', { total: evaluated[items[0].dataIndex].evaluation.total }) : '',
					},
				},
				threshold: {
					value: threshold,
					color: chrome.reference,
					label: threshold === undefined ? '' : t('chart.threshold', { points: threshold }),
				},
			},
		}),
		[evaluated, threshold, chrome, t],
	);

	return (
		<figure className="mb-0">
			<div style={{ height: '320px' }}>
				<Bar data={data} options={options} plugins={[thresholdPlugin]} aria-label={t('chart.description')} role="img" />
			</div>
		</figure>
	);
}
