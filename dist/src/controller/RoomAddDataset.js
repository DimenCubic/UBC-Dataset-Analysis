"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomAddDataset = void 0;
const jszip_1 = __importDefault(require("jszip"));
const parse5_1 = __importDefault(require("parse5"));
const IInsightFacade_1 = require("./IInsightFacade");
const GeoLocation_1 = require("./GeoLocation");
class RoomAddDataset {
    async addDataset(id, content) {
        let zip;
        try {
            const buf = Buffer.from(content, "base64");
            zip = await jszip_1.default.loadAsync(buf, { createFolders: true });
        }
        catch {
            throw new IInsightFacade_1.InsightError("Not a valid base64 zip file");
        }
        const index_file = zip.file("index.htm");
        if (!index_file)
            throw new IInsightFacade_1.InsightError("index.htm file missing");
        const index_file_str = await index_file.async("string");
        const index_file_tree = parse5_1.default.parse(index_file_str);
        const buildings = this.takeBuildings(index_file_tree);
        const rooms = [];
        for (const building of buildings) {
            try {
                const { lat, lon } = await (0, GeoLocation_1.getLocation)(building.address);
                building.lat = lat;
                building.lon = lon;
            }
            catch (error) {
                console.warn(`Can't get the location for ${building.shortname}`, error);
                continue;
            }
            const buildingFile = zip.file(building.filepath);
            if (!buildingFile)
                continue;
            const buildingFile_str = await buildingFile.async("string");
            const buildingFile_tree = parse5_1.default.parse(buildingFile_str);
            const building_rooms = this.takeRooms(buildingFile_tree, building);
            for (const building_room of building_rooms) {
                rooms.push(building_room);
            }
        }
        if (rooms.length === 0)
            throw new IInsightFacade_1.InsightError("No rooms legal!");
        return rooms;
    }
    takeRooms(root, building) {
        const rooms = [];
        const stack = [root];
        while (stack.length > 0) {
            const node = stack.pop();
            if (!node || !node.childNodes)
                continue;
            if (node.nodeName === "tr") {
                const tds = node.childNodes.filter((n) => n.nodeName === "td");
                if (tds.length >= 5) {
                    const number = this.withdrawText(tds[0]).trim();
                    const seats = Number(this.withdrawText(tds[1]));
                    const furniture = this.withdrawText(tds[2]).trim();
                    const type = this.withdrawText(tds[3]).trim();
                    const href_rough = this.findFirstSymbol(tds[4], "a");
                    let href = "";
                    if (href_rough && href_rough.attrs) {
                        for (const attr of href_rough.attrs) {
                            if (attr.name === "href") {
                                href = attr.value;
                                break;
                            }
                        }
                    }
                    if (!isNaN(seats)) {
                        rooms.push({
                            fullname: building.fullname,
                            shortname: building.shortname,
                            number: number,
                            name: building.shortname + "_" + number,
                            address: building.address,
                            seats,
                            type,
                            furniture,
                            href,
                            lat: building.lat,
                            lon: building.lon,
                        });
                    }
                }
            }
            if (node.childNodes) {
                for (const child of node.childNodes) {
                    stack.push(child);
                }
            }
        }
        return rooms;
    }
    takeBuildings(html_root) {
        const buildings = [];
        const stack = [html_root];
        while (stack.length > 0) {
            const node = stack.pop();
            if (!node || !node.childNodes)
                continue;
            if (node.nodeName === "tr") {
                const tds = [];
                for (let i = 0; i < node.childNodes.length; i++) {
                    const td = node.childNodes[i];
                    if (td.nodeName === "td")
                        tds.push(td);
                }
                if (tds.length >= 2) {
                    const titleNode = tds[2];
                    const pathNode = this.findFirstSymbol(titleNode, "a");
                    const address_rough = this.withdrawText(tds[3]);
                    if (pathNode && pathNode.attrs) {
                        let href = pathNode.attrs.find((key) => key.name === "href")?.value;
                        if (href && !href.endsWith(".htm")) {
                            href += ".htm";
                        }
                        const shortname = this.getShortNameFromHref(href);
                        const fullname = this.withdrawText(pathNode);
                        const address = address_rough.trim();
                        let relaPath = href;
                        relaPath = href.startsWith("./") ? href.slice(2) : href;
                        if (href && shortname && fullname && address) {
                            buildings.push({
                                shortname,
                                fullname,
                                address,
                                filepath: relaPath,
                            });
                        }
                    }
                }
            }
            if (node.childNodes && node.childNodes.length > 0) {
                for (const child of node.childNodes)
                    stack.push(child);
            }
        }
        return buildings;
    }
    getShortNameFromHref(href) {
        if (!href)
            return null;
        const parts = href.split("/");
        const lastPart = parts[parts.length - 1];
        if (!lastPart.endsWith(".htm"))
            return null;
        return lastPart.replace(".htm", "");
    }
    withdrawText(node) {
        let text = "";
        const stack = [node];
        while (stack.length > 0) {
            const node_now = stack.pop();
            if (node_now.nodeName === "#text") {
                text += node_now.value ?? "";
            }
            if (node_now.childNodes && node_now.childNodes.length > 0) {
                for (const child of node_now.childNodes) {
                    stack.push(child);
                }
            }
        }
        return text;
    }
    findFirstSymbol(node, tag) {
        const stack = [node];
        while (stack.length > 0) {
            const node_now = stack.pop();
            if (node_now.nodeName === tag)
                return node_now;
            if (node_now.childNodes && node_now.childNodes.length > 0) {
                for (const child of node_now.childNodes)
                    stack.push(child);
            }
        }
        return null;
    }
}
exports.RoomAddDataset = RoomAddDataset;
//# sourceMappingURL=RoomAddDataset.js.map