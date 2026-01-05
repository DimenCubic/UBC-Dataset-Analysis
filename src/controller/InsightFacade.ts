import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "./IInsightFacade";
import Decimal from "decimal.js";

import JSZip from "jszip";
import * as path from "node:path";
import { promises as fs } from "node:fs";

// I decide to create two more JS files to represent each kind adddataset
import { SectionAddDataset } from "./SectionAddDataset";
import { RoomAddDataset } from "./RoomAddDataset";

// Factory class.
import { AddDatasetFactory } from "./AddDatasetFactory";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
// SECTIONS
const sMKEY = /^(?<id>[^_]+)_(avg|pass|fail|audit|year)$/;
const sSKEY = /^(?<id>[^_]+)_(dept|id|instructor|title|uuid)$/;

// ROOMS
const rMKEY = /^(?<id>[^_]+)_(lat|lon|seats)$/;
const rSKEY = /^(?<id>[^_]+)_(fullname|shortname|number|name|address|type|furniture|href)$/;

// Placeholders that will be dynamically assigned per dataset kind
let MKEY = /^$/; // matches nothing until assigned
let SKEY = /^$/;

type Operator = "AND" | "OR" | "NOT" | "GT" | "LT" | "EQ" | "IS";
interface QueryNode {
	type: Operator;
	key?: string; // for GT, LT, EQ, IS
	value?: any; // number or string for comparisons
	children?: QueryNode[]; // for AND, OR, NOT
}

export default class InsightFacade implements IInsightFacade {
	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// Validate id/kind;
		if (!this.idValid(id)) {
			throw new InsightError("Invalid id name warning");
		}

		// Repeated check on disk datasets (Use ChatGPT here to help me find how to exam the files in the disk)
		const dataDir = path.resolve(process.cwd(), "data"); // clear that we will store our datasets at "data" folder;
		const filePath = path.join(dataDir, `${id}`); // Combine our directory and file name. This is the JSON file for our dataset.

		let duplicate = false;
		try {
			//console.log(filePath);
			await fs.access(filePath); // Try to run the added dataset id in my disk.
			//throw new InsightError("Dataset with same id has already existed");    // Is super strange that this not throw error.
			duplicate = true;
		} catch {}

		if (duplicate) throw new InsightError("Dataset with same id has already existed");
		//console.log("Saving file at:", filePath);

		// Do the dataset Process for each kind of dataset, transfer them into our JSON file.
		// Decide to replace this if-else code as factory pattern.
		let dataset_content: any[] = [];

		const processor = AddDatasetFactory.createAddDataset(kind);
		dataset_content = await processor.addDataset(id, content);

		//console.log(dataset_content);
		// Persist files on the disk.
		await fs.mkdir(dataDir, { recursive: true }); // Create folder on the disk.
		await fs.writeFile(
			filePath,
			// On our JSON file, we will use "sections" name to store our dataset content no matter this dataset is sections or room.
			// And stringify will automatically use variable name as its default name.
			JSON.stringify({ id, kind, sections: dataset_content }, null, 2), // We store dataset as string on the disk.
			"utf8"
		);

		// Return all the ids of the existed datasets.
		const datasets = await fs.readdir(dataDir).catch(() => []); // Return an array of the name of the files
		const ids: string[] = [];
		for (const dataset of datasets) {
			ids.push(dataset);
		}

		return ids;
	}

	private idValid(id: string): boolean {
		let result: boolean = true;

		//if(typeof(id) !== "string") result = false;
		if (id.trim().length == 0) result = false;
		if (id.includes("_")) result = false;

		return result;
	}

	// It seems as this stage we don't have instance representing the dataset in our cache memory, so I don't implement it at this time.
	// Potential Bug: Throw locally. The logic is definitely correct, but if anything happens, then split it.
	public async removeDataset(id: string): Promise<string> {
		try {
			// Make sure to have valid id.
			if (!this.idValid(id)) throw new InsightError("Invalid id");

			// Get directory and file address. (Assume file existed)
			const pathDir = path.resolve(process.cwd(), "data");
			const pathDataset = path.join(pathDir, `${id}`);

			// Check the existence of the dataset.
			try {
				await fs.access(pathDataset);
			} catch {
				throw new NotFoundError("Dataset with id asked doesn't exist"); // Notice all error at here will be caught by this try catch.
			}

			// Delete dataset.
			await fs.unlink(pathDataset);

			// Delete successfully, return id.
			return id;
		} catch (err) {
			if (err instanceof InsightError || err instanceof NotFoundError) throw err;

			throw new InsightError("Failed to remove dataset");
		}
	}

	// Written with AI help
	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// Max starts here, try to finish .
		// What we have: valid Query Tree, JSON file stored on the disk, and evaluateTree(It will judge whether a section satisfy the whole query tree or not) implemented by Jimmy.
		// I will only focus on the how to use the function created by Jimmy. Jimmy will take responsibility for the implementation.
		//console.log(tree);
		// tree actually is just the QueryNode JS object starts from the first node we met.
		// Sample:
		// {
		// 	type: 'OR',
		// 		children: [
		// 	{ type: 'AND', children: [Array] },
		// 	{ type: 'IS', key: 'sections_dept', value: 'math' }
		// ]
		// }
		// Important: every query can only inference one dataset.
		// So now try to get the dataset id. (Reuse part of Jimmy's code here)
		//Starts

		const q = query as Record<string, any>;

		// 3: Extract dataset id (guaranteed single dataset by validation)
		let workingDataset_id: string | null = null;

		// Jimmy's code, modify a little bit.
		// First check WHERE for dataset name
		if (q.WHERE && typeof q.WHERE === "object") {
			const traverse = (filter: any): void => {
				const entries = Object.entries(filter) as [string, any][];
				if (entries.length === 0) return; // <-- handles WHERE:{}
				const [op, val] = entries[0];
				if (op === "AND" || op === "OR") {
					for (const sub of val as any[]) traverse(sub);
				} else if (op === "NOT") {
					traverse(val);
				} else if (op === "GT" || op === "LT" || op === "EQ" || op === "IS") {
					const key = Object.keys(val)[0];
					const name = key.match(/^([^_]+)_/); // Use chatGPT here to help me take out name before "_".
					if (name) workingDataset_id = name[1]; // For what actually the brackets got.
				}
			};
			traverse(q.WHERE);
		}

		// In case WHERE is empty:
		if (!workingDataset_id) {
			// First look in TRANSFORMATIONS for dataset name
			if (q.TRANSFORMATIONS) {
				const firstGroupKey = q.TRANSFORMATIONS.GROUP?.[0];
				if (firstGroupKey) {
					const match = firstGroupKey.match(/^([^_]+)_/);
					if (match) workingDataset_id = match[1];
				} else if (q.TRANSFORMATIONS.APPLY?.length > 0) {
					const firstApply = q.TRANSFORMATIONS.APPLY[0] as Record<string, Record<string, string>>;
					const [[, applyBody]] = Object.entries(firstApply);
					const [[, key]] = Object.entries(applyBody);
					const match = key.match(/^([^_]+)_/);
					if (match) workingDataset_id = match[1];
				}
			}

			// If still not found, look in OPTIONS.COLUMNS for dataset name
			if (!workingDataset_id && q.OPTIONS && Array.isArray(q.OPTIONS.COLUMNS)) {
				for (const col of q.OPTIONS.COLUMNS) {
					const match = col.match(/^([^_]+)_/);
					if (match) {
						workingDataset_id = match[1];
						break;
					}
				}
			}
		}

		// Max comment console log at here.
		//console.log(workingDataset_id);

		//Now I have the datasetId, so I need to extract the sections of that ID (Reuse part of addDatasets code)

		//console.log(workingDataset_id);
		// 4. Load dataset file
		const dataDir = path.resolve(process.cwd(), "data");

		// Max: A Bug at here, workingdataset_id is always the "sections" or "rooms",
		// however, the way we stored the file is create a file named by the id we given them.
		// I will fix this at here by doing a mapping.
		const existingFiles = await fs.readdir(dataDir).catch(() => []);

		if (workingDataset_id) {
			for (const file of existingFiles) {
				try {
					const data = await fs.readFile(path.join(dataDir, file), "utf8");
					const parsed = JSON.parse(data);

					if (
						parsed.id === workingDataset_id ||
						(workingDataset_id?.includes("sections") && parsed.kind === "sections") ||
						(workingDataset_id?.includes("rooms") && parsed.kind === "rooms")
					) {
						workingDataset_id = parsed.id;
						break;
					}
				} catch {
					continue;
				}
			}
		}

		//console.log(workingDataset_id);
		const filePath = path.join(dataDir, `${workingDataset_id}`);

		let datasetKind: InsightDatasetKind;
		let datasetRows: any[];

		try {
			const dataset = await fs.readFile(filePath, "utf8");
			const parsed = JSON.parse(dataset);
			datasetKind = parsed.kind; // <-- store kind
			datasetRows = parsed.sections;
		} catch {
			throw new InsightError("The dataset doesn't exist.");
		}

		// Set which key regexes to use globally for this query
		if (datasetKind === InsightDatasetKind.Sections) {
			MKEY = sMKEY;
			SKEY = sSKEY;
		} else if (datasetKind === InsightDatasetKind.Rooms) {
			MKEY = rMKEY;
			SKEY = rSKEY;
		} else {
			throw new InsightError(`Unsupported dataset kind: ${datasetKind}`);
		}
		// console.log(MKEY);
		// console.log(SKEY);

		// 1. VALIDATE Query
		this.validateQuery(query);

		// 2. Build Filter Tree for WHERE
		const tree = this.buildQueryTree(q.WHERE);

		// const datasetId = this.extractDatasetId(q);
		// const dataset = await this.loadDataset(datasetId);
		//
		// const filtered = dataset.filter((row: any) => this.evaluateTree(tree, row));
		// const result = this.evaluateOptions(filtered, q.OPTIONS);
		//
		// if (result.length > 5000) throw new ResultTooLargeError();
		// return result

		//console.log(sections); Successed, Yes!

		// Now we have the sections, we only need to goes through evaluateTree
		// 5. Filter rows based on WHERE
		let whereFilteredRows: any[];
		if (tree === null) {
			whereFilteredRows = datasetRows;
		} else {
			whereFilteredRows = datasetRows.filter((row: any) => this.evaluateTree(tree, row));
		}

		// 6. Apply TRANSFORMATIONS (GROUP + APPLY) if present
		let transformed: any[];
		if (q.TRANSFORMATIONS) {
			transformed = this.evaluateTransformations(whereFilteredRows, q.TRANSFORMATIONS);
		} else {
			transformed = whereFilteredRows;
		}

		// Use Jimmy's evaluateOptions function here to transfer into reuqired format.
		// 7. Apply OPTIONS (COLUMNS + ORDER)
		const finalResults = this.evaluateOptions(transformed, q.OPTIONS);

		// 8. Check for Result too large
		if (finalResults.length > 5000) {
			throw new ResultTooLargeError("Result too large (exceeds 5000 rows).");
		}

		//console.log(finalResults);
		return finalResults;
	}

	// NOTE: no need to split key ANYWHERE (even in helper functions) in validateQuery.
	private validateQuery(query: unknown): void {
		if (!this.isObject(query)) {
			throw new InsightError("Query must be a non-null object");
		}

		const q = query as Record<string, any>;

		// Validate query contains only WHERE, OPTIONS, optional TRANSFORMATIONS
		for (const k of Object.keys(q)) {
			if (!["WHERE", "OPTIONS", "TRANSFORMATIONS"].includes(k)) {
				throw new InsightError(`Unknown top-level key: ${k}`);
			}
		}

		// Validate WHERE
		const WHERE = q.WHERE;
		if (!WHERE) {
			throw new InsightError("Query missing WHERE");
		}
		if (Object.keys(WHERE).length === 0) {
			// EMPTY WHERE is accepted
		} else {
			if (Object.keys(WHERE).length > 1) {
				throw new InsightError("WHERE can contain at most one filter");
			}
			this.validateFilter(WHERE);
		}

		// Validate TRANSFORMATIONS, if it exists
		let groupKeys = new Set<string>();
		let applyKeys = new Set<string>();
		let TRANSFORMATIONS = q.TRANSFORMATIONS;
		if (TRANSFORMATIONS) {
			const { groupKeys: gk, applyKeys: ak } = this.validateTransformations(TRANSFORMATIONS);
			groupKeys = gk;
			applyKeys = ak;
		}

		// Validate OPTIONS
		const OPTIONS = q.OPTIONS;
		if (!OPTIONS) {
			throw new InsightError("Query missing OPTIONS");
		}
		this.validateOptions(OPTIONS, groupKeys, applyKeys);

		// Validate all keys (that are not applykeys) refer to ONE dataset only
		// Logically speaking this should go first, but for code readability we will sacrifice that.
		this.validateSingleDataset(WHERE, OPTIONS, TRANSFORMATIONS);
	}

	// Checks if value is an object
	private isObject(value: any): value is Record<string, any> {
		return typeof value === "object" && value !== null;
	}

	// Recursive function acting as base to deal with ANY operator
	private validateFilter(filter: any): void {
		if (!this.isObject(filter)) {
			throw new InsightError("FILTER must be an object");
		}

		const entries = Object.entries(filter);
		if (entries.length !== 1) {
			throw new InsightError("FILTER must have exactly one key");
		}

		// Extract the operator and the value
		// (ex. { "GT": { "sections_avg": 90 } }  ->  op = "GT", val = {sections_avg:90}
		const [op, val] = entries[0];

		switch (op) {
			case "AND":
			case "OR":
				this.validateLogic(op, val);
				break;
			case "NOT":
				this.validateNot(val);
				break;
			case "GT":
			case "LT":
			case "EQ":
				this.validateMComparison(op, val);
				break;
			case "IS":
				this.validateSComparison(val);
				break;
			default:
				throw new InsightError(`Invalid filter operator: ${op}`);
		}
	}

	private validateLogic(op: "AND" | "OR", arr: any): void {
		if (!Array.isArray(arr) || arr.length === 0) {
			throw new InsightError(`${op} must be a non-empty array`);
		}
		for (const sub of arr) {
			this.validateFilter(sub);
		}
	}

	private validateNot(val: any): void {
		// TODO: understand why isObject means wrap exactly one filter
		if (!this.isObject(val)) {
			throw new InsightError("NOT must wrap exactly one FILTER and it must be valid object");
		}
		this.validateFilter(val);
	}

	private validateMComparison(op: string, obj: any): void {
		if (!this.isObject(obj)) {
			throw new InsightError(`${op} must be an object`);
		}
		const entries = Object.entries(obj);
		if (entries.length !== 1) {
			throw new InsightError(`${op} must have exactly one mkey`);
		}

		const [key, num] = entries[0];
		if (!MKEY.test(key)) {
			throw new InsightError(`${op} Invalid mkey`);
		}
		if (typeof num !== "number" || !Number.isFinite(num)) {
			throw new InsightError(`${op} value must be a finite number`);
		}
	}

	private validateSComparison(obj: any): void {
		if (!this.isObject(obj)) {
			throw new InsightError("IS must be an object");
		}
		const entries = Object.entries(obj);
		if (entries.length !== 1) {
			throw new InsightError("IS must have exactly one skey");
		}

		const [key, str] = entries[0];
		if (!SKEY.test(key)) {
			throw new InsightError("Invalid skey in IS comparison");
		}
		if (typeof str !== "string") {
			throw new InsightError("IS value must be a string");
		}
		this.validateWildcards(str);
	}

	private validateWildcards(str: string): void {
		if (str === "*") return;
		const trimmed = str.replace(/^\*/, "").replace(/\*$/, "");
		if (trimmed.includes("*")) {
			throw new InsightError("Asterisks (*) only allowed at start or end");
		}
	}

	private validateTransformations(tnsf: any): { groupKeys: Set<string>; applyKeys: Set<string> } {
		if (tnsf === undefined || tnsf === null) {
			// No transformations at all -> return empty sets
			return { groupKeys: new Set(), applyKeys: new Set() };
		}
		if (!this.isObject(tnsf)) {
			throw new InsightError("TRANSFORMATIONS must be an object");
		}

		const GROUP = tnsf.GROUP;
		const APPLY = tnsf.APPLY as Array<Record<string, Record<string, string>>>;
		if (!("GROUP" in tnsf) || !("APPLY" in tnsf)) {
			throw new InsightError("Both GROUP and APPLY must be found in TRANSFORMATIONS");
		}
		if (!Array.isArray(GROUP) || !Array.isArray(APPLY)) {
			throw new InsightError("'GROUP' and 'APPLY' must be arrays");
		}

		// Validate GROUP and populate GroupKeys
		const groupKeys = new Set<string>();
		if (GROUP.length === 0) {
			throw new InsightError("GROUP must be non-empty");
		}
		for (const groupKey of GROUP) {
			if (!MKEY.test(groupKey) && !SKEY.test(groupKey)) {
				throw new InsightError(`Invalid GROUP key: ${groupKey}`);
			}
			groupKeys.add(groupKey);
		}

		// Validate APPLY
		const applyKeys = new Set<string>();
		if (APPLY.length === 0) {
			throw new InsightError("APPLY must be non-empty");
		}
		// Populate applyKeys, and check for duplicate applyKeys
		// No need to check apply structure, since it is handled by COLUMNS check (see reference ui),
		for (const rule of APPLY) {
			// Validate APPLYRULE
			if (!this.isObject(rule)) {
				throw new InsightError(`applyRule ${rule} must be an object`);
			}
			// rule = { alias: { APPLYTOKEN: key } }
			// Example: { "maxSeats": { "MAX": "rooms_seats" } }
			const [[alias, applyBody]] = Object.entries(rule);
			// Enforce unique apply Key in APPLYRULE.
			if (applyKeys.has(alias)) {
				throw new InsightError(`Duplicate applyKey: ${alias}`);
			}
			if (alias.includes("_")) {
				throw new InsightError("Cannot have underscore in applyKey");
			}
			applyKeys.add(alias);

			// Validate APPLYBODY
			if (!this.isObject(applyBody)) {
				throw new InsightError(`applyBody ${applyBody} must be an object`);
			}
			if (Object.entries(applyBody).length !== 1) {
				throw new InsightError(`Apply body should only have 1 key, has 2`);
			}
			// applyBody = { "MAX": "rooms_seats" }
			// Object.entries(applyBody) = [ ["MAX", "rooms_seats"] ]
			const [[token, key]] = Object.entries(applyBody);
			// TODO: do i need to check if token is a string???
			const validTokens = ["MAX", "MIN", "AVG", "COUNT", "SUM"];
			if (!validTokens.includes(token)) {
				throw new InsightError(`Invalid APPLY token: ${token}`);
			}

			if (!MKEY.test(key) && !SKEY.test(key)) {
				throw new InsightError(`Invalid key in ${token}: ${key}`);
			}

			// Check if datatype error.
			const isNumericToken = ["MAX", "MIN", "AVG", "SUM"].includes(token);
			const isNumericKey = MKEY.test(key); // true if matches numeric key pattern
			if (isNumericToken && !isNumericKey) {
				throw new InsightError(`${token} may only be applied to numeric keys`);
			}
		}

		return { groupKeys, applyKeys };
	}

	private validateOptions(opts: any, groupKeys: Set<string>, applyKeys: Set<string>): void {
		if (!this.isObject(opts)) {
			throw new InsightError("OPTIONS must be an object");
		}

		if (!("COLUMNS" in opts)) {
			throw new InsightError("Query missing COLUMNS");
		}

		const columns = opts.COLUMNS;
		if (!Array.isArray(columns) || columns.length === 0) {
			throw new InsightError("COLUMNS must be a non-empty array");
		}

		for (const col of columns) {
			// TODO: fix the linter
			if (typeof col !== "string") {
				throw new InsightError("COLUMNS entries must be strings");
			}
			// If it doesn't match either regular keys or applyKeys -> invalid col key.
			if (!MKEY.test(col) && !SKEY.test(col) && !applyKeys.has(col)) {
				throw new InsightError("Invalid key in COLUMNS");
			}
		}

		if (applyKeys.size > 0 && groupKeys.size > 0) {
			for (const col of columns) {
				if (!groupKeys.has(col) && !applyKeys.has(col)) {
					//remember applyKeys === applyAliases
					throw new InsightError(`Each COLUMNS key must appear in GROUP or APPLY: ${col}`);
				}
			}
		}

		if ("ORDER" in opts) {
			const order = opts.ORDER;

			// Order case 1 string simple
			if (typeof order === "string") {
				if (!columns.includes(order)) {
					throw new InsightError("ORDER key must appear in COLUMNS");
				}
				// If it doesn't match either regular keys or applyKeys -> invalid order key
				if (!MKEY.test(order) && !SKEY.test(order) && !applyKeys.has(order)) {
					throw new InsightError("Invalid ORDER key");
				}
				return;
			}

			// Order case 2 SORT
			if (this.isObject(order)) {
				// Basic structural validation
				if (!("dir" in order) || !("keys" in order)) {
					throw new InsightError("Invalid ORDER token(s) (must be 'dir' and 'keys'");
				}
				const { dir, keys } = order as { dir?: string; keys?: string[] };
				if (!dir || !keys) {
					throw new InsightError("ORDER object must contain 'dir' and 'keys'");
				}

				if (!["UP", "DOWN"].includes(dir)) {
					throw new InsightError("ORDER 'dir' must be either 'UP' or 'DOWN'");
				}

				if (!Array.isArray(keys) || keys.length === 0) {
					throw new InsightError("ORDER 'keys' must be a non-empty array");
				}

				// Validate each sortKey
				for (const key of keys) {
					if (typeof key !== "string") {
						throw new InsightError("Each SORT key must be a string");
					}
					if (!columns.includes(key)) {
						throw new InsightError("All SORT keys must appear in COLUMNS");
					}
					// If it doesn't match either regular keys or applyKeys -> invalid sort key.
					if (!MKEY.test(key) && !SKEY.test(key) && !applyKeys.has(key)) {
						throw new InsightError(`Invalid SORT key: ${key}`);
					}
				}
				return;
			}

			// Order case 3 Datatype wrong
			throw new InsightError("ORDER must be either a string or an object with 'dir' and 'keys'");
		}
	}

	private validateSingleDataset(where: any, options: any, tnsf?: any): void {
		const datasetIds = new Set<string>();

		// Add front key to datasetIds (ex. sections_avg -> sections)
		const addKey = (key: string) => {
			if (key.includes("_")) {
				const parts = key.split("_");
				if (parts.length === 2) {
					// want exactly one underscore, else skip
					const [id] = parts;
					datasetIds.add(id);
				}
			}
		};

		// WHERE
		// Recursively Go through the entire WHERE query, calling addKey to the key of only leaf operators
		// (GT, LT, EQ, IS)
		const traverse = (filter: any): void => {
			const entries = Object.entries(filter) as [string, any][];
			if (entries.length === 0) return; // <-- handles WHERE:{}
			const [op, val] = entries[0];
			if (op === "AND" || op === "OR") {
				for (const sub of val as any[]) traverse(sub);
			} else if (op === "NOT") {
				traverse(val);
			} else if (op === "GT" || op === "LT" || op === "EQ" || op === "IS") {
				const key = Object.keys(val)[0];
				addKey(key);
			}
		};
		traverse(where);

		// OPTIONS
		// Also add the front key of all OPTIONS.COLUMNS keys
		options.COLUMNS.forEach(addKey);
		const ORDER = options.ORDER;
		if (ORDER) {
			if (typeof ORDER === "string") {
				addKey(ORDER);
			} else {
				// maybe need check for tnsf (TRANSFORMATIONS) not existing, but addKey already skips applyAliases.
				ORDER.keys.forEach(addKey);
			}
		}

		// TRANSFORMATIONS, if exists
		if (tnsf) {
			tnsf.GROUP.forEach(addKey);
			const APPLY = tnsf.APPLY as Array<Record<string, Record<string, string>>>;
			for (const rule of APPLY) {
				const [[, applyBody]] = Object.entries(rule); // Example: { "maxSeats": { "MAX": "rooms_seats" } }
				const [[, key]] = Object.entries(applyBody); // Object.entries(applyBody) = [ ["MAX", "rooms_seats"] ]
				addKey(key);
			}
		}

		// If datasetIds size is not 1, then  we have different datasets referred in the query.
		if (datasetIds.size !== 1) {
			throw new InsightError("Query must reference exactly one dataset");
		}
	}

	/**
	 * Recursively builds a query tree from a WHERE object.
	 * - Each node represents an operation (AND, OR, NOT, GT, LT, EQ, IS)
	 * - Each node may contain children (for logical operators)
	 */
	private buildQueryTree(filter: any): QueryNode | null {
		// Handle empty WHERE — this means “match all entries”
		if (!filter || Object.keys(filter).length === 0) {
			return null; // No filter, so the query matches everything
		}

		// Every FILTER object should have exactly one key (the operator)
		const entries = Object.entries(filter);
		if (entries.length !== 1) {
			throw new InsightError("FILTER must have exactly one key");
		}

		// Extract operator and its value part (like { "GT": { ... } })
		const [op, val] = entries[0] as [Operator, any];

		switch (op) {
			case "AND":
			case "OR":
				// AND/OR: value must be an array of subfilters
				if (!Array.isArray(val) || val.length === 0) {
					throw new InsightError(`${op} must be a non-empty array`);
				}

				// Recursively build subtrees for each child
				return {
					type: op,
					children: val.map((sub) => this.buildQueryTree(sub)!),
				};

			case "NOT":
				// NOT: wraps exactly one subfilter
				if (typeof val !== "object" || val === null) {
					throw new InsightError("NOT must wrap a valid filter");
				}

				return {
					type: "NOT",
					children: [this.buildQueryTree(val)!],
				};

			case "GT":
			case "LT":
			case "EQ":
				// Numeric comparison operators (e.g., GT, LT, EQ)
				return this.buildNumNode(op, val);

			case "IS":
				// String comparison operator
				return this.buildStrNode(val);

			default:
				// Anything else is invalid
				throw new InsightError(`Invalid operator: ${op}`);
		}
	}

	/**
	 * Builds a node for numeric comparisons: GT, LT, EQ
	 */
	private buildNumNode(op: Operator, obj: any): QueryNode {
		const entries = Object.entries(obj);
		if (entries.length !== 1) {
			throw new InsightError(`${op} must have exactly one key`);
		}

		const [key, num] = entries[0];
		if (typeof num !== "number") {
			throw new InsightError(`${op} value must be a number`);
		}

		return { type: op, key, value: num };
	}

	/**
	 * Builds a node for string comparison (IS)
	 */
	private buildStrNode(obj: any): QueryNode {
		const entries = Object.entries(obj);
		if (entries.length !== 1) {
			throw new InsightError(`IS must have exactly one key`);
		}

		const [key, str] = entries[0];
		if (typeof str !== "string") {
			throw new InsightError(`IS value must be a string`);
		}

		return { type: "IS", key, value: str };
	}

	private evaluateTransformations(rows: any[], tnsf: any): any[] {
		const GROUP: string[] = tnsf.GROUP;
		const APPLY: Array<Record<string, Record<string, string>>> = tnsf.APPLY;

		// 1. Group rows by GROUP keys
		const groups = new Map<string, any[]>();

		for (const row of rows) {
			// Create composite key representing all GROUP keys
			const keyValues = GROUP.map((groupKey) => row[groupKey.split("_")[1]]);
			const compositeKey = JSON.stringify(keyValues);
			if (!groups.has(compositeKey)) {
				groups.set(compositeKey, []);
			}
			groups.get(compositeKey)!.push(row);
		}

		const results: any[] = [];
		// 2. For each group, compute apply values
		for (const [compositeKey, groupRows] of groups.entries()) {
			const groupObj: Record<string, any> = {};
			const groupValues = JSON.parse(compositeKey);

			// Assign each GROUP field back to the result object
			GROUP.forEach((groupKey, index) => {
				groupObj[groupKey] = groupValues[index];
			});

			// Compute APPLY rules for this group
			for (const applyRule of APPLY) {
				const [[alias, applyBody]] = Object.entries(applyRule);
				const [[token, key]] = Object.entries(applyBody);
				const fieldKey = key.split("_")[1];

				let computedValue: number;

				switch (token) {
					case "MIN": {
						let minimum: number = Number.parseFloat(groupRows[0][fieldKey]);
						for (const row of groupRows) {
							const value: number = Number.parseFloat(row[fieldKey]);
							minimum = Math.min(minimum, value);
						}
						computedValue = minimum;
						break;
					}
					case "MAX": {
						let maximum: number = Number.parseFloat(groupRows[0][fieldKey]);
						for (const row of groupRows) {
							const value: number = Number.parseFloat(row[fieldKey]);
							maximum = Math.max(maximum, value);
						}
						computedValue = maximum;
						break;
					}
					case "SUM": {
						// Use Decimal for precision, but follow spec exactly
						let total = new Decimal(0);
						for (const row of groupRows) {
							const value = new Decimal(row[fieldKey]);
							total = total.add(value);
						}
						// Spec: Number(sum.toFixed(2))
						const sum = total.toNumber();
						computedValue = Number(sum.toFixed(2));
						break;
					}
					case "AVG": {
						let total = new Decimal(0);
						for (const row of groupRows) {
							const value = new Decimal(row[fieldKey]);
							total = total.add(value);
						}
						const avg = total.toNumber() / groupRows.length;
						computedValue = Number(avg.toFixed(2));
						break;
					}
					case "COUNT": {
						// Always count unique values
						const set = new Set();
						for (const row of groupRows) {
							set.add(row[fieldKey]);
						}
						computedValue = set.size;
						break;
					}
					default: {
						throw new InsightError(`Invalid APPLY token: ${token}`);
					}
				}

				groupObj[alias] = computedValue;
			}

			results.push(groupObj);
		}

		return results;
	}

	private evaluateOptions(rows: any[], options: any): InsightResult[] {
		const cols: string[] = options.COLUMNS;
		const order = options.ORDER;

		// Keep only COLUMNS we care about
		const result: InsightResult[] = rows.map((row) => {
			const projectedRow: Record<string, any> = {};
			for (const col of cols) {
				// The row may have either dataset fields or applyKeys (apply aliases)
				if (col in row) {
					projectedRow[col] = row[col];
				} else {
					// dataset field ex."sections_avg"
					const rawField = col.split("_")[1];
					projectedRow[col] = row[rawField];
				}
			}
			return projectedRow;
		});

		// Apply ORDER (if present)
		if (order) {
			// Case 1. simple string
			if (typeof order === "string") {
				result.sort((rowA, rowB) => {
					if (rowA[order] < rowB[order]) return -1;
					if (rowA[order] > rowB[order]) return 1;
					return 0;
				});
			}
			// Case 2. sort, obj with dir and key
			else if (typeof order === "object" && Array.isArray(order.keys)) {
				const { dir, keys } = order;
				const factor = dir === "UP" ? 1 : -1;

				result.sort((rowA, rowB) => {
					for (const key of keys) {
						if (rowA[key] < rowB[key]) return -1 * factor;
						if (rowA[key] > rowB[key]) return 1 * factor;
					}
					return 0; // all equal
				});
			}
		}

		return result;
	}

	/**
	 * Evaluates the query tree for one row of the dataset
	 */
	// Here is a internal BUG at Object.entries(node)[0], it will not give you type and children, instead it will give you something like "type", "and"
	private evaluateTree(node: QueryNode, row: any): boolean {
		// empty or null nodes should not happen, but check anyways
		if (!node || typeof node !== "object") {
			throw new InsightError("Invalid query tree node");
		}

		//const [op, val] = Object.entries(node)[0];

		switch (node.type) {
			// ----- Logical operators -----
			case "AND":
				// All child filters must pass
				if (!node.children || node.children.length === 0) {
					throw new InsightError("AND must have non-empty array");
				}
				return node.children.every((child) => this.evaluateTree(child, row));

			case "OR":
				// Any child filter passing is enough
				if (!Array.isArray(node.children) || node.children.length === 0) {
					throw new InsightError("OR must have non-empty array");
				}
				return node.children.some((child) => this.evaluateTree(child, row));

			case "NOT":
				// Negation: invert result of child
				// Another check
				if (!node.children || node.children.length !== 1) {
					throw new InsightError("NOT must have exactly one child");
				}
				return !this.evaluateTree(node.children[0], row);

			// ====  LEAVES  =====
			// ----- Numeric comparisons -----
			case "GT":
			case "LT":
			case "EQ": {
				if (!node.key) throw new InsightError(`${node.type} missing key`);
				const cleanKey = node.key.split("_")[1];
				const cell = row[cleanKey];
				const num = node.value as number;

				if (typeof num !== "number" || !Number.isFinite(num)) {
					throw new InsightError(`${node.type} comparison value must be a finite number`);
				}
				if (typeof cell !== "number") {
					throw new InsightError(`${node.key} is not numeric in dataset`);
				}

				if (node.type === "GT") return cell > num;
				if (node.type === "LT") return cell < num;
				return cell === num; // EQ
			}

			// ----- String comparisons -----
			case "IS": {
				if (!node.key) throw new InsightError("IS missing key");
				const pattern = String(node.value);
				const cleanKey = node.key.split("_")[1];
				const cell = String(row[cleanKey]);

				const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
				return regex.test(cell);
			}

			default:
				throw new InsightError(`Unknown operator: ${node.type}`);
		}
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		const pathDir = path.resolve(process.cwd(), "data");
		let results: InsightDataset[] = [];

		// Find all datasets under data folder.
		let datasets: string[]; // Includes
		try {
			datasets = await fs.readdir(pathDir);
		} catch {
			return [];
		}

		// Go through each dataset.
		for (const dataset of datasets) {
			const datasetPath = path.join(pathDir, dataset);
			const dataset_content = await fs.readFile(datasetPath, "utf8");
			const dataset_parse = JSON.parse(dataset_content) as {
				// Strong declare dataset_parse type as the JS object, to avoid it be regarded as array.
				id: string;
				kind: InsightDatasetKind;
				sections: any[];
			};

			// Calculate numRows of the current dataset.
			let numrows = 0;
			//console.log(dataset_parse);
			if (Array.isArray(dataset_parse.sections)) {
				numrows = dataset_parse.sections.length;
			}

			// Create InsightDataset
			const result: InsightDataset = {
				id: dataset_parse.id,
				kind: dataset_parse.kind,
				numRows: numrows,
			};

			results.push(result);
		}
		return results;
	}
}
