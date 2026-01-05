import JSZip from "jszip";
import parse5 from "parse5";

import { InsightError } from "./IInsightFacade";
import { getLocation } from "./GeoLocation";

// This will return a array which contains all room JSON file looks like:
// [
// 	{
// 		fullname: "Hugh Dempster Pavilion",
// 		shortname: "DMP",
// 		number: "201",
// 		name: "DMP_201",
// 		address: "6245 Agronomy Road Vancouver BC",
// 		lat: 49.26125,
// 		lon: -123.24807,
// 		seats: 60,
// 		type: "Small Group",
// 		furniture: "Classroom-Movable Tables & Chairs",
// 		href: "http://students.cs.ubc.ca/campus/discover/buildings-and-classrooms/DMP-201.htm"
// 	},
// 	{
// 		fullname: "Hugh Dempster Pavilion",
// 		shortname: "DMP",
// 		number: "301",
// 		name: "DMP_301",
// 		address: "6245 Agronomy Road Vancouver BC",
// 		lat: 49.26125,
// 		lon: -123.24807,
// 		seats: 120,
// 		type: "Lecture Theatre",
// 		furniture: "Fixed Tables & Chairs",
// 		href: "http://students.cs.ubc.ca/campus/discover/buildings-and-classrooms/DMP-301.htm"
// 	}
export class RoomAddDataset {
	public async addDataset(id: string, content: string): Promise<any[]> {
		// Analyze zip.
		//console.log("Hello")
		let zip: JSZip;
		try {
			const buf = Buffer.from(content, "base64"); // Transfer base64 into Buffer represented by binary code. (Real zip content in binary code)
			zip = await JSZip.loadAsync(buf, { createFolders: true }); // Extract the zip file from buffer.(Now the zip is the virtual zip file)
		} catch {
			throw new InsightError("Not a valid base64 zip file");
		}

		// console.log("All files in zip:");
		// for (const fileName of Object.keys(zip.files)) {
		// 	console.log(fileName);
		// }

		// read index.htm
		const index_file = zip.file("index.htm");
		//console.log(index_file)

		if (!index_file) throw new InsightError("index.htm file missing");

		// Transfer html file into string for future parse.
		const index_file_str = await index_file.async("string");

		// Using parse5 to transfer string into the DOM Tree. The structure of the DOM tree is really close to the JSON file tree.
		const index_file_tree = parse5.parse(index_file_str);

		// Collect Building information.
		const buildings = this.takeBuildings(index_file_tree);

		// Go through all buildings and prepare to take out the rooms.
		const rooms: any[] = [];

		//console.log("Hello")
		//console.log(buildings);
		for (const building of buildings) {
			//console.log(building)

			// Try to get the location of the building at here.
			try {
				const { lat, lon } = await getLocation(building.address);
				building.lat = lat;
				building.lon = lon;
			} catch (error) {
				console.warn(`Can't get the location for ${building.shortname}`, error);
				continue;
			}

			const buildingFile = zip.file(building.filepath);
			//console.log("looking for:", building.filepath);
			//console.log("available files:", Object.keys(zip.files).slice(0, 10));
			//console.log(buildingFile);
			if (!buildingFile) continue;

			const buildingFile_str = await buildingFile.async("string");
			//console.log(buildingFile_str);

			const buildingFile_tree = parse5.parse(buildingFile_str);
			const building_rooms = this.takeRooms(buildingFile_tree, building);
			//console.log("a");

			for (const building_room of building_rooms) {
				rooms.push(building_room);
			}
		}

		if (rooms.length === 0) throw new InsightError("No rooms legal!");

		return rooms;
	}

	// The structure of the output file will be the same for the addDataset output file.
	private takeRooms(root: any, building: any): any[] {
		const rooms = [];
		const stack = [root];

		while (stack.length > 0) {
			const node = stack.pop();

			if (!node || !node.childNodes) continue;

			if (node.nodeName === "tr") {
				const tds = node.childNodes.filter((n: any) => n.nodeName === "td");

				if (tds.length >= 5) {
					const number = this.withdrawText(tds[0]).trim();
					const seats = Number(this.withdrawText(tds[1]));
					const furniture = this.withdrawText(tds[2]).trim();
					const type = this.withdrawText(tds[3]).trim();
					const href_rough = this.findFirstSymbol(tds[4], "a");
					let href = "";

					// withdraw the true href.
					if (href_rough && href_rough.attrs) {
						for (const attr of href_rough.attrs) {
							if (attr.name === "href") {
								href = attr.value;
								break;
							}
						}
					}

					// Create the JSON format for our room.
					if (!isNaN(seats)) {
						rooms.push({
							fullname: building.fullname,
							shortname: building.shortname,
							number: number,
							name: building.shortname + "_" + number,
							address: building.address,
							seats,
							type,
							furniture,
							href,
							lat: building.lat,
							lon: building.lon,
						});
					}
				}
			}

			if (node.childNodes) {
				for (const child of node.childNodes) {
					stack.push(child);
				}
			}
		}

		return rooms;
	}

	// The input will be the DOM tree node, the out put will be the all buildings this tree contain.
	// The return format should be like:
	// [
	// 	{
	// 		shortname: "DMP",
	// 		fullname: "Hugh Dempster Pavilion",
	// 		address: "6245 Agronomy Road Vancouver BC",
	// 		filePath: "./campus/discover/buildings-and-classrooms/DMP.htm"
	// 	},
	// 	...
	// ]
	private takeBuildings(html_root: any): any[] {
		const buildings = [];
		const stack = [html_root];

		// I decide to use stack to implement the DFS on our HTML tree.
		while (stack.length > 0) {
			const node = stack.pop();

			// childNodes is the property name generated by parse5 automatically
			if (!node || !node.childNodes) continue;

			// Find a table row (Represent a building)
			if (node.nodeName === "tr") {
				// Filter all tds(cells).
				const tds = [];
				for (let i = 0; i < node.childNodes.length; i++) {
					const td = node.childNodes[i];

					if (td.nodeName === "td") tds.push(td);
				}

				// Make sure for each table for a
				if (tds.length >= 2) {
					const titleNode = tds[2];
					const pathNode = this.findFirstSymbol(titleNode, "a");
					const address_rough = this.withdrawText(tds[3]);

					// A valid pathNode should have something like:
					// pathNode.attrs = [{ name: "href", value: "./discover/buildings-and-classrooms/ACU.htm" }]
					if (pathNode && pathNode.attrs) {
						let href = pathNode.attrs.find((key: any) => key.name === "href")?.value;

						if (href && !href.endsWith(".htm")) {
							href += ".htm";
						}
						const shortname = this.getShortNameFromHref(href);
						const fullname = this.withdrawText(pathNode);
						const address = address_rough.trim(); // Delete both first and last blank space.
						// console.log(shortname);
						// console.log(fullname);
						// console.log(address);

						// Build relative Path, more easier for the future usage.
						// Maybe we will have a potential bug on the file path.
						//const relaPath = href && href.startsWith("./") ? href.replace("./", "") : href;
						let relaPath = href;
						relaPath = href.startsWith("./") ? href.slice(2) : href;
						//console.log(relaPath);
						// Build the JSON for our each building and store it into the return array.
						if (href && shortname && fullname && address) {
							//console.log("a");
							buildings.push({
								shortname,
								fullname,
								address,
								filepath: relaPath,
							});
						}
					}
				}
			}

			if (node.childNodes && node.childNodes.length > 0) {
				for (const child of node.childNodes) stack.push(child);
			}
		}

		return buildings;
	}

	// Create helper function can get the short name of the building from href.
	private getShortNameFromHref(href: string): string | null {
		// ./discover/buildings-and-classrooms/ACU.htm
		if (!href) return null;

		const parts = href.split("/");
		const lastPart = parts[parts.length - 1]; // ACU.htm

		if (!lastPart.endsWith(".htm")) return null;

		return lastPart.replace(".htm", "");
	}

	// Create helper function can draw the text from the node.
	private withdrawText(node: any): string {
		let text = "";
		const stack = [node];

		while (stack.length > 0) {
			const node_now = stack.pop();

			if (node_now.nodeName === "#text") {
				text += node_now.value ?? "";
			}

			if (node_now.childNodes && node_now.childNodes.length > 0) {
				for (const child of node_now.childNodes) {
					stack.push(child);
				}
			}
		}

		return text;
	}

	// This function returns the first node containing tag
	private findFirstSymbol(node: any, tag: string): any | null {
		const stack = [node];

		while (stack.length > 0) {
			const node_now = stack.pop();

			if (node_now.nodeName === tag) return node_now;

			if (node_now.childNodes && node_now.childNodes.length > 0) {
				for (const child of node_now.childNodes) stack.push(child);
			}
		}

		return null;
	}
}
