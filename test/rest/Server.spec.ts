import { expect } from "chai";
import request from "supertest";
import Server from "../../src/rest/Server";
import * as fs from "node:fs";

describe("Server Integration Tests", () => {
	const PORT = 1414;
	const URL = `http://localhost:${PORT}`;
	let server: Server;

	before(async () => {
		server = new Server(PORT);
		await server.start();
	});

	after(async () => {
		await server.stop();
	});

	it("GET /datasets should return an array", async () => {
		const res = await request(URL).get("/datasets");
		expect(res.status).to.equal(200);
		expect(res.body).to.be.an("array");
	});

	it("PUT /dataset/:id should add a dataset (User story 1)", async () => {
		const id = "asdfg";
		const zipPath = "test/resources/archives/pair.zip";
		const zip = fs.readFileSync(zipPath);

		const res = await request(URL).put(`/dataset/${id}`).set("Content-Type", "application/octet-stream").send(zip);

		expect(res.status).to.equal(200);
		expect(res.body).to.have.property("result");
		expect(res.body.result).to.deep.equal([id]);
	});

	it("DELETE /dataset/:id should remove the dataset (User story 2)", async () => {
		const id = "asdfg";

		const res = await request(URL).delete(`/dataset/${id}`);

		expect(res.status).to.equal(200);
		expect(res.body).to.have.property("result");
		expect(res.body.result).to.equal(id);
	});

	it("PUT /dataset/:id should return 400 for invalid dataset", async () => {
		const res = await request(URL)
			.put("/dataset/invalidZip")
			.set("Content-Type", "application/octet-stream")
			.send("not a zip");

		expect(res.status).to.equal(400);
		expect(res.body).to.have.property("error");
	});

	it("GET /datasets should list added datasets (User Story 3)", async () => {
		const id = "dataset123";
		const zipPath = "test/resources/archives/pair.zip";
		const zip = fs.readFileSync(zipPath);

		const putRes = await request(URL).put(`/dataset/${id}`).set("Content-Type", "application/octet-stream").send(zip);

		expect(putRes.status).to.equal(200);

		const getRes = await request(URL).get("/datasets");

		expect(getRes.status).to.equal(200);
		expect(getRes.body).to.be.an("array");

		const ids = getRes.body.map((d: any) => d.id);
		expect(ids).to.include(id);
	});

	it("GET /dataset/:id should return insight data (User Story 4)", async () => {
		const id = "courses";
		const zipPath = "test/resources/archives/pair.zip";
		const zip = fs.readFileSync(zipPath);

		// First add the dataset
		const addRes = await request(URL).put(`/dataset/${id}`).set("Content-Type", "application/octet-stream").send(zip);

		expect(addRes.status).to.equal(200);

		// Then request insights
		const res = await request(URL).get(`/dataset/${id}`);

		expect(res.status).to.equal(200);
		expect(res.body).to.be.an("array");
		expect(res.body.length).to.be.greaterThan(0);

		const sample = res.body[0];

		expect(sample).to.have.property("dept");
		expect(sample).to.have.property("avg");
		expect(sample).to.have.property("pass");
		expect(sample).to.have.property("fail");
		expect(sample).to.have.property("year");
	});
});
