"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const IInsightFacade_1 = require("./IInsightFacade");
const decimal_js_1 = __importDefault(require("decimal.js"));
const path = __importStar(require("node:path"));
const node_fs_1 = require("node:fs");
const AddDatasetFactory_1 = require("./AddDatasetFactory");
const sMKEY = /^(?<id>[^_]+)_(avg|pass|fail|audit|year)$/;
const sSKEY = /^(?<id>[^_]+)_(dept|id|instructor|title|uuid)$/;
const rMKEY = /^(?<id>[^_]+)_(lat|lon|seats)$/;
const rSKEY = /^(?<id>[^_]+)_(fullname|shortname|number|name|address|type|furniture|href)$/;
let MKEY = /^$/;
let SKEY = /^$/;
class InsightFacade {
    async addDataset(id, content, kind) {
        if (!this.idValid(id)) {
            throw new IInsightFacade_1.InsightError("Invalid id name warning");
        }
        const dataDir = path.resolve(process.cwd(), "data");
        const filePath = path.join(dataDir, `${id}`);
        let duplicate = false;
        try {
            await node_fs_1.promises.access(filePath);
            duplicate = true;
        }
        catch { }
        if (duplicate)
            throw new IInsightFacade_1.InsightError("Dataset with same id has already existed");
        let dataset_content = [];
        const processor = AddDatasetFactory_1.AddDatasetFactory.createAddDataset(kind);
        dataset_content = await processor.addDataset(id, content);
        await node_fs_1.promises.mkdir(dataDir, { recursive: true });
        await node_fs_1.promises.writeFile(filePath, JSON.stringify({ id, kind, sections: dataset_content }, null, 2), "utf8");
        const datasets = await node_fs_1.promises.readdir(dataDir).catch(() => []);
        const ids = [];
        for (const dataset of datasets) {
            ids.push(dataset);
        }
        return ids;
    }
    idValid(id) {
        let result = true;
        if (id.trim().length == 0)
            result = false;
        if (id.includes("_"))
            result = false;
        return result;
    }
    async removeDataset(id) {
        try {
            if (!this.idValid(id))
                throw new IInsightFacade_1.InsightError("Invalid id");
            const pathDir = path.resolve(process.cwd(), "data");
            const pathDataset = path.join(pathDir, `${id}`);
            try {
                await node_fs_1.promises.access(pathDataset);
            }
            catch {
                throw new IInsightFacade_1.NotFoundError("Dataset with id asked doesn't exist");
            }
            await node_fs_1.promises.unlink(pathDataset);
            return id;
        }
        catch (err) {
            if (err instanceof IInsightFacade_1.InsightError || err instanceof IInsightFacade_1.NotFoundError)
                throw err;
            throw new IInsightFacade_1.InsightError("Failed to remove dataset");
        }
    }
    async performQuery(query) {
        const q = query;
        let workingDataset_id = null;
        if (q.WHERE && typeof q.WHERE === "object") {
            const traverse = (filter) => {
                const entries = Object.entries(filter);
                if (entries.length === 0)
                    return;
                const [op, val] = entries[0];
                if (op === "AND" || op === "OR") {
                    for (const sub of val)
                        traverse(sub);
                }
                else if (op === "NOT") {
                    traverse(val);
                }
                else if (op === "GT" || op === "LT" || op === "EQ" || op === "IS") {
                    const key = Object.keys(val)[0];
                    const name = key.match(/^([^_]+)_/);
                    if (name)
                        workingDataset_id = name[1];
                }
            };
            traverse(q.WHERE);
        }
        if (!workingDataset_id) {
            if (q.TRANSFORMATIONS) {
                const firstGroupKey = q.TRANSFORMATIONS.GROUP?.[0];
                if (firstGroupKey) {
                    const match = firstGroupKey.match(/^([^_]+)_/);
                    if (match)
                        workingDataset_id = match[1];
                }
                else if (q.TRANSFORMATIONS.APPLY?.length > 0) {
                    const firstApply = q.TRANSFORMATIONS.APPLY[0];
                    const [[, applyBody]] = Object.entries(firstApply);
                    const [[, key]] = Object.entries(applyBody);
                    const match = key.match(/^([^_]+)_/);
                    if (match)
                        workingDataset_id = match[1];
                }
            }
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
        const dataDir = path.resolve(process.cwd(), "data");
        const existingFiles = await node_fs_1.promises.readdir(dataDir).catch(() => []);
        if (workingDataset_id) {
            for (const file of existingFiles) {
                try {
                    const data = await node_fs_1.promises.readFile(path.join(dataDir, file), "utf8");
                    const parsed = JSON.parse(data);
                    if (parsed.id === workingDataset_id ||
                        (workingDataset_id?.includes("sections") && parsed.kind === "sections") ||
                        (workingDataset_id?.includes("rooms") && parsed.kind === "rooms")) {
                        workingDataset_id = parsed.id;
                        break;
                    }
                }
                catch {
                    continue;
                }
            }
        }
        const filePath = path.join(dataDir, `${workingDataset_id}`);
        let datasetKind;
        let datasetRows;
        try {
            const dataset = await node_fs_1.promises.readFile(filePath, "utf8");
            const parsed = JSON.parse(dataset);
            datasetKind = parsed.kind;
            datasetRows = parsed.sections;
        }
        catch {
            throw new IInsightFacade_1.InsightError("The dataset doesn't exist.");
        }
        if (datasetKind === IInsightFacade_1.InsightDatasetKind.Sections) {
            MKEY = sMKEY;
            SKEY = sSKEY;
        }
        else if (datasetKind === IInsightFacade_1.InsightDatasetKind.Rooms) {
            MKEY = rMKEY;
            SKEY = rSKEY;
        }
        else {
            throw new IInsightFacade_1.InsightError(`Unsupported dataset kind: ${datasetKind}`);
        }
        this.validateQuery(query);
        const tree = this.buildQueryTree(q.WHERE);
        let whereFilteredRows;
        if (tree === null) {
            whereFilteredRows = datasetRows;
        }
        else {
            whereFilteredRows = datasetRows.filter((row) => this.evaluateTree(tree, row));
        }
        let transformed;
        if (q.TRANSFORMATIONS) {
            transformed = this.evaluateTransformations(whereFilteredRows, q.TRANSFORMATIONS);
        }
        else {
            transformed = whereFilteredRows;
        }
        const finalResults = this.evaluateOptions(transformed, q.OPTIONS);
        if (finalResults.length > 5000) {
            throw new IInsightFacade_1.ResultTooLargeError("Result too large (exceeds 5000 rows).");
        }
        return finalResults;
    }
    validateQuery(query) {
        if (!this.isObject(query)) {
            throw new IInsightFacade_1.InsightError("Query must be a non-null object");
        }
        const q = query;
        for (const k of Object.keys(q)) {
            if (!["WHERE", "OPTIONS", "TRANSFORMATIONS"].includes(k)) {
                throw new IInsightFacade_1.InsightError(`Unknown top-level key: ${k}`);
            }
        }
        const WHERE = q.WHERE;
        if (!WHERE) {
            throw new IInsightFacade_1.InsightError("Query missing WHERE");
        }
        if (Object.keys(WHERE).length === 0) {
        }
        else {
            if (Object.keys(WHERE).length > 1) {
                throw new IInsightFacade_1.InsightError("WHERE can contain at most one filter");
            }
            this.validateFilter(WHERE);
        }
        let groupKeys = new Set();
        let applyKeys = new Set();
        let TRANSFORMATIONS = q.TRANSFORMATIONS;
        if (TRANSFORMATIONS) {
            const { groupKeys: gk, applyKeys: ak } = this.validateTransformations(TRANSFORMATIONS);
            groupKeys = gk;
            applyKeys = ak;
        }
        const OPTIONS = q.OPTIONS;
        if (!OPTIONS) {
            throw new IInsightFacade_1.InsightError("Query missing OPTIONS");
        }
        this.validateOptions(OPTIONS, groupKeys, applyKeys);
        this.validateSingleDataset(WHERE, OPTIONS, TRANSFORMATIONS);
    }
    isObject(value) {
        return typeof value === "object" && value !== null;
    }
    validateFilter(filter) {
        if (!this.isObject(filter)) {
            throw new IInsightFacade_1.InsightError("FILTER must be an object");
        }
        const entries = Object.entries(filter);
        if (entries.length !== 1) {
            throw new IInsightFacade_1.InsightError("FILTER must have exactly one key");
        }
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
                throw new IInsightFacade_1.InsightError(`Invalid filter operator: ${op}`);
        }
    }
    validateLogic(op, arr) {
        if (!Array.isArray(arr) || arr.length === 0) {
            throw new IInsightFacade_1.InsightError(`${op} must be a non-empty array`);
        }
        for (const sub of arr) {
            this.validateFilter(sub);
        }
    }
    validateNot(val) {
        if (!this.isObject(val)) {
            throw new IInsightFacade_1.InsightError("NOT must wrap exactly one FILTER and it must be valid object");
        }
        this.validateFilter(val);
    }
    validateMComparison(op, obj) {
        if (!this.isObject(obj)) {
            throw new IInsightFacade_1.InsightError(`${op} must be an object`);
        }
        const entries = Object.entries(obj);
        if (entries.length !== 1) {
            throw new IInsightFacade_1.InsightError(`${op} must have exactly one mkey`);
        }
        const [key, num] = entries[0];
        if (!MKEY.test(key)) {
            throw new IInsightFacade_1.InsightError(`${op} Invalid mkey`);
        }
        if (typeof num !== "number" || !Number.isFinite(num)) {
            throw new IInsightFacade_1.InsightError(`${op} value must be a finite number`);
        }
    }
    validateSComparison(obj) {
        if (!this.isObject(obj)) {
            throw new IInsightFacade_1.InsightError("IS must be an object");
        }
        const entries = Object.entries(obj);
        if (entries.length !== 1) {
            throw new IInsightFacade_1.InsightError("IS must have exactly one skey");
        }
        const [key, str] = entries[0];
        if (!SKEY.test(key)) {
            throw new IInsightFacade_1.InsightError("Invalid skey in IS comparison");
        }
        if (typeof str !== "string") {
            throw new IInsightFacade_1.InsightError("IS value must be a string");
        }
        this.validateWildcards(str);
    }
    validateWildcards(str) {
        if (str === "*")
            return;
        const trimmed = str.replace(/^\*/, "").replace(/\*$/, "");
        if (trimmed.includes("*")) {
            throw new IInsightFacade_1.InsightError("Asterisks (*) only allowed at start or end");
        }
    }
    validateTransformations(tnsf) {
        if (tnsf === undefined || tnsf === null) {
            return { groupKeys: new Set(), applyKeys: new Set() };
        }
        if (!this.isObject(tnsf)) {
            throw new IInsightFacade_1.InsightError("TRANSFORMATIONS must be an object");
        }
        const GROUP = tnsf.GROUP;
        const APPLY = tnsf.APPLY;
        if (!("GROUP" in tnsf) || !("APPLY" in tnsf)) {
            throw new IInsightFacade_1.InsightError("Both GROUP and APPLY must be found in TRANSFORMATIONS");
        }
        if (!Array.isArray(GROUP) || !Array.isArray(APPLY)) {
            throw new IInsightFacade_1.InsightError("'GROUP' and 'APPLY' must be arrays");
        }
        const groupKeys = new Set();
        if (GROUP.length === 0) {
            throw new IInsightFacade_1.InsightError("GROUP must be non-empty");
        }
        for (const groupKey of GROUP) {
            if (!MKEY.test(groupKey) && !SKEY.test(groupKey)) {
                throw new IInsightFacade_1.InsightError(`Invalid GROUP key: ${groupKey}`);
            }
            groupKeys.add(groupKey);
        }
        const applyKeys = new Set();
        if (APPLY.length === 0) {
            throw new IInsightFacade_1.InsightError("APPLY must be non-empty");
        }
        for (const rule of APPLY) {
            if (!this.isObject(rule)) {
                throw new IInsightFacade_1.InsightError(`applyRule ${rule} must be an object`);
            }
            const [[alias, applyBody]] = Object.entries(rule);
            if (applyKeys.has(alias)) {
                throw new IInsightFacade_1.InsightError(`Duplicate applyKey: ${alias}`);
            }
            if (alias.includes("_")) {
                throw new IInsightFacade_1.InsightError("Cannot have underscore in applyKey");
            }
            applyKeys.add(alias);
            if (!this.isObject(applyBody)) {
                throw new IInsightFacade_1.InsightError(`applyBody ${applyBody} must be an object`);
            }
            if (Object.entries(applyBody).length !== 1) {
                throw new IInsightFacade_1.InsightError(`Apply body should only have 1 key, has 2`);
            }
            const [[token, key]] = Object.entries(applyBody);
            const validTokens = ["MAX", "MIN", "AVG", "COUNT", "SUM"];
            if (!validTokens.includes(token)) {
                throw new IInsightFacade_1.InsightError(`Invalid APPLY token: ${token}`);
            }
            if (!MKEY.test(key) && !SKEY.test(key)) {
                throw new IInsightFacade_1.InsightError(`Invalid key in ${token}: ${key}`);
            }
            const isNumericToken = ["MAX", "MIN", "AVG", "SUM"].includes(token);
            const isNumericKey = MKEY.test(key);
            if (isNumericToken && !isNumericKey) {
                throw new IInsightFacade_1.InsightError(`${token} may only be applied to numeric keys`);
            }
        }
        return { groupKeys, applyKeys };
    }
    validateOptions(opts, groupKeys, applyKeys) {
        if (!this.isObject(opts)) {
            throw new IInsightFacade_1.InsightError("OPTIONS must be an object");
        }
        if (!("COLUMNS" in opts)) {
            throw new IInsightFacade_1.InsightError("Query missing COLUMNS");
        }
        const columns = opts.COLUMNS;
        if (!Array.isArray(columns) || columns.length === 0) {
            throw new IInsightFacade_1.InsightError("COLUMNS must be a non-empty array");
        }
        for (const col of columns) {
            if (typeof col !== "string") {
                throw new IInsightFacade_1.InsightError("COLUMNS entries must be strings");
            }
            if (!MKEY.test(col) && !SKEY.test(col) && !applyKeys.has(col)) {
                throw new IInsightFacade_1.InsightError("Invalid key in COLUMNS");
            }
        }
        if (applyKeys.size > 0 && groupKeys.size > 0) {
            for (const col of columns) {
                if (!groupKeys.has(col) && !applyKeys.has(col)) {
                    throw new IInsightFacade_1.InsightError(`Each COLUMNS key must appear in GROUP or APPLY: ${col}`);
                }
            }
        }
        if ("ORDER" in opts) {
            const order = opts.ORDER;
            if (typeof order === "string") {
                if (!columns.includes(order)) {
                    throw new IInsightFacade_1.InsightError("ORDER key must appear in COLUMNS");
                }
                if (!MKEY.test(order) && !SKEY.test(order) && !applyKeys.has(order)) {
                    throw new IInsightFacade_1.InsightError("Invalid ORDER key");
                }
                return;
            }
            if (this.isObject(order)) {
                if (!("dir" in order) || !("keys" in order)) {
                    throw new IInsightFacade_1.InsightError("Invalid ORDER token(s) (must be 'dir' and 'keys'");
                }
                const { dir, keys } = order;
                if (!dir || !keys) {
                    throw new IInsightFacade_1.InsightError("ORDER object must contain 'dir' and 'keys'");
                }
                if (!["UP", "DOWN"].includes(dir)) {
                    throw new IInsightFacade_1.InsightError("ORDER 'dir' must be either 'UP' or 'DOWN'");
                }
                if (!Array.isArray(keys) || keys.length === 0) {
                    throw new IInsightFacade_1.InsightError("ORDER 'keys' must be a non-empty array");
                }
                for (const key of keys) {
                    if (typeof key !== "string") {
                        throw new IInsightFacade_1.InsightError("Each SORT key must be a string");
                    }
                    if (!columns.includes(key)) {
                        throw new IInsightFacade_1.InsightError("All SORT keys must appear in COLUMNS");
                    }
                    if (!MKEY.test(key) && !SKEY.test(key) && !applyKeys.has(key)) {
                        throw new IInsightFacade_1.InsightError(`Invalid SORT key: ${key}`);
                    }
                }
                return;
            }
            throw new IInsightFacade_1.InsightError("ORDER must be either a string or an object with 'dir' and 'keys'");
        }
    }
    validateSingleDataset(where, options, tnsf) {
        const datasetIds = new Set();
        const addKey = (key) => {
            if (key.includes("_")) {
                const parts = key.split("_");
                if (parts.length === 2) {
                    const [id] = parts;
                    datasetIds.add(id);
                }
            }
        };
        const traverse = (filter) => {
            const entries = Object.entries(filter);
            if (entries.length === 0)
                return;
            const [op, val] = entries[0];
            if (op === "AND" || op === "OR") {
                for (const sub of val)
                    traverse(sub);
            }
            else if (op === "NOT") {
                traverse(val);
            }
            else if (op === "GT" || op === "LT" || op === "EQ" || op === "IS") {
                const key = Object.keys(val)[0];
                addKey(key);
            }
        };
        traverse(where);
        options.COLUMNS.forEach(addKey);
        const ORDER = options.ORDER;
        if (ORDER) {
            if (typeof ORDER === "string") {
                addKey(ORDER);
            }
            else {
                ORDER.keys.forEach(addKey);
            }
        }
        if (tnsf) {
            tnsf.GROUP.forEach(addKey);
            const APPLY = tnsf.APPLY;
            for (const rule of APPLY) {
                const [[, applyBody]] = Object.entries(rule);
                const [[, key]] = Object.entries(applyBody);
                addKey(key);
            }
        }
        if (datasetIds.size !== 1) {
            throw new IInsightFacade_1.InsightError("Query must reference exactly one dataset");
        }
    }
    buildQueryTree(filter) {
        if (!filter || Object.keys(filter).length === 0) {
            return null;
        }
        const entries = Object.entries(filter);
        if (entries.length !== 1) {
            throw new IInsightFacade_1.InsightError("FILTER must have exactly one key");
        }
        const [op, val] = entries[0];
        switch (op) {
            case "AND":
            case "OR":
                if (!Array.isArray(val) || val.length === 0) {
                    throw new IInsightFacade_1.InsightError(`${op} must be a non-empty array`);
                }
                return {
                    type: op,
                    children: val.map((sub) => this.buildQueryTree(sub)),
                };
            case "NOT":
                if (typeof val !== "object" || val === null) {
                    throw new IInsightFacade_1.InsightError("NOT must wrap a valid filter");
                }
                return {
                    type: "NOT",
                    children: [this.buildQueryTree(val)],
                };
            case "GT":
            case "LT":
            case "EQ":
                return this.buildNumNode(op, val);
            case "IS":
                return this.buildStrNode(val);
            default:
                throw new IInsightFacade_1.InsightError(`Invalid operator: ${op}`);
        }
    }
    buildNumNode(op, obj) {
        const entries = Object.entries(obj);
        if (entries.length !== 1) {
            throw new IInsightFacade_1.InsightError(`${op} must have exactly one key`);
        }
        const [key, num] = entries[0];
        if (typeof num !== "number") {
            throw new IInsightFacade_1.InsightError(`${op} value must be a number`);
        }
        return { type: op, key, value: num };
    }
    buildStrNode(obj) {
        const entries = Object.entries(obj);
        if (entries.length !== 1) {
            throw new IInsightFacade_1.InsightError(`IS must have exactly one key`);
        }
        const [key, str] = entries[0];
        if (typeof str !== "string") {
            throw new IInsightFacade_1.InsightError(`IS value must be a string`);
        }
        return { type: "IS", key, value: str };
    }
    evaluateTransformations(rows, tnsf) {
        const GROUP = tnsf.GROUP;
        const APPLY = tnsf.APPLY;
        const groups = new Map();
        for (const row of rows) {
            const keyValues = GROUP.map((groupKey) => row[groupKey.split("_")[1]]);
            const compositeKey = JSON.stringify(keyValues);
            if (!groups.has(compositeKey)) {
                groups.set(compositeKey, []);
            }
            groups.get(compositeKey).push(row);
        }
        const results = [];
        for (const [compositeKey, groupRows] of groups.entries()) {
            const groupObj = {};
            const groupValues = JSON.parse(compositeKey);
            GROUP.forEach((groupKey, index) => {
                groupObj[groupKey] = groupValues[index];
            });
            for (const applyRule of APPLY) {
                const [[alias, applyBody]] = Object.entries(applyRule);
                const [[token, key]] = Object.entries(applyBody);
                const fieldKey = key.split("_")[1];
                let computedValue;
                switch (token) {
                    case "MIN": {
                        let minimum = Number.parseFloat(groupRows[0][fieldKey]);
                        for (const row of groupRows) {
                            const value = Number.parseFloat(row[fieldKey]);
                            minimum = Math.min(minimum, value);
                        }
                        computedValue = minimum;
                        break;
                    }
                    case "MAX": {
                        let maximum = Number.parseFloat(groupRows[0][fieldKey]);
                        for (const row of groupRows) {
                            const value = Number.parseFloat(row[fieldKey]);
                            maximum = Math.max(maximum, value);
                        }
                        computedValue = maximum;
                        break;
                    }
                    case "SUM": {
                        let total = new decimal_js_1.default(0);
                        for (const row of groupRows) {
                            const value = new decimal_js_1.default(row[fieldKey]);
                            total = total.add(value);
                        }
                        const sum = total.toNumber();
                        computedValue = Number(sum.toFixed(2));
                        break;
                    }
                    case "AVG": {
                        let total = new decimal_js_1.default(0);
                        for (const row of groupRows) {
                            const value = new decimal_js_1.default(row[fieldKey]);
                            total = total.add(value);
                        }
                        const avg = total.toNumber() / groupRows.length;
                        computedValue = Number(avg.toFixed(2));
                        break;
                    }
                    case "COUNT": {
                        const set = new Set();
                        for (const row of groupRows) {
                            set.add(row[fieldKey]);
                        }
                        computedValue = set.size;
                        break;
                    }
                    default: {
                        throw new IInsightFacade_1.InsightError(`Invalid APPLY token: ${token}`);
                    }
                }
                groupObj[alias] = computedValue;
            }
            results.push(groupObj);
        }
        return results;
    }
    evaluateOptions(rows, options) {
        const cols = options.COLUMNS;
        const order = options.ORDER;
        const result = rows.map((row) => {
            const projectedRow = {};
            for (const col of cols) {
                if (col in row) {
                    projectedRow[col] = row[col];
                }
                else {
                    const rawField = col.split("_")[1];
                    projectedRow[col] = row[rawField];
                }
            }
            return projectedRow;
        });
        if (order) {
            if (typeof order === "string") {
                result.sort((rowA, rowB) => {
                    if (rowA[order] < rowB[order])
                        return -1;
                    if (rowA[order] > rowB[order])
                        return 1;
                    return 0;
                });
            }
            else if (typeof order === "object" && Array.isArray(order.keys)) {
                const { dir, keys } = order;
                const factor = dir === "UP" ? 1 : -1;
                result.sort((rowA, rowB) => {
                    for (const key of keys) {
                        if (rowA[key] < rowB[key])
                            return -1 * factor;
                        if (rowA[key] > rowB[key])
                            return 1 * factor;
                    }
                    return 0;
                });
            }
        }
        return result;
    }
    evaluateTree(node, row) {
        if (!node || typeof node !== "object") {
            throw new IInsightFacade_1.InsightError("Invalid query tree node");
        }
        switch (node.type) {
            case "AND":
                if (!node.children || node.children.length === 0) {
                    throw new IInsightFacade_1.InsightError("AND must have non-empty array");
                }
                return node.children.every((child) => this.evaluateTree(child, row));
            case "OR":
                if (!Array.isArray(node.children) || node.children.length === 0) {
                    throw new IInsightFacade_1.InsightError("OR must have non-empty array");
                }
                return node.children.some((child) => this.evaluateTree(child, row));
            case "NOT":
                if (!node.children || node.children.length !== 1) {
                    throw new IInsightFacade_1.InsightError("NOT must have exactly one child");
                }
                return !this.evaluateTree(node.children[0], row);
            case "GT":
            case "LT":
            case "EQ": {
                if (!node.key)
                    throw new IInsightFacade_1.InsightError(`${node.type} missing key`);
                const cleanKey = node.key.split("_")[1];
                const cell = row[cleanKey];
                const num = node.value;
                if (typeof num !== "number" || !Number.isFinite(num)) {
                    throw new IInsightFacade_1.InsightError(`${node.type} comparison value must be a finite number`);
                }
                if (typeof cell !== "number") {
                    throw new IInsightFacade_1.InsightError(`${node.key} is not numeric in dataset`);
                }
                if (node.type === "GT")
                    return cell > num;
                if (node.type === "LT")
                    return cell < num;
                return cell === num;
            }
            case "IS": {
                if (!node.key)
                    throw new IInsightFacade_1.InsightError("IS missing key");
                const pattern = String(node.value);
                const cleanKey = node.key.split("_")[1];
                const cell = String(row[cleanKey]);
                const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
                return regex.test(cell);
            }
            default:
                throw new IInsightFacade_1.InsightError(`Unknown operator: ${node.type}`);
        }
    }
    async listDatasets() {
        const pathDir = path.resolve(process.cwd(), "data");
        let results = [];
        let datasets;
        try {
            datasets = await node_fs_1.promises.readdir(pathDir);
        }
        catch {
            return [];
        }
        for (const dataset of datasets) {
            const datasetPath = path.join(pathDir, dataset);
            const dataset_content = await node_fs_1.promises.readFile(datasetPath, "utf8");
            const dataset_parse = JSON.parse(dataset_content);
            let numrows = 0;
            if (Array.isArray(dataset_parse.sections)) {
                numrows = dataset_parse.sections.length;
            }
            const result = {
                id: dataset_parse.id,
                kind: dataset_parse.kind,
                numRows: numrows,
            };
            results.push(result);
        }
        return results;
    }
}
exports.default = InsightFacade;
//# sourceMappingURL=InsightFacade.js.map