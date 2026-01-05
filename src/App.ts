import { Log } from "@ubccpsc310/project-support";
import Server from "./rest/Server";

Log.info("UBC Insight App Starting!");

(async () => {
	const port = 1414;
	const server = new Server(port);
	await server.start();
})();
