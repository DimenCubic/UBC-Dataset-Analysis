import { useEffect, useState } from "react";
import { listDatasets } from "./api/datasets";
import AddDatasetForm from "./components/AddDatasetForm";
import DatasetList from "./components/DatasetList";
import DatasetInsights from "./components/DatasetInsights";

export default function App() {
	const [datasets, setDatasets] = useState<any[]>([]);
	const [selected, setSelected] = useState<string | null>(null);

	async function refresh() {
		const list = await listDatasets();
		console.log("REFRESH RESULT:", list);
		setDatasets(list);

		// If no datasets exist, hide insights
		if (list.length === 0) {
			setSelected(null);
			return;
		}

		// If selected dataset was deleted, hide insights
		if (selected && !list.some((d) => d.id === selected)) {
			setSelected(null);
		}
	}

	useEffect(() => {
		refresh();
	}, []);

	return (
		<div style={{ maxWidth: 900, margin: "0 auto", padding: "2rem" }}>
			<h1 style={{ marginBottom: "1.5rem" }}>InsightUBC — Sections Frontend</h1>

			<div style={{ marginBottom: "2rem" }}>
				<AddDatasetForm onSuccess={refresh} />
			</div>

			<div style={{ marginBottom: "2rem" }}>
				<DatasetList datasets={datasets} onUpdated={refresh} onSelect={setSelected} />
			</div>

			<div style={{ marginTop: "2rem" }}>{selected && <DatasetInsights id={selected} />}</div>
		</div>
	);
}
