"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLocation = getLocation;
const http_1 = __importDefault(require("http"));
async function getLocation(address) {
    const URL_encoded_adr = encodeURIComponent(address);
    const url = `http://cs310.students.cs.ubc.ca:11316/api/v1/project_team014/${URL_encoded_adr}`;
    return new Promise((approve, refuse) => {
        http_1.default
            .get(url, (response) => {
            let result = "";
            response.setEncoding("utf8");
            response.on("data", (chunk) => {
                result += chunk;
            });
            response.on("end", () => {
                try {
                    const parsed_result = JSON.parse(result);
                    if (parsed_result.error) {
                        refuse(parsed_result.error);
                    }
                    else {
                        approve({ lat: parsed_result.lat, lon: parsed_result.lon });
                    }
                }
                catch {
                    refuse("Invalid return data from server");
                }
            });
            response.on("error", refuse);
        })
            .on("error", refuse);
    });
}
//# sourceMappingURL=GeoLocation.js.map