"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const IInsightFacade_1 = require("../../src/controller/IInsightFacade");
const InsightFacade_1 = __importDefault(require("../../src/controller/InsightFacade"));
const TestUtil_1 = require("../TestUtil");
const chai_1 = require("chai");
const chai_as_promised_1 = __importDefault(require("chai-as-promised"));
(0, chai_1.use)(chai_as_promised_1.default);
describe("InsightFacade", function () {
    let facade;
    let sections;
    let testSections;
    let emptySections;
    let noJsonSections;
    let noResultsSections;
    let noSectionSections;
    let invalidSections;
    let oneValidSections;
    let testSectionsOne;
    let blankSections;
    let campusRooms;
    before(async function () {
        sections = await (0, TestUtil_1.getContentFromArchives)("pair.zip");
        testSections = await (0, TestUtil_1.getContentFromArchives)("ValidTestDataset.zip");
        testSectionsOne = await (0, TestUtil_1.getContentFromArchives)("Valid TestDataset.zip");
        emptySections = await (0, TestUtil_1.getContentFromArchives)("noCoursesZip.zip");
        noJsonSections = await (0, TestUtil_1.getContentFromArchives)("noJson.zip");
        noResultsSections = await (0, TestUtil_1.getContentFromArchives)("noResults.zip");
        noSectionSections = await (0, TestUtil_1.getContentFromArchives)("noSectionSections.zip");
        invalidSections = await (0, TestUtil_1.getContentFromArchives)("invalid.zip");
        oneValidSections = await (0, TestUtil_1.getContentFromArchives)("oneValid.zip");
        blankSections = await (0, TestUtil_1.getContentFromArchives)("     .zip");
        campusRooms = await (0, TestUtil_1.getContentFromArchives)("campus.zip");
        await (0, TestUtil_1.clearDisk)();
    });
    describe("AddDataset", function () {
        beforeEach(async function () {
            await (0, TestUtil_1.clearDisk)();
            facade = new InsightFacade_1.default();
        });
        it("should reject with  an empty dataset id", async function () {
            try {
                const result = await facade.addDataset("", sections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown! Got Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should fulfill with valid arguments", async function () {
            try {
                const result = await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
                const expected = ["ValidTestDataset"];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`Shouldn't be any error. Error: ${err}`);
            }
        });
        it("should reject with an underscore included dataset id", async function () {
            try {
                const result = await facade.addDataset("UBC_course", sections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should fulfill with an name contains an white space", async function () {
            try {
                const result = await facade.addDataset("Valid TestDataset", testSectionsOne, IInsightFacade_1.InsightDatasetKind.Sections);
                const expected = ["Valid TestDataset"];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`Shouldn't be any error. Error: ${err}`);
            }
        });
        it("should fulfill with different name but different ids", async function () {
            await facade.addDataset("id", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
            try {
                const result = await facade.addDataset("id2", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
                const expected = ["id", "id2"];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`Shouldn't be any error. Error: ${err}`);
            }
        });
        it("should reject with an name consisted only by white space", async function () {
            try {
                const result = await facade.addDataset("     ", blankSections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content been provided is not base64 format", async function () {
            try {
                const result = await facade.addDataset("aaa", "aaaa", IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content is base64 format but not a zip", async function () {
            try {
                const result = await facade.addDataset("notZip", await (0, TestUtil_1.getContentFromArchives)("notZip.txt"), IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content which is a base64 format zip but don't have course folder inside it", async function () {
            try {
                const result = await facade.addDataset("noCoursesZip", emptySections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content which has folder but don't have any JSON", async function () {
            try {
                const result = await facade.addDataset("noJson", noJsonSections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content which has at least one JSON but all don't have result key", async function () {
            try {
                const result = await facade.addDataset("noResults", noResultsSections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content which has JSON and result key inside it but don't have any section", async function () {
            try {
                const result = await facade.addDataset("noSectionSections", noSectionSections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with a content which has at least one section but none of them can be used by a query", async function () {
            try {
                const result = await facade.addDataset("invalidSections", invalidSections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject with an invalid kind", async function () {
            try {
                const result = await facade.addDataset("ValidTestDataset", testSections, "a");
                chai_1.expect.fail(`Should have thrown error! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject second time when double added a same dataset", async function () {
            try {
                const result = await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
                const expected = ["ValidTestDataset"];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`Shouldn't be any error. Error: ${err}`);
            }
            try {
                const result = await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
                chai_1.expect.fail(`Should throw error!${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should fulfill to add removal dataset again", async function () {
            await facade.addDataset("oneValid", oneValidSections, IInsightFacade_1.InsightDatasetKind.Sections);
            await facade.removeDataset("oneValid");
            try {
                const result = await facade.addDataset("oneValid", oneValidSections, IInsightFacade_1.InsightDatasetKind.Sections);
                const expected = ["oneValid"];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`shouldn't throw an error${err}`);
            }
        });
        it("complete campus data test", async function () {
            try {
                const result = await facade.addDataset("campus", campusRooms, IInsightFacade_1.InsightDatasetKind.Rooms);
                const expected = ["campus"];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`shouldn't throw an error ${err}`);
            }
        });
    });
    describe("removeDataset", function () {
        beforeEach(async function () {
            await (0, TestUtil_1.clearDisk)();
            facade = new InsightFacade_1.default();
        });
        it("should fulfill with a valid id", async function () {
            await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
            try {
                const result = await facade.removeDataset("ValidTestDataset");
                const expected = "ValidTestDataset";
                (0, chai_1.expect)(result).to.deep.equal(expected);
            }
            catch (err) {
                chai_1.expect.fail(`shouldn't be any err! Err: ${err}`);
            }
        });
        it("should fulfill with persist remove from disk", async function () {
            await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
            try {
                await facade.removeDataset("ValidTestDataset");
                const result = await facade.listDatasets();
                const expected = [];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`shouldn't be any err! Err: ${err}`);
            }
        });
        it("should reject NotFoundError with an id hadn't been added", async function () {
            try {
                const result = await facade.removeDataset("aaa");
                chai_1.expect.fail(`should have err! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.NotFoundError);
            }
        });
        it("should reject InsightError with an id consisted only by white space", async function () {
            try {
                const result = await facade.removeDataset(" ");
                chai_1.expect.fail(`should have err! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
        it("should reject InsightError with an id concluded underscore ", async function () {
            try {
                const result = await facade.removeDataset("a_b");
                chai_1.expect.fail(`should have err! Result: ${result}`);
            }
            catch (err) {
                (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
            }
        });
    });
    describe("listDatasets", function () {
        beforeEach(async function () {
            await (0, TestUtil_1.clearDisk)();
            facade = new InsightFacade_1.default();
        });
        it("should fulfill with list empty system", async function () {
            try {
                const result = await facade.listDatasets();
                const expected = [];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`should not have error ${err}`);
            }
        });
        it("should fulfill with one added dataset", async function () {
            await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
            try {
                const result = await facade.listDatasets();
                const expected = [
                    { id: "ValidTestDataset", kind: IInsightFacade_1.InsightDatasetKind.Sections, numRows: 254 },
                ];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`should not have error ${err}`);
            }
        });
        it("should fulfill with 2 added dataset", async function () {
            await facade.addDataset("ValidTestDataset", testSections, IInsightFacade_1.InsightDatasetKind.Sections);
            await facade.addDataset("oneValid", oneValidSections, IInsightFacade_1.InsightDatasetKind.Sections);
            try {
                const result = await facade.listDatasets();
                const expected = [
                    { id: "ValidTestDataset", kind: IInsightFacade_1.InsightDatasetKind.Sections, numRows: 254 },
                    { id: "oneValid", kind: IInsightFacade_1.InsightDatasetKind.Sections, numRows: 18 },
                ];
                (0, chai_1.expect)(result).to.have.deep.members(expected);
                (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
            }
            catch (err) {
                chai_1.expect.fail(`should not have error ${err}`);
            }
        });
    });
    describe("PerformQuery", function () {
        async function checkQuery() {
            if (!this.test) {
                throw new Error("Invalid call to checkQuery." +
                    "Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
                    "Do not invoke the function directly.");
            }
            const { input, expected, errorExpected } = await (0, TestUtil_1.loadTestQuery)(this.test.title);
            let result = [];
            try {
                result = await facade.performQuery(input);
            }
            catch (err) {
                if (!errorExpected) {
                    chai_1.expect.fail(`performQuery threw unexpected error: ${err}`);
                }
                if (expected === "ResultTooLargeError") {
                    (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.ResultTooLargeError);
                }
                else if (expected === "InsightError") {
                    (0, chai_1.expect)(err).to.be.instanceof(IInsightFacade_1.InsightError);
                }
                return;
            }
            if (errorExpected) {
                chai_1.expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
            }
            (0, chai_1.expect)(result).to.deep.members(expected);
            (0, chai_1.expect)(result).to.have.lengthOf(expected.length);
        }
        before(async function () {
            await (0, TestUtil_1.clearDisk)();
            facade = new InsightFacade_1.default();
            const loadDatasetPromises = [
                facade.addDataset("sections", sections, IInsightFacade_1.InsightDatasetKind.Sections),
                facade.addDataset("campus", campusRooms, IInsightFacade_1.InsightDatasetKind.Rooms),
            ];
            try {
                await Promise.all(loadDatasetPromises);
            }
            catch (err) {
                throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
            }
        });
        after(async function () {
            await (0, TestUtil_1.clearDisk)();
        });
        it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
        it("[invalid/invalid.json] Query missing WHERE", checkQuery);
        it("[invalid/missCOLUMNS.json] Query missing COLUMNS", checkQuery);
        it("[invalid/starString.json] Query has invalid star string", checkQuery);
        it("[invalid/severalDatasets.json] SELECT dept, avg WHERE avg > 97 with multiple datasets", checkQuery);
        it("[invalid/unexisted.json] SELECT dept, avg WHERE avg > 97 with unexisted datasets", checkQuery);
        it("[invalid/tooLarge.json] SELECT course id, avg WHERE avg > 0", checkQuery);
        it("[invalid/noWhere.json] Perform Query with no Where", checkQuery);
        it("[invalid/noOptions.json] Perform Query with no Option", checkQuery);
        it("[invalid/emptyColumns.json] Perform Query with empty columns", checkQuery);
        it("[invalid/moreUnderscore.json] Perform Query with more underscores", checkQuery);
        it("[invalid/notNumber.json] Not number in where when it should be", checkQuery);
        it("[invalid/moreMKey.json] several Mkey in one filter", checkQuery);
        it("[invalid/moreSkey.json] several skey in one filter", checkQuery);
        it("[invalid/notString.json] use mkey when it should be skey", checkQuery);
        it("[invalid/mixStars.json] legal and illegal stars mix together", checkQuery);
        it("[invalid/emptyInLogic.json] filter is empty in logic", checkQuery);
        it("[invalid/noFilterInLogic.json] filter is illegal in logic", checkQuery);
        it("[invalid/notEmpty.json] There is empty object on Not filter", checkQuery);
        it("[invalid/notArray.json] There is an empty array in NOT filter", checkQuery);
        it("[invalid/onlyStar.json] only star", checkQuery);
        it("[invalid/invalidOrder.json] invalid order type", checkQuery);
        it("[valid/passOne.json] passOne", checkQuery);
        it("[valid/LT.json] pass LT case", checkQuery);
        it("[valid/GT.json] pass GT case", checkQuery);
        it("[valid/EQint.json] pass EQ int case", checkQuery);
        it("[valid/EQfloat.json] pass EQ float case", checkQuery);
        it("[valid/isExact.json] pass exact is", checkQuery);
        it("[valid/isStarEnd.json] pass end star is case", checkQuery);
        it("[valid/isStarBefore.json] pass star end is", checkQuery);
        it("[valid/isStarBoth.json] pass both stars", checkQuery);
        it("[valid/and.json] and test", checkQuery);
        it("[valid/or.json] or test", checkQuery);
        it("[valid/andOr.json] and/or test", checkQuery);
        it("[valid/andLong.json] long and test", checkQuery);
        it("[valid/notNum.json] not includes a num", checkQuery);
        it("[valid/notStr.json] not includes a string", checkQuery);
        it("[valid/notSeveral.json] not includes several combine", checkQuery);
        it("[valid/orderSkey.json] test sKey in order", checkQuery);
        it("[valid/orderMkey.json] test mkey in order", checkQuery);
        it("[valid/withoutOrder.json] test without order", checkQuery);
        it("[valid/passTe.json] test pass mkey", checkQuery);
        it("[valid/failTe.json] test fail mkey", checkQuery);
        it("[valid/auditTe.json] test audit mkey", checkQuery);
        it("[valid/yearTe.json] test year mkey", checkQuery);
        it("[valid/idTe.json] test id skey", checkQuery);
        it("[valid/insTe.json] test instructor skey", checkQuery);
        it("[valid/titleTe.json] test title skey", checkQuery);
        it("[valid/uuidTe.json] test uuid skey", checkQuery);
        it("[valid/applyMin.json] test using MIN in APPLY", checkQuery);
        it("[valid/applySum.json] test using SUM in APPLY", checkQuery);
        it("[valid/applyCount.json] test using COUNT in APPLY", checkQuery);
        it("[valid/applyMax.json] test using MAX in APPLY", checkQuery);
        it("[valid/c2Sample1.json] test empty WHERE with transf and sort", checkQuery);
        it("[valid/c2Sample2.json] test rooms dataset, normal transf and sort", checkQuery);
        it("[valid/colNoGroupkey.json] test sections dataset, group key not in col but order key is", checkQuery);
        it("[invalid/colNoOrderkey.json] test order key not in column", checkQuery);
        it("[invalid/colNoOrderkey2.json] test order key not in column but group key is", checkQuery);
        it("[invalid/akUnderscore.json] test apply key underscore", checkQuery);
        it("[invalid/emptyApplyBody.json] test empty applybody", checkQuery);
    });
});
//# sourceMappingURL=InsightFacade.spec.js.map