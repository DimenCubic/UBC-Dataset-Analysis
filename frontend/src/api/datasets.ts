export async function listDatasets() {
	const res = await fetch("/datasets");
	return res.json();
}

export async function addDataset(id: string, file: File) {
	const buffer = await file.arrayBuffer();

	// Max revise at here, this way will explode the stack.
	//const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
	// const base64 = btoa(
	// 	Array.from(new Uint8Array(buffer), b => String.fromCharCode(b)).join("")
	// );

	const res = await fetch(`/dataset/${id}`, {
		method: "PUT",
		headers: {
			"Content-Type": "application/octet-stream",
		},
		body: buffer,
	});

	if (!res.ok) throw new Error(await res.text());
}

export async function removeDataset(id: string) {
	const res = await fetch(`/dataset/${id}`, { method: "DELETE" });
	if (!res.ok) throw new Error(await res.text());
}

export async function getDataset(id: string) {
	const res = await fetch(`/dataset/${id}`);
	return res.json();
}

// LOCAL TEST MOCK (NO BACKEND NEEDED)

// let mockDatasets: any[] = [];
// let mockSections: Record<string, any[]> = {};
//
// export async function listDatasets() {
//     return [...mockDatasets];   // return a NEW array
// }
//
// export async function addDataset(id: string, file: File) {
//     console.log("ENTER MOCK ADD", id);
//     setTimeout(() => console.log("MOCK STILL ACTIVE 1s later"), 1000);
//     setTimeout(() => console.log("MOCK STILL ACTIVE 2s later"), 2000);
//     setTimeout(() => console.log("MOCK STILL ACTIVE 5s later"), 5000);
//
//     mockDatasets.push({ id });
//
//     // Simulate fake section data to show charts
//     mockSections[id] = [
//         { dept: "cpsc", avg: 85, pass: 50, fail: 5, year: 2020 },
//         { dept: "math", avg: 78, pass: 40, fail: 12, year: 2021 },
//         { dept: "phys", avg: 88, pass: 30, fail: 2, year: 2020 }
//     ];
// }
//
// export async function removeDataset(id: string) {
//     mockDatasets = mockDatasets.filter(d => d.id !== id);
//     delete mockSections[id];
// }
//
// export async function getDataset(id: string) {
//     return mockSections[id] || [];
// }
