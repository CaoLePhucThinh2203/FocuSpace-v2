/** Ghi các kênh thành file WAV PCM 16 bit (trang /dev/audio: tải về nghe bằng tai nghe riêng). */
export function encodeWav(chs: Float32Array[], SR: number): Blob {
  const n = chs[0].length, C = chs.length, buf = new ArrayBuffer(44 + n * C * 2), v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * C * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * C * 2, true); v.setUint16(32, C * 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, n * C * 2, true);
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < C; c++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, chs[c][i])) * 0x7fff, true);
  return new Blob([buf], { type: "audio/wav" });
}
