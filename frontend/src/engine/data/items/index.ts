import type { ItemArt } from "../types";
import { bigplant } from "./bigplant";
import { books } from "./books";
import { cactus } from "./cactus";
import { candle } from "./candle";
import { cat } from "./cat";
import { catbed } from "./catbed";
import { catsit } from "./catsit";
import { clock } from "./clock";
import { cup } from "./cup";
import { diffuser } from "./diffuser";
import { fan } from "./fan";
import { frame } from "./frame";
import { lamp } from "./lamp";
import { musicbox } from "./musicbox";
import { plant } from "./plant";
import { radio } from "./radio";
import { tv } from "./tv";
import { vinyl } from "./vinyl";

/**
 * Hình 18 đồ vật (docs/ENGINE-REFACTOR.md mục 4). Phần đổi theo giờ / ngẫu nhiên (nhiễu Tivi, cánh quạt, chấm sáng
 * đĩa than, chữ số đồng hồ) vẽ bằng code ở ITEM_FX trong engine/systems/sprites.ts, đè lên khung hình.
 */
export const ITEM_ART: Record<string, ItemArt> = {
  bigplant, books, cactus, candle, cat, catbed, catsit, clock, cup, diffuser, fan, frame, lamp, musicbox, plant, radio, tv, vinyl,
};
