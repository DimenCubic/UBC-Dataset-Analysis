import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";

// High-DPI crisp rendering
Chart.defaults.devicePixelRatio = 2;

export default function PassFailPieChart({ sections }: { sections: any[] }) {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const chartRef = useRef<Chart | null>(null);

	useEffect(() => {
		if (!canvasRef.current) return;

		// Destroy old chart to avoid memory leak
		chartRef.current?.destroy();

		let totalPass = 0;
		let totalFail = 0;

		sections.forEach((s) => {
			totalPass += s.pass;
			totalFail += s.fail;
		});

		chartRef.current = new Chart(canvasRef.current, {
			type: "pie",
			data: {
				labels: ["Pass", "Fail"],
				datasets: [
					{
						data: [totalPass, totalFail],
						backgroundColor: ["#4da3ff", "#ff6b81"],
						borderWidth: 1,
					},
				],
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: { position: "top" },
				},
			},
		});
	}, [sections]);

	return (
		<div style={{ width: "350px", height: "350px", margin: "0 auto" }}>
			<canvas ref={canvasRef} width={350} height={350}></canvas>
		</div>
	);
}
