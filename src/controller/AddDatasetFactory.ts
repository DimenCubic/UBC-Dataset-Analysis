import { InsightDatasetKind, InsightError } from "./IInsightFacade";
import { SectionAddDataset } from "./SectionAddDataset";
import { RoomAddDataset } from "./RoomAddDataset";

export class AddDatasetFactory {
	public static createAddDataset(kind: InsightDatasetKind) {
		switch (kind) {
			case InsightDatasetKind.Sections:
				return new SectionAddDataset();
			case InsightDatasetKind.Rooms:
				return new RoomAddDataset();
			default:
				throw new InsightError("Invalid Dataset Kind!!!");
		}
	}
}
