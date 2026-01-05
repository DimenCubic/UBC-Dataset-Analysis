"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddDatasetFactory = void 0;
const IInsightFacade_1 = require("./IInsightFacade");
const SectionAddDataset_1 = require("./SectionAddDataset");
const RoomAddDataset_1 = require("./RoomAddDataset");
class AddDatasetFactory {
    static createAddDataset(kind) {
        switch (kind) {
            case IInsightFacade_1.InsightDatasetKind.Sections:
                return new SectionAddDataset_1.SectionAddDataset();
            case IInsightFacade_1.InsightDatasetKind.Rooms:
                return new RoomAddDataset_1.RoomAddDataset();
            default:
                throw new IInsightFacade_1.InsightError("Invalid Dataset Kind!!!");
        }
    }
}
exports.AddDatasetFactory = AddDatasetFactory;
//# sourceMappingURL=AddDatasetFactory.js.map