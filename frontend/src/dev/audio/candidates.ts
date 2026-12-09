/**
 * Bản ứng viên âm nền đang chờ nghe chọn ở /dev/audio (hiện chưa có bản nào: GĐ2 mỗi âm làm một bản, đưa thẳng vào engine).
 * REFERENCE: số đo bản ghi thật để đối chiếu, hiện dưới tên âm (bản rút gọn; số đầy đủ ở docs/AUDIO-STYLE.md mục 4).
 */
import type { BedSpec } from "../../engine/systems/audio/bed";

export interface Candidate { id: string; label: string; note: string; spec: BedSpec }
/** Số đo bản ghi thật (Wikimedia Commons, giấy phép CC; chỉ đo, không chép vào repo). */
export const REFERENCE: Record<string, string> = {
  rain: "Mưa thật (5 bản ghi tốt): phổ 1,5–3 kHz · giọt nổi 1–20/giây (≥ 10 dB: 0,3–10) · cơn 0,4–2 dB · L/R 0,1–0,97.",
  roof: "Mưa trên mái ngói (thu từ gác): phổ ~1,7 kHz · ~1,5 giọt nổi rõ mỗi giây · L/R ~0,47.",
  storm: "Giông thật: sấm 10–40 giây một tiếng, ì ầm 2–25 giây, năng lượng 20–250 Hz · tia gần có tiếng \"rắc\" sáng ở đầu.",
  fire: "Lửa trại, lò sưởi thật: phổ 0,95–4,8 kHz · tiếng tách 15–20/giây (≥ 10 dB: 3,6–7,5) · lửa bập bùng 0,5–2 dB.",
  sunset: "Sóng biển thật: phổ 850–1400 Hz (bướu 63–250 Hz + xèo 4–16 kHz) · 5,7–11 giây một con sóng, lên xuống 7–14 dB · L/R 0,1–0,6.",
  beach: "Sóng biển thật: phổ 850–1400 Hz · 5,7–11 giây một con sóng, lên xuống 7–14 dB · L/R 0,1–0,6.",
  forest: "Gió qua rừng thật: tiếng lá trội, phổ ~3,4 kHz · cơn gió 10–20 giây, lên xuống ~10 dB (cơn 2 giây: 2,6 dB) · gần như không tiếng gõ.",
  glacier: "Gió nơi trống trải (Abisko, đêm có tuyết): phổ ~460 Hz, tắt nhanh trên 2 kHz · cơn mạnh thì sáng hơn · L/R ~0,2.",
  wind: "Gió ngoài trời (Abisko): phổ ~460 Hz · nghe từ trong phòng đục hơn (kính cửa hút tiếng cao).",
  musicbox: "Hộp nhạc gỗ thật: họa âm bậc 2 kém 3–14 dB · nốt 350–900 Hz ngân 3–4,5 giây, 2 kHz ~1,1 giây · tiếng \"tíc\" của chốt +10–15 dB trên 5 kHz · nhịp lệch ~±10 ms, mỗi vòng nhanh chậm 1–2 %.",
  bell: "Chuông xoay Tây Tạng thật (4,5 inch): ~360 Hz, mode 1 : 2,8 : 5,3 : 8,2 : 11,6 · nốt gốc ngân 25–55 giây, mode cao tắt nhanh hơn · rung rinh 1–3 lần/giây, sâu tới ~6 dB · lúc gõ sáng (~3,6 kHz), 2 giây sau ~0,8 kHz.",
  "lofi:0": "Lo-fi thật (8 bài Purrple Cat, CC BY 4.0): 2,5–3,5 phút · 73–90 BPM, swing 0,5–0,67 · phổ 180–430 Hz, dải 8 kHz kém 25–39 dB · L/R 0,51–0,98 (giữa ~0,76) · kick nén nhạc ~1–2 dB · cao độ chao ~5 cent, 1,5–2,6 lần/giây.",
  "sleep:0": "Như lo-fi thật, thêm tiếng rè đĩa than: 0,4–8 tiếng lách tách mỗi giây, vết bụi lặp mỗi vòng quay (1,8 giây ở 33⅓ vòng/phút).",
};

export function candidates(_SR: number): Record<string, Candidate[]> {
  return {};
}
