import { COIN_PATHS } from "../coinIcon";

/** Đồng coin kèm số; trình đọc màn hình đọc "150 coin" */
export function CoinPrice({ n, size = 16, className = "" }: { n: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold tabular-nums ${className}`}>
      <svg viewBox="0 0 10 10" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
        {COIN_PATHS.map(([fill, d], i) => <path key={i} fill={fill} d={d} />)}
      </svg>
      {n}<span className="sr-only"> coin</span>
    </span>
  );
}
