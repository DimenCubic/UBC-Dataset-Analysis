import { useState, useRef } from "react";
import { addDataset } from "../api/datasets";

export default function AddDatasetForm({ onSuccess }: { onSuccess: () => void }) {
	const [idInput, setIdInput] = useState("");
	const [fileInput, setFileInput] = useState<File | null>(null);
	const [error, setError] = useState<string | null>(null);

	const fileInputRef = useRef<HTMLInputElement | null>(null);

	const [fileInputKey, setFileInputKey] = useState(0); // NEW

	// Max add success adding message at here.
	const [success, setSuccess] = useState<string | null>(null);

	async function handleAdd() {
		setError(null);
		setSuccess(null);

		if (!idInput.trim()) {
			setError("ID required.");
			return;
		}
		if (!fileInput) {
			setError("Choose a file.");
			return;
		}

		try {
			await addDataset(idInput.trim(), fileInput);

			// Reset all fields
			setIdInput("");
			setFileInput(null);

			if (fileInputRef.current) {
				fileInputRef.current.value = "";
			}

			// Force file input to re-render → clears label
			setFileInputKey((k) => k + 1);

			// Success adding data.
			setSuccess(`Dataset "${idInput.trim()}" added successfully.`);

			onSuccess();
		} catch (err: any) {
			setError(err.message);
		}
	}

	return (
		<div style={{ border: "1px solid #ccc", padding: "1rem", marginBottom: "1rem" }}>
			<h2>Add Dataset</h2>

			{error && <div style={{ color: "red" }}>{error}</div>}
			{success && <div style={{ color: "green" }}>{success}</div>}

			<input placeholder="dataset id" value={idInput} onChange={(e) => setIdInput(e.target.value)} />

			<input
				key={fileInputKey} // NEW
				type="file"
				accept=".zip"
				ref={fileInputRef}
				onChange={(e) => setFileInput(e.target.files?.[0] || null)}
			/>

			<button onClick={handleAdd}>Add</button>
		</div>
	);
}
