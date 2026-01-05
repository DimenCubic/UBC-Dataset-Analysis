import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";

export default function AvgByDeptChart({ sections }: { sections: any[] }) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const chartRef = useRef<Chart | null>(null);

	useEffect(() => {
		if (!canvasRef.current) return;

		chartRef.current?.destroy();

		const grouped: Record<string, number[]> = {};
		sections.forEach((s) => {
			if (!grouped[s.dept]) grouped[s.dept] = [];
			grouped[s.dept].push(s.avg);
		});

		const labels = Object.keys(grouped);
		const values = labels.map((d) => {
			const arr = grouped[d];
			return arr.reduce((x, y) => x + y, 0) / arr.length;
		});

		chartRef.current = new Chart(canvasRef.current, {
			type: "bar",
			data: {
				labels,
				datasets: [{ label: "Average Grade", data: values }],
			},
		});
	}, [sections]);

	return <canvas ref={canvasRef}></canvas>;
}
