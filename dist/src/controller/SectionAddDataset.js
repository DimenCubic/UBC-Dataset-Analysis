"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SectionAddDataset = void 0;
const jszip_1 = __importDefault(require("jszip"));
const IInsightFacade_1 = require("./IInsightFacade");
class SectionAddDataset {
    async addDataset(id, content) {
        let zip;
        try {
            const buf = Buffer.from(content, "base64");
            zip = await jszip_1.default.loadAsync(buf, { createFolders: true });
        }
        catch {
            throw new IInsightFacade_1.InsightError("Not a valid base64 zip file");
        }
        const folder = zip.folder("courses");
        if (!folder) {
            throw new IInsightFacade_1.InsightError("No courses folder at this dataset!");
        }
        const sections = [];
        const loads = [];
        folder.forEach((relaPath, file) => {
            if (file.dir)
                return;
            loads.push(file.async("string").then((rawText) => {
                try {
                    const parsed_file = JSON.parse(rawText);
                    let results;
                    const may_result = parsed_file?.result;
                    if (Array.isArray(may_result)) {
                        results = may_result;
                    }
                    else {
                        results = [];
                    }
                    for (const section of results) {
                        if (!this.allCourseFields(section))
                            continue;
                        let year;
                        if (typeof section.Section === "string" && section.Section == "overall") {
                            year = 1900;
                        }
                        else {
                            year = Number(section.Year);
                        }
                        const section_JS = {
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
                        if (allNumsValid)
                            sections.push(section_JS);
                    }
                }
                catch {
                }
            }));
        });
        await Promise.all(loads);
        if (sections.length === 0) {
            throw new IInsightFacade_1.InsightError("No valid sections found");
        }
        return sections;
    }
    allCourseFields(section) {
        const keys = ["id", "Course", "Title", "Professor", "Subject", "Year", "Avg", "Pass", "Fail", "Audit"];
        for (const k of keys) {
            if (!Object.prototype.hasOwnProperty.call(section, k))
                return false;
        }
        return true;
    }
}
exports.SectionAddDataset = SectionAddDataset;
//# sourceMappingURL=SectionAddDataset.js.map