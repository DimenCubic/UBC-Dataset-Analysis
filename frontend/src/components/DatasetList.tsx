import { removeDataset } from "../api/datasets";

interface Props {
	datasets: any[];
	onUpdated: () => void;
	onSelect: (id: string) => void;
}

export default function DatasetList({ datasets, onUpdated, onSelect }: Props) {
	async function handleDelete(id: string) {
		await removeDataset(id);
		onUpdated();
	}

	return (
		<div>
			<h2>Datasets</h2>

			{datasets.map((d) => (
				<div key={d.id} style={{ marginBottom: "8px" }}>
					<span style={{ cursor: "pointer", marginRight: "1rem" }} onClick={() => onSelect(d.id)}>
						{d.id}
					</span>

					<button onClick={() => handleDelete(d.id)}>Delete</button>
				</div>
			))}
		</div>
	);
}
