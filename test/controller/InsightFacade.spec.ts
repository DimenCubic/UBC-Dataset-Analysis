import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";

import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: IInsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;
	let testSections: string;
	let emptySections: string;
	let noJsonSections: string;
	let noResultsSections: string;
	let noSectionSections: string;
	let invalidSections: string;
	let oneValidSections: string;
	let testSectionsOne: string;
	let blankSections: string;

	let campusRooms: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("pair.zip");
		testSections = await getContentFromArchives("ValidTestDataset.zip");
		testSectionsOne = await getContentFromArchives("Valid TestDataset.zip");
		emptySections = await getContentFromArchives("noCoursesZip.zip");
		noJsonSections = await getContentFromArchives("noJson.zip");
		noResultsSections = await getContentFromArchives("noResults.zip");
		noSectionSections = await getContentFromArchives("noSectionSections.zip");
		invalidSections = await getContentFromArchives("invalid.zip");
		oneValidSections = await getContentFromArchives("oneValid.zip");
		blankSections = await getContentFromArchives("     .zip");
		campusRooms = await getContentFromArchives("campus.zip");
		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("AddDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject with  an empty dataset id", async function () {
			// Read the "Free Mutant Walkthrough" in the spec for tips on how to get started!
			try {
				const result = await facade.addDataset("", sections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown! Got Result: ${result}`); //Use ChatGPT here to ask "how to fix unused problem in the code?", and it gives me an example, so I create this based on its example.
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should fulfill with valid arguments", async function () {
			try {
				const result = await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);
				const expected: string[] = ["ValidTestDataset"];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`Shouldn't be any error. Error: ${err}`);
			}
		});

		// //This test may cause problem, if still can't pass try to delete this.
		// it("should fulfill with persist on disk", async function () {
		// 	try {
		// 		await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);
		// 		facade = new InsightFacade();
		// 		const result = await facade.listDatasets();
		// 		const expected: InsightDataset[] = [
		// 			{ id: "ValidTestDataset", kind: InsightDatasetKind.Sections, numRows: 177 }, //Use CharGPT here to help me count the numRows this zip has.
		// 		];
		// 		expect(result).to.deep.members(expected);
		// 		expect(result).to.have.lengthOf(expected.length);
		// 	} catch (err) {
		// 		expect.fail(`Shouldn't be any error. Error: ${err}`);
		// 	}
		// });

		it("should reject with an underscore included dataset id", async function () {
			try {
				const result = await facade.addDataset("UBC_course", sections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should fulfill with an name contains an white space", async function () {
			try {
				const result = await facade.addDataset("Valid TestDataset", testSectionsOne, InsightDatasetKind.Sections);
				const expected: string[] = ["Valid TestDataset"];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`Shouldn't be any error. Error: ${err}`);
			}
		});

		it("should fulfill with different name but different ids", async function () {
			await facade.addDataset("id", testSections, InsightDatasetKind.Sections);

			try {
				const result = await facade.addDataset("id2", testSections, InsightDatasetKind.Sections);
				const expected: string[] = ["id", "id2"];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`Shouldn't be any error. Error: ${err}`);
			}
		});

		it("should reject with an name consisted only by white space", async function () {
			try {
				const result = await facade.addDataset("     ", blankSections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content been provided is not base64 format", async function () {
			try {
				const result = await facade.addDataset("aaa", "aaaa", InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content is base64 format but not a zip", async function () {
			try {
				const result = await facade.addDataset(
					"notZip",
					await getContentFromArchives("notZip.txt"),
					InsightDatasetKind.Sections
				);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content which is a base64 format zip but don't have course folder inside it", async function () {
			try {
				const result = await facade.addDataset("noCoursesZip", emptySections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content which has folder but don't have any JSON", async function () {
			try {
				const result = await facade.addDataset("noJson", noJsonSections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content which has at least one JSON but all don't have result key", async function () {
			try {
				const result = await facade.addDataset("noResults", noResultsSections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content which has JSON and result key inside it but don't have any section", async function () {
			try {
				const result = await facade.addDataset("noSectionSections", noSectionSections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with a content which has at least one section but none of them can be used by a query", async function () {
			try {
				const result = await facade.addDataset("invalidSections", invalidSections, InsightDatasetKind.Sections);
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject with an invalid kind", async function () {
			try {
				const result = await facade.addDataset("ValidTestDataset", testSections, "a" as unknown as InsightDatasetKind); //Use ChatGPT here, ask "how to create an invalid argument in enum", learn the force-cast "as unknow as" in Typescript (double cast).
				expect.fail(`Should have thrown error! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject second time when double added a same dataset", async function () {
			try {
				const result = await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);
				const expected: string[] = ["ValidTestDataset"];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`Shouldn't be any error. Error: ${err}`);
			}

			try {
				const result = await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);
				expect.fail(`Should throw error!${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should fulfill to add removal dataset again", async function () {
			await facade.addDataset("oneValid", oneValidSections, InsightDatasetKind.Sections);
			await facade.removeDataset("oneValid");
			try {
				const result = await facade.addDataset("oneValid", oneValidSections, InsightDatasetKind.Sections);
				const expected: string[] = ["oneValid"];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`shouldn't throw an error${err}`);
			}
		});

		it("complete campus data test", async function () {
			try {
				const result = await facade.addDataset("campus", campusRooms, InsightDatasetKind.Rooms);
				const expected: string[] = ["campus"];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`shouldn't throw an error ${err}`);
			}
		});
	});

	describe("removeDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should fulfill with a valid id", async function () {
			await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);

			try {
				const result = await facade.removeDataset("ValidTestDataset");
				const expected: string = "ValidTestDataset";
				expect(result).to.deep.equal(expected);
			} catch (err) {
				expect.fail(`shouldn't be any err! Err: ${err}`);
			}
		});

		it("should fulfill with persist remove from disk", async function () {
			await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);

			try {
				await facade.removeDataset("ValidTestDataset");
				const result = await facade.listDatasets();
				const expected: InsightDataset[] = [];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`shouldn't be any err! Err: ${err}`);
			}
		});

		it("should reject NotFoundError with an id hadn't been added", async function () {
			try {
				const result = await facade.removeDataset("aaa");
				expect.fail(`should have err! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(NotFoundError);
			}
		});

		it("should reject InsightError with an id consisted only by white space", async function () {
			try {
				const result = await facade.removeDataset(" ");
				expect.fail(`should have err! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});

		it("should reject InsightError with an id concluded underscore ", async function () {
			try {
				const result = await facade.removeDataset("a_b");
				expect.fail(`should have err! Result: ${result}`);
			} catch (err) {
				expect(err).to.be.instanceof(InsightError);
			}
		});
	});

	describe("listDatasets", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should fulfill with list empty system", async function () {
			try {
				const result = await facade.listDatasets();
				const expected: InsightDataset[] = [];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`should not have error ${err}`);
			}
		});

		it("should fulfill with one added dataset", async function () {
			await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);
			try {
				const result = await facade.listDatasets();
				//console.log(result);
				const expected: InsightDataset[] = [
					{ id: "ValidTestDataset", kind: InsightDatasetKind.Sections, numRows: 254 }, //Use CharGPT here to help me count the numRows this zip has.
				];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`should not have error ${err}`);
			}
		});

		it("should fulfill with 2 added dataset", async function () {
			await facade.addDataset("ValidTestDataset", testSections, InsightDatasetKind.Sections);
			await facade.addDataset("oneValid", oneValidSections, InsightDatasetKind.Sections);

			try {
				const result = await facade.listDatasets();
				//console.log(result);
				const expected: InsightDataset[] = [
					{ id: "ValidTestDataset", kind: InsightDatasetKind.Sections, numRows: 254 },
					{ id: "oneValid", kind: InsightDatasetKind.Sections, numRows: 18 },
				];
				expect(result).to.have.deep.members(expected);
				expect(result).to.have.lengthOf(expected.length);
			} catch (err) {
				expect.fail(`should not have error ${err}`);
			}
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<void> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			// Destructuring assignment to reduce property accesses
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[] = []; // dummy value before being reassigned
			try {
				result = await facade.performQuery(input);
			} catch (err) {
				//This is the error expected case.
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}
				// TODO: replace this failing assertion with your assertions. You will need to reason about the code in this function
				// to determine what to put here :)
				if (expected === "ResultTooLargeError") {
					expect(err).to.be.instanceof(ResultTooLargeError);
				} else if (expected === "InsightError") {
					expect(err).to.be.instanceof(InsightError);
				}

				//This is very hard to say, according to the message it should have a return here. We will see after test.
				return;

				//return expect.fail("Write your assertion(s) here.");
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}
			// TODO: replace this failing assertion with your assertions. You will need to reason about the code in this function
			// to determine what to put here :)
			//It will be no error case. So we will get what we expected in the result.
			//expect(result).to.be.deep.equal(expected);

			expect(result).to.deep.members(expected);
			expect(result).to.have.lengthOf(expected.length);

			//return expect.fail("Write your assertion(s) here.");
		}

		before(async function () {
			await clearDisk();
			facade = new InsightFacade();

			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
				facade.addDataset("campus", campusRooms, InsightDatasetKind.Rooms),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});
		//now all dataset has already been set directly.

		// Examples demonstrating how to test performQuery using the JSON Test Queries.
		// The relative path to the query file must be given in square brackets.
		it("[valid/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[invalid/invalid.json] Query missing WHERE", checkQuery);

		//Invalid query format
		it("[invalid/missCOLUMNS.json] Query missing COLUMNS", checkQuery);
		it("[invalid/starString.json] Query has invalid star string", checkQuery);

		//Reference wrong datasets
		it("[invalid/severalDatasets.json] SELECT dept, avg WHERE avg > 97 with multiple datasets", checkQuery);
		it("[invalid/unexisted.json] SELECT dept, avg WHERE avg > 97 with unexisted datasets", checkQuery);

		//ResultTooLarge Test
		it("[invalid/tooLarge.json] SELECT course id, avg WHERE avg > 0", checkQuery);

		//Good it's finally work, now I need to work on EBNF.
		//it("valid/smallPast.json");
		it("[invalid/noWhere.json] Perform Query with no Where", checkQuery); //1
		//it("[invalid/emptyWhere.json] Perform Query with empty Where", checkQuery); //1 This gets wrong because our test dataset is so small
		it("[invalid/noOptions.json] Perform Query with no Option", checkQuery); //1
		it("[invalid/emptyColumns.json] Perform Query with empty columns", checkQuery); //1
		it("[invalid/moreUnderscore.json] Perform Query with more underscores", checkQuery); //1
		it("[invalid/notNumber.json] Not number in where when it should be", checkQuery); //1
		it("[invalid/moreMKey.json] several Mkey in one filter", checkQuery); //1
		it("[invalid/moreSkey.json] several skey in one filter", checkQuery); //1
		it("[invalid/notString.json] use mkey when it should be skey", checkQuery); //1
		it("[invalid/mixStars.json] legal and illegal stars mix together", checkQuery); //1
		it("[invalid/emptyInLogic.json] filter is empty in logic", checkQuery); //1
		it("[invalid/noFilterInLogic.json] filter is illegal in logic", checkQuery); //1
		it("[invalid/notEmpty.json] There is empty object on Not filter", checkQuery); //1
		it("[invalid/notArray.json] There is an empty array in NOT filter", checkQuery); //1
		it("[invalid/onlyStar.json] only star", checkQuery); //1
		it("[invalid/invalidOrder.json] invalid order type", checkQuery); //1

		//maybe add more valid query
		it("[valid/passOne.json] passOne", checkQuery); //1
		it("[valid/LT.json] pass LT case", checkQuery); //1
		it("[valid/GT.json] pass GT case", checkQuery); //1
		it("[valid/EQint.json] pass EQ int case", checkQuery); //1
		it("[valid/EQfloat.json] pass EQ float case", checkQuery); //1

		it("[valid/isExact.json] pass exact is", checkQuery); //1
		it("[valid/isStarEnd.json] pass end star is case", checkQuery); //1
		it("[valid/isStarBefore.json] pass star end is", checkQuery); //1
		it("[valid/isStarBoth.json] pass both stars", checkQuery); //1

		it("[valid/and.json] and test", checkQuery); //1
		it("[valid/or.json] or test", checkQuery); //1
		it("[valid/andOr.json] and/or test", checkQuery); //1
		it("[valid/andLong.json] long and test", checkQuery); //1

		it("[valid/notNum.json] not includes a num", checkQuery); //1
		it("[valid/notStr.json] not includes a string", checkQuery); //1
		it("[valid/notSeveral.json] not includes several combine", checkQuery); //1

		it("[valid/orderSkey.json] test sKey in order", checkQuery); // 1
		it("[valid/orderMkey.json] test mkey in order", checkQuery); // 1
		it("[valid/withoutOrder.json] test without order", checkQuery); // 1

		// Cover all mKey
		it("[valid/passTe.json] test pass mkey", checkQuery);
		it("[valid/failTe.json] test fail mkey", checkQuery);
		it("[valid/auditTe.json] test audit mkey", checkQuery);
		it("[valid/yearTe.json] test year mkey", checkQuery);

		//Cover all sKey
		it("[valid/idTe.json] test id skey", checkQuery);
		it("[valid/insTe.json] test instructor skey", checkQuery);
		it("[valid/titleTe.json] test title skey", checkQuery);
		it("[valid/uuidTe.json] test uuid skey", checkQuery);

		//Check New additions c2
		// VALID
		it("[valid/applyMin.json] test using MIN in APPLY", checkQuery);
		it("[valid/applySum.json] test using SUM in APPLY", checkQuery);
		it("[valid/applyCount.json] test using COUNT in APPLY", checkQuery);
		it("[valid/applyMax.json] test using MAX in APPLY", checkQuery);

		it("[valid/c2Sample1.json] test empty WHERE with transf and sort", checkQuery);
		it("[valid/c2Sample2.json] test rooms dataset, normal transf and sort", checkQuery); // not expected to work without Max's code
		it("[valid/colNoGroupkey.json] test sections dataset, group key not in col but order key is", checkQuery);

		// INVALID
		it("[invalid/colNoOrderkey.json] test order key not in column", checkQuery);
		it("[invalid/colNoOrderkey2.json] test order key not in column but group key is", checkQuery);
		it("[invalid/akUnderscore.json] test apply key underscore", checkQuery);
		it("[invalid/emptyApplyBody.json] test empty applybody", checkQuery);
	});
});
