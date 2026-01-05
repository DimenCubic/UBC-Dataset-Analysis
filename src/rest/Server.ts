import express, { Request, Response } from "express";
import cors from "cors";
import InsightFacade from "../controller/InsightFacade";

import { InsightDatasetKind, InsightError, NotFoundError } from "../controller/IInsightFacade";

import { Log } from "@ubccpsc310/project-support";

export default class Server {
	public express: express.Application;
	private port: number;
	private insightFacade: InsightFacade;
	private serverInstance: any;

	constructor(port: number) {
		this.port = port;
		this.express = express();
		this.insightFacade = new InsightFacade();

		this.initMidware();
		this.regDatasetRoutes();
	}

	private initMidware() {
		// Allow server to analyze JSON automatically. Basically for query.
		this.express.use(express.json());

		// Allows server to analyze File. For AddDataset.
		// type: type of application.
		// limit: size of the ZIP file.
		this.express.use(express.raw({ type: "application/*", limit: "10mb" }));

		// Allows web located at different location visit our server.
		this.express.use(cors());
	}

	private regDatasetRoutes() {
		// GET
		// req: All the data sent by the Web.
		// res: Response sent back by the server.
		this.express.get("/datasets", async (req: Request, res: Response) => {
			try {
				const result = await this.insightFacade.listDatasets();
				res.status(200).json(result);
			} catch (e) {
				Log.error(`/datasets error: ${e}`);
				res.status(500).json({ error: "Unexpected server error" });
			}
		});

		// PUT
		this.express.put("/dataset/:id", async (req: Request, res: Response): Promise<void> => {
			const id = req.params.id;
			const body = req.body as Buffer; // Due to raw.

			if (!body || !Buffer.isBuffer(body)) {
				res.status(400).json({ error: "No Dataset Content Received!" });
				return;
			}

			const bodyBase64 = body.toString("base64"); // Required by our addDataset interface.
			try {
				const result = await this.insightFacade.addDataset(id, bodyBase64, InsightDatasetKind.Sections);

				res.status(200).json({ result });
			} catch (err) {
				if (err instanceof InsightError) {
					res.status(400).json({ error: err.message });
					return;
				}

				Log.error(`PUT /dataset/${id} error: ${err}`);

				res.status(400).json({ error: "Server addDataset error" });
			}
		});

		// DELETE
		this.express.delete("/dataset/:id", async (req: Request, res: Response): Promise<void> => {
			const id = req.params.id;

			try {
				const result = await this.insightFacade.removeDataset(id);
				res.status(200).json({ result });
			} catch (err) {
				if (err instanceof NotFoundError) {
					res.status(404).json({ error: err.message });
					return;
				}

				if (err instanceof InsightError) {
					res.status(400).json({ error: err.message });
					return;
				}

				Log.error(`DELETE /dataset/${id} error: ${err}`);
				res.status(400).json({ error: "Server DELETE error" });
			}
		});

		// GET
		this.express.get("/dataset/:id", async (req: Request, res: Response): Promise<void> => {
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
				const oriResult = await this.insightFacade.performQuery(query); // Based on the performQuery, standard format.

				const mapped = oriResult.map((row: any) => ({
					dept: row[`${id}_dept`],
					avg: row[`${id}_avg`],
					pass: row[`${id}_pass`],
					fail: row[`${id}_fail`],
					year: row[`${id}_year`],
				}));

				res.status(200).json(mapped);
			} catch (err) {
				if (err instanceof InsightError) {
					res.status(400).json({ error: err.message });
					return;
				}

				Log.error(`GET /dataset/${id} error: ${err}`);
				res.status(400).json({ error: "Server GET Error" });
			}
		});
	}

	public start(): Promise<void> {
		return new Promise((resolve, reject) => {
			this.serverInstance = this.express.listen(this.port, () => {
				Log.info(`Server listening on port ${this.port}`);
				resolve();
			});

			this.serverInstance.on("error", (err: Error) => {
				Log.error(`Server Has Problem to Start: ${err}`);
				reject(err);
			});
		});
	}

	public stop(): Promise<void> {
		return new Promise((resolve, reject) => {
			if (this.serverInstance) {
				this.serverInstance.close((err?: Error) => {
					if (err) {
						reject(err);
					} else {
						resolve();
					}
				});
			} else {
				resolve();
			}
		});
	}
}
