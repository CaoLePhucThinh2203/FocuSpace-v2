/**
 * Ngữ cảnh dùng chung của engine Căn phòng: trạng thái, phòng hiện tại, đồ vật đang có trong phòng và các hệ thống.
 * core/roomEngine.ts tạo một đối tượng Engine rồi gắn từng hệ thống (âm thanh, đồ vật, khay, popover, Pomodoro, hẹn giờ ngủ, chuyển phòng);
 * các hệ thống gọi nhau qua đối tượng này lúc chạy (không import vòng).
 */
import type { Telemetry } from "../../areas/garden/telemetry";
import type { PomoConfig, Phase } from "../../areas/study/engine/pomodoro";
import type { Sleep } from "../../areas/bedroom/engine/sleepTimer";
import type { Shelf, Surface } from "../../areas/items-audio/engine/placement";
import type { Emitter } from "../systems/audio/graph";
import type { Sounds } from "../systems/audio/sounds";
import type { SpriteEnv } from "../systems/sprites";
import type { Items } from "../systems/interaction";
import type { Tray } from "../ui/tray";
import type { Popover } from "../ui/popover";
import type { PomodoroUI } from "../ui/pomodoro";
import type { SleepUI } from "../ui/sleep";
import type { RoomNav } from "../ui/roomNav";
import type { RoomId } from "./config";
import type { ItemData, RoomState } from "./state";

/** Đồ vật đang có trong phòng: dữ liệu + nút DOM + canvas hình + nguồn âm (đồ phát âm thanh) */
export interface ItemObj { data: ItemData; el: HTMLButtonElement; ctx: CanvasRenderingContext2D; em: Emitter | null }
/** Vùng bấm cố định của phòng (cửa sổ, lò sưởi, thảm, tai nghe…), toạ độ logic */
export interface FixedSpot { x: number; y: number; w: number; h: number; label: string }
/** Một dòng của bảng âm lượng: đọc / đặt bật tắt và âm lượng của một nguồn */
export interface MixRow { label: string; master?: boolean; get(): [boolean, number]; set(on: boolean, v: number): void }
/** Mọi thứ riêng của một phòng; thêm phòng mới là thêm một mục vào ROOMCFG (core/roomEngine.ts) */
export interface RoomCfg {
  name: string;
  sound: string[];                    // đồ phát âm thanh có trong khay của phòng
  list(): ItemData[]; setList(v: ItemData[]): void;
  surfaces: Surface[]; shelves: Shelf[];
  fixed: Record<string, FixedSpot>;
  drawBack(): void;                   // vẽ lớp tĩnh
  step(frame: number): void;          // một nhịp: lớp hoạt hoạ + ánh sáng
  mixRows(): MixRow[];                // nguồn âm cố định trong bảng âm lượng (đồ vật do ui/tray.ts thêm)
}
export interface Pomo { mode: Phase; done: number; remaining: number; running: boolean; endAt: number; tk?: boolean }

export interface Engine {
  tel: Telemetry;
  state: RoomState;
  ROOM: { cur: RoomId; busy: boolean };
  ROOMCFG: Record<RoomId, RoomCfg>;
  itemsById: Map<string, ItemObj>;
  lampObj: ItemObj | null;
  frame: number;
  S: number;                          // tỷ lệ hiển thị: pixel màn hình / pixel logic
  pomo: Pomo;
  pomoCfg: PomoConfig;
  sleep: Sleep;
  sprite: SpriteEnv;
  /** Lưu state vào LocalStorage sau 250 ms; interaction = tính là một tương tác (FR-TEL-01) */
  save(interaction?: boolean): void;
  /** Vẽ lại lớp tĩnh của phòng hiện tại */
  redrawBg(): void;
  sounds: Sounds;
  items: Items;
  tray: Tray;
  pop: Popover;
  pomoUI: PomodoroUI;
  sleepUI: SleepUI;
  nav: RoomNav;
}
