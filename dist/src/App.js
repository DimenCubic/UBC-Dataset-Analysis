"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const project_support_1 = require("@ubccpsc310/project-support");
const Server_1 = __importDefault(require("./rest/Server"));
project_support_1.Log.info("UBC Insight App Starting!");
(async () => {
    const port = 1414;
    const server = new Server_1.default(port);
    await server.start();
})();
//# sourceMappingURL=App.js.map