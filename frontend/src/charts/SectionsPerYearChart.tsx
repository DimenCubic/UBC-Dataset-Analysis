import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";

export default function SectionsPerYearChart({ sections }: { sections: any[] }) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const chartRef = useRef<Chart | null>(null);

	useEffect(() => {
		if (!canvasRef.current) return;

		chartRef.current?.destroy();

		const yearCounts: Record<number, number> = {};
		sections.forEach((s) => {
			yearCounts[s.year] = (yearCounts[s.year] || 0) + 1;
		});

		const labels = Object.keys(yearCounts);
		const values = Object.values(yearCounts);

		chartRef.current = new Chart(canvasRef.current, {
			type: "bar",
			data: {
				labels,
				datasets: [{ label: "Sections", data: values }],
			},
		});
	}, [sections]);

	return <canvas ref={canvasRef}></canvas>;
}
