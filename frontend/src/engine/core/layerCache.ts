/**
 * Canvas phụ vẽ lại chỉ khi khoá đổi (docs/ENGINE-REFACTOR.md, Bước 3). Khoá gồm mọi giá trị ảnh hưởng tới hình
 * (vd. vị trí rèm, màu trời); khoá giữ nguyên thì mỗi nhịp chỉ còn drawImage.
 */
type Canvas = Pick<HTMLCanvasElement, "width" | "height" | "getContext">;

export class LayerCache<C extends Canvas = HTMLCanvasElement> {
  readonly canvas: C;
  private key: string | undefined;
  /** Số lần đã vẽ lại (để kiểm thử, đo). */
  redraws = 0;

  constructor(w: number, h: number, make: () => C = () => document.createElement("canvas") as unknown as C) {
    this.canvas = make();
    this.canvas.width = w; this.canvas.height = h;
  }

  /** Trả về canvas; khoá khác lần trước thì xoá và gọi draw trước. */
  get(key: string, draw: (c: CanvasRenderingContext2D) => void): C {
    if (key !== this.key) {
      const c = this.canvas.getContext("2d") as CanvasRenderingContext2D;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.canvas.width, this.canvas.height);
      draw(c);
      this.key = key; this.redraws++;
    }
    return this.canvas;
  }

  /** Buộc vẽ lại ở lần get sau. */
  invalidate(): void { this.key = undefined; }
}
