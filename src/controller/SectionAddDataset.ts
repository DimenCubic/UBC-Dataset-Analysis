import JSZip from "jszip";
import { InsightError } from "./IInsightFacade";

export class SectionAddDataset {
	public async addDataset(id: string, content: string): Promise<any> {
		// Analyze zip.
		let zip: JSZip;
		try {
			const buf = Buffer.from(content, "base64"); // Transfer base64 into Buffer represented by binary code. (Real zip content in binary code)
			zip = await JSZip.loadAsync(buf, { createFolders: true }); // Extract the zip file from buffer.(Now the zip is the virtual zip file)
		} catch {
			throw new InsightError("Not a valid base64 zip file");
		}

		const folder = zip.folder("courses");
		if (!folder) {
			throw new InsightError("No courses folder at this dataset!");
		}

		// Extract Sections (I decide to use array to store the sections)
		const sections: any[] = []; // Any array of section JS object of one dataset.
		const loads: Promise<void>[] = []; // All file async load

		folder.forEach((relaPath, file) => {
			// Iterate every file on the folder
			if (file.dir) return;
			//if (!relaPath.toLowerCase().endsWith(".json")) return;

			loads.push(
				// Starts loading files.(Caused by load file within text)
				file.async("string").then((rawText) => {
					try {
						// Sparse data into JS object
						const parsed_file = JSON.parse(rawText); // Transfer to JS object.

						let results;
						const may_result = parsed_file?.result; // may_rows will be undefined if no result array valid.
						if (Array.isArray(may_result)) {
							results = may_result;
						} else {
							results = []; // Let it be skipped by the next loop.
						}

						// Extract sections from the results array.
						for (const section of results) {
							if (!this.allCourseFields(section)) continue; //Pass all JSON which doesn't have valid keys.

							let year;
							if (typeof section.Section === "string" && section.Section == "overall") {
								year = 1900;
							} else {
								year = Number(section.Year);
							}

							const section_JS = {
								// Create JS Object based on the original file object
								uuid: String(section.id),
								id: String(section.Course),
								title: String(section.Title),
								instructor: String(section.Professor),
								dept: String(section.Subject),
								year,
								avg: Number(section.Avg),
								pass: Number(section.Pass),
								fail: Number(section.Fail),
								audit: Number(section.Audit),
							};

							// Check the number of keys is valid or not.
							const numbersForCheck = [
								section_JS.year,
								section_JS.avg,
								section_JS.pass,
								section_JS.fail,
								section_JS.audit,
							];
							let allNumsValid = true;

							for (const number of numbersForCheck) {
								if (!Number.isFinite(number)) {
									allNumsValid = false;
									break;
								}
							}

							if (allNumsValid) sections.push(section_JS);
						}
					} catch {
						// Means this section must be broken, just let it go.
					}
				})
			);
		});

		// Now we have the sections: contains all the sections in one dataset.
		// And loads: the tasks waited to async transfer every file to the string.
		await Promise.all(loads);
		if (sections.length === 0) {
			throw new InsightError("No valid sections found");
		}

		return sections;
	}

	private allCourseFields(section: any): boolean {
		const keys = ["id", "Course", "Title", "Professor", "Subject", "Year", "Avg", "Pass", "Fail", "Audit"];

		for (const k of keys) {
			if (!Object.prototype.hasOwnProperty.call(section, k)) return false;
		}

		return true;
	}
}
