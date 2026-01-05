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
const chai_1 = require("chai");
const supertest_1 = __importDefault(require("supertest"));
const Server_1 = __importDefault(require("../../src/rest/Server"));
const fs = __importStar(require("node:fs"));
describe("Server Integration Tests", () => {
    const PORT = 1414;
    const URL = `http://localhost:${PORT}`;
    let server;
    before(async () => {
        server = new Server_1.default(PORT);
        await server.start();
    });
    after(async () => {
        await server.stop();
    });
    it("GET /datasets should return an array", async () => {
        const res = await (0, supertest_1.default)(URL).get("/datasets");
        (0, chai_1.expect)(res.status).to.equal(200);
        (0, chai_1.expect)(res.body).to.be.an("array");
    });
    it("PUT /dataset/:id should add a dataset (User story 1)", async () => {
        const id = "asdfg";
        const zipPath = "test/resources/archives/pair.zip";
        const zip = fs.readFileSync(zipPath);
        const res = await (0, supertest_1.default)(URL).put(`/dataset/${id}`).set("Content-Type", "application/octet-stream").send(zip);
        (0, chai_1.expect)(res.status).to.equal(200);
        (0, chai_1.expect)(res.body).to.have.property("result");
        (0, chai_1.expect)(res.body.result).to.deep.equal([id]);
    });
    it("DELETE /dataset/:id should remove the dataset (User story 2)", async () => {
        const id = "asdfg";
        const res = await (0, supertest_1.default)(URL).delete(`/dataset/${id}`);
        (0, chai_1.expect)(res.status).to.equal(200);
        (0, chai_1.expect)(res.body).to.have.property("result");
        (0, chai_1.expect)(res.body.result).to.equal(id);
    });
    it("PUT /dataset/:id should return 400 for invalid dataset", async () => {
        const res = await (0, supertest_1.default)(URL)
            .put("/dataset/invalidZip")
            .set("Content-Type", "application/octet-stream")
            .send("not a zip");
        (0, chai_1.expect)(res.status).to.equal(400);
        (0, chai_1.expect)(res.body).to.have.property("error");
    });
    it("GET /datasets should list added datasets (User Story 3)", async () => {
        const id = "dataset123";
        const zipPath = "test/resources/archives/pair.zip";
        const zip = fs.readFileSync(zipPath);
        const putRes = await (0, supertest_1.default)(URL).put(`/dataset/${id}`).set("Content-Type", "application/octet-stream").send(zip);
        (0, chai_1.expect)(putRes.status).to.equal(200);
        const getRes = await (0, supertest_1.default)(URL).get("/datasets");
        (0, chai_1.expect)(getRes.status).to.equal(200);
        (0, chai_1.expect)(getRes.body).to.be.an("array");
        const ids = getRes.body.map((d) => d.id);
        (0, chai_1.expect)(ids).to.include(id);
    });
    it("GET /dataset/:id should return insight data (User Story 4)", async () => {
        const id = "courses";
        const zipPath = "test/resources/archives/pair.zip";
        const zip = fs.readFileSync(zipPath);
        const addRes = await (0, supertest_1.default)(URL).put(`/dataset/${id}`).set("Content-Type", "application/octet-stream").send(zip);
        (0, chai_1.expect)(addRes.status).to.equal(200);
        const res = await (0, supertest_1.default)(URL).get(`/dataset/${id}`);
        (0, chai_1.expect)(res.status).to.equal(200);
        (0, chai_1.expect)(res.body).to.be.an("array");
        (0, chai_1.expect)(res.body.length).to.be.greaterThan(0);
        const sample = res.body[0];
        (0, chai_1.expect)(sample).to.have.property("dept");
        (0, chai_1.expect)(sample).to.have.property("avg");
        (0, chai_1.expect)(sample).to.have.property("pass");
        (0, chai_1.expect)(sample).to.have.property("fail");
        (0, chai_1.expect)(sample).to.have.property("year");
    });
});
//# sourceMappingURL=Server.spec.js.map