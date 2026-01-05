"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const InsightFacade_1 = __importDefault(require("../controller/InsightFacade"));
const IInsightFacade_1 = require("../controller/IInsightFacade");
const project_support_1 = require("@ubccpsc310/project-support");
class Server {
    express;
    port;
    insightFacade;
    serverInstance;
    constructor(port) {
        this.port = port;
        this.express = (0, express_1.default)();
        this.insightFacade = new InsightFacade_1.default();
        this.initMidware();
        this.regDatasetRoutes();
    }
    initMidware() {
        this.express.use(express_1.default.json());
        this.express.use(express_1.default.raw({ type: "application/*", limit: "10mb" }));
        this.express.use((0, cors_1.default)());
    }
    regDatasetRoutes() {
        this.express.get("/datasets", async (req, res) => {
            try {
                const result = await this.insightFacade.listDatasets();
                res.status(200).json(result);
            }
            catch (e) {
                project_support_1.Log.error(`/datasets error: ${e}`);
                res.status(500).json({ error: "Unexpected server error" });
            }
        });
        this.express.put("/dataset/:id", async (req, res) => {
            const id = req.params.id;
            const body = req.body;
            if (!body || !Buffer.isBuffer(body)) {
                res.status(400).json({ error: "No Dataset Content Received!" });
                return;
            }
            const bodyBase64 = body.toString("base64");
            try {
                const result = await this.insightFacade.addDataset(id, bodyBase64, IInsightFacade_1.InsightDatasetKind.Sections);
                res.status(200).json({ result });
            }
            catch (err) {
                if (err instanceof IInsightFacade_1.InsightError) {
                    res.status(400).json({ error: err.message });
                    return;
                }
                project_support_1.Log.error(`PUT /dataset/${id} error: ${err}`);
                res.status(400).json({ error: "Server addDataset error" });
            }
        });
        this.express.delete("/dataset/:id", async (req, res) => {
            const id = req.params.id;
            try {
                const result = await this.insightFacade.removeDataset(id);
                res.status(200).json({ result });
            }
            catch (err) {
                if (err instanceof IInsightFacade_1.NotFoundError) {
                    res.status(404).json({ error: err.message });
                    return;
                }
                if (err instanceof IInsightFacade_1.InsightError) {
                    res.status(400).json({ error: err.message });
                    return;
                }
                project_support_1.Log.error(`DELETE /dataset/${id} error: ${err}`);
                res.status(400).json({ error: "Server DELETE error" });
            }
        });
        this.express.get("/dataset/:id", async (req, res) => {
            const id = req.params.id;
            const query = {
                WHERE: {
                    AND: [
                        {
                            GT: {
                                [`${id}_year`]: 2000,
                            },
                        },
                        {
                            OR: [
                                { IS: { [`${id}_dept`]: "cpsc" } },
                                { IS: { [`${id}_dept`]: "math" } },
                                { IS: { [`${id}_dept`]: "phys" } },
                                { IS: { [`${id}_dept`]: "stat" } },
                                { IS: { [`${id}_dept`]: "biol" } },
                            ],
                        },
                    ],
                },
                OPTIONS: {
                    COLUMNS: [`${id}_dept`, `${id}_avg`, `${id}_pass`, `${id}_fail`, `${id}_year`],
                },
            };
            try {
                const oriResult = await this.insightFacade.performQuery(query);
                const mapped = oriResult.map((row) => ({
                    dept: row[`${id}_dept`],
                    avg: row[`${id}_avg`],
                    pass: row[`${id}_pass`],
                    fail: row[`${id}_fail`],
                    year: row[`${id}_year`],
                }));
                res.status(200).json(mapped);
            }
            catch (err) {
                if (err instanceof IInsightFacade_1.InsightError) {
                    res.status(400).json({ error: err.message });
                    return;
                }
                project_support_1.Log.error(`GET /dataset/${id} error: ${err}`);
                res.status(400).json({ error: "Server GET Error" });
            }
        });
    }
    start() {
        return new Promise((resolve, reject) => {
            this.serverInstance = this.express.listen(this.port, () => {
                project_support_1.Log.info(`Server listening on port ${this.port}`);
                resolve();
            });
            this.serverInstance.on("error", (err) => {
                project_support_1.Log.error(`Server Has Problem to Start: ${err}`);
                reject(err);
            });
        });
    }
    stop() {
        return new Promise((resolve, reject) => {
            if (this.serverInstance) {
                this.serverInstance.close((err) => {
                    if (err) {
                        reject(err);
                    }
                    else {
                        resolve();
                    }
                });
            }
            else {
                resolve();
            }
        });
    }
}
exports.default = Server;
//# sourceMappingURL=Server.js.map