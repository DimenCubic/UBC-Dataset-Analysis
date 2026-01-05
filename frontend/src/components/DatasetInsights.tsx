import { useEffect, useState } from "react";
import { getDataset } from "../api/datasets";
import AvgByDeptChart from "../charts/AvgByDeptChart";
import PassFailPieChart from "../charts/PassFailPieChart";
import SectionsPerYearChart from "../charts/SectionsPerYearChart";

export default function DatasetInsights({ id }: { id: string }) {
	const [sections, setSections] = useState<any[] | null>(null);

	useEffect(() => {
		getDataset(id).then(setSections);
	}, [id]);

	if (!sections) return <p>Loading insights...</p>;

	return (
		<div style={{ marginTop: "2rem" }}>
			<h2>Insights for {id}</h2>

			<h3>Average Grade by 5 Science Department</h3>
			<AvgByDeptChart sections={sections} />

			<h3>Pass / Fail Ratio</h3>
			<PassFailPieChart sections={sections} />

			<h3>Sections Per Year (&gt;2000)</h3>
			<SectionsPerYearChart sections={sections} />
		</div>
	);
}
