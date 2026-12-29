/** Nền thử hình đồ vật dùng chung cho trang dev /dev/sprites và trình vẽ pixel (/dev/pixel, /studio). */
export const BACKGROUNDS: [string, string][] = [
  ["Ô caro (trong suốt)", "repeating-conic-gradient(#3a3330 0 25%, #2a2420 0 50%) 0 0 / 16px 16px"],
  ["Phòng học", "#3a2418"],
  ["Phòng ngủ", "#1f1838"],
  ["Sân vườn", "#3f7a3a"],
  ["Sáng", "#e8e0d0"],
];
/** Nền bàn cờ: chỗ trong suốt của hình */
export const CHECKER = BACKGROUNDS[0][1];
