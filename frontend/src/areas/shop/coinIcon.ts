/** Biểu tượng đồng coin, lưới 10×10 pixel: [màu, đường vẽ]. Dùng chung cho React (CoinPrice) và khay trong Căn phòng (engine không import React). */
export const COIN_PATHS: readonly (readonly [string, string])[] = [
  ["#a8622a", "M3 0h4v1h2v2h1v4H9v2H7v1H3V9H1V7H0V3h1V1h2z"],
  ["#f3a84b", "M3 1h4v1h1v1h1v4H8v1H7v1H3V8H2V7H1V3h1V2h1z"],
  ["#ffe0a0", "M3 1h3v1H3zM2 2h1v1H2zM1 3h1v3H1z"],
  ["#a8622a", "M4 3h2v4H4z"],
];
export const coinSvg = (size: number): string =>
  `<svg viewBox="0 0 10 10" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">${COIN_PATHS.map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("")}</svg>`;
