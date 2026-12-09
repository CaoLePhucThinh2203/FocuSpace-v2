/**
 * Giữ gì trong bộ nhớ (PRD v5.14, v6.16): âm đang dùng ở cả ba phòng + `extra` âm vừa nghe gần nhất (đã dựng xong) để quay lại là phát ngay;
 * các âm khác bỏ đi. Dùng chung cho nhạc Lo-fi và âm nền (sounds.ts).
 */
export function keepSet<K>(inUse: Iterable<K>, recent: readonly K[], cached: (k: K) => boolean, extra = 1): Set<K> {
  const keep = new Set(inUse);
  for (const k of recent) {
    if (extra <= 0) break;
    if (!keep.has(k) && cached(k)) { keep.add(k); extra--; }
  }
  return keep;
}
