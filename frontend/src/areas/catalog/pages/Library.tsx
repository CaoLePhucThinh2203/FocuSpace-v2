import { Suspense, lazy, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
// shared khai báo "sideEffects": false nên bản build chỉ lấy phần catalog, không kéo theo Zod + roomState (Lighthouse)
import { GROUP_LABEL, type ItemGroup } from "@focuspace/shared";
import { api, errorMessage } from "../../../lib/api";
import { useAuth } from "../../../store/auth";
import { CoinPrice } from "../../shop/components/CoinPrice";
import { fetchWallet, type Wallet } from "../../shop/wallet";
import { useTitle } from "../../../lib/useTitle";

interface Item { code: string; name: string; description: string | null; group: ItemGroup; width: number; height: number; rooms: string[]; price: number }
interface Scene { code: string; name: string; description: string; isDefault: boolean }
const ROOM_LABEL: Record<string, string> = { study: "Phòng học", bed: "Phòng ngủ" };
// Cửa hàng vẽ đồ bằng hàm của engine nên tách riêng: mở thẻ Đồ vật, Khung cảnh thì không phải tải
const Shop = lazy(() => import("../../shop/components/Shop"));
const TABS = { items: "Đồ vật", scenes: "Khung cảnh", shop: "Cửa hàng" };
type Tab = keyof typeof TABS;
type Load<T> = { state: "loading" } | { state: "error" } | { state: "ok"; data: T };

/** Thư viện đồ vật & khung cảnh — trang động đọc CSDL (UC.07, FR-LIB-01→06), kèm thẻ Cửa hàng coin (UC.13). */
export default function Library() {
  useTitle("Thư viện đồ vật và khung cảnh — FocuSpace", "Danh mục 18 đồ vật và 5 khung cảnh của FocuSpace, lọc theo phòng và nhóm âm thanh.");
  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab") ?? "";
  const tab: Tab = tabParam === "scenes" || tabParam === "shop" ? tabParam : "items";
  const room = params.get("room") ?? "";
  const group = params.get("group") ?? "";
  const [items, setItems] = useState<Load<Item[]>>({ state: "loading" });
  const [scenes, setScenes] = useState<Load<Scene[]>>({ state: "loading" });
  const [retry, setRetry] = useState(0);
  const { user, ready } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletError, setWalletError] = useState("");

  useEffect(() => {
    setWallet(null);
    setWalletError("");
    if (user) fetchWallet().then(setWallet, (e) => setWalletError(errorMessage(e)));
  }, [user]);

  useEffect(() => {
    if (tab !== "items") return;
    setItems({ state: "loading" });
    const q = new URLSearchParams();
    if (room) q.set("room", room);
    if (group) q.set("group", group);
    api<{ items: Item[] }>(`/catalog/items${q.size ? "?" + q : ""}`)
      .then((r) => setItems({ state: "ok", data: r.items }))
      .catch(() => setItems({ state: "error" }));
  }, [tab, room, group, retry]);

  useEffect(() => {
    if (tab !== "scenes") return;
    setScenes({ state: "loading" });
    api<{ scenes: Scene[] }>("/catalog/scenes")
      .then((r) => setScenes({ state: "ok", data: r.scenes }))
      .catch(() => setScenes({ state: "error" }));
  }, [tab, retry]);

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    p.delete("item");   // món đang xem ở Cửa hàng
    setParams(p, { replace: true });
  };
  const seg = (k: string, cur: string, opts: [string, string][]) => (
    <div className="flex flex-wrap gap-2" role="group">
      {opts.map(([v, label]) => (
        <button key={v} type="button" className={`btn px-3 py-1.5 ${cur === v ? "border-amber text-amber" : ""}`} aria-pressed={cur === v} onClick={() => set(k, v)}>
          {label}
        </button>
      ))}
    </div>
  );
  const errorBox = (
    <div className="card grid justify-items-start gap-3 p-6">
      <p>Không tải được thư viện.</p>
      <button type="button" className="btn" onClick={() => setRetry((n) => n + 1)}>Thử lại</button>
    </div>
  );
  // Khung chờ cùng kích thước với thẻ thật (và chừa sẵn dòng "N đồ vật") để danh sách không bị nhảy khi dữ liệu về (Lighthouse CLS)
  const skeleton = (kind: "items" | "scenes") => (
    <>
      {kind === "items" && <p className="text-xs text-muted" aria-hidden="true">&nbsp;</p>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) =>
          kind === "items" ? (
            <li key={i} className="card flex animate-pulse gap-4 p-4">
              <div className="size-16 shrink-0 bg-panel" />
              <div className="h-32 flex-1" />
            </li>
          ) : (
            <li key={i} className="card animate-pulse overflow-hidden">
              <div className="aspect-video bg-deep" />
              <div className="h-24" />
            </li>
          ),
        )}
      </ul>
    </>
  );

  /** Dòng cuối thẻ đồ vật: miễn phí, đã có, hoặc giá kèm đường sang Cửa hàng (BR-14) */
  const shopRow = (it: Item) => {
    if (!it.price) return <span className="text-xs text-muted">Miễn phí</span>;
    if (wallet?.owned.includes(it.code)) return <span className="text-xs text-ok">Đã có</span>;
    return <><CoinPrice n={it.price} /><Link to={`?tab=shop&item=${it.code}`} aria-label={`Xem ${it.name} ở cửa hàng`} className="text-xs underline hover:text-amber">Xem ở cửa hàng</Link></>;
  };

  return (
    // min-h-screen: lúc danh sách đang tải, chân trang không lọt vào khung nhìn rồi bị đẩy xuống khi dữ liệu về (CLS)
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10">
      <h1 className="font-display text-2xl font-bold sm:text-3xl">Thư viện và cửa hàng</h1>
      <p className="mt-2 text-muted">Tất cả đồ vật, khung cảnh trong phòng, và nơi đổi coin lấy đồ.</p>

      <div className="mt-6 flex gap-2" role="tablist">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} type="button"
            className={`btn ${tab === t ? "btn-primary" : ""}`} onClick={() => set("tab", t === "items" ? "" : t)}>
            {TABS[t]}
          </button>
        ))}
      </div>

      {tab === "shop" && (
        <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
          <Shop wallet={wallet} guest={ready && !user} error={walletError} onWallet={setWallet} />
        </Suspense>
      )}
      {tab === "items" && (
        <section className="mt-6 grid gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs text-muted">Phòng</span>
            {seg("room", room, [["", "Tất cả"], ["study", "Phòng học"], ["bed", "Phòng ngủ"]])}
            <span className="text-xs text-muted">Nhóm</span>
            {seg("group", group, [["", "Tất cả"], ["sound", "Phát âm thanh"], ["decor", "Trang trí"], ["desk", "Trên bàn"]])}
          </div>
          {items.state === "loading" && skeleton("items")}
          {items.state === "error" && errorBox}
          {items.state === "ok" && (items.data.length === 0 ? (
            <p className="card p-6 text-muted">Không có đồ vật phù hợp.</p>
          ) : (
            <>
              <p className="text-xs text-muted">{items.data.length} đồ vật</p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.data.map((it) => (
                  <li key={it.code} className="card flex gap-4 p-4">
                    <img src={`/previews/item-${it.code}.png`} alt="" width={64} height={64} loading="lazy" className="pixel size-16 shrink-0 bg-panel object-contain" />
                    <div className="min-w-0 space-y-1">
                      <h2 className="font-display text-lg font-bold">{it.name}</h2>
                      {it.description && <p className="text-muted">{it.description}</p>}
                      <p className="text-xs text-muted">
                        {GROUP_LABEL[it.group]} · {it.width}×{it.height} · {it.rooms.map((r) => ROOM_LABEL[r]).join(", ")}
                      </p>
                      <div className="flex min-h-8 flex-wrap items-center gap-2">{shopRow(it)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ))}
        </section>
      )}
      {tab === "scenes" && (
        <section className="mt-6">
          {scenes.state === "loading" && skeleton("scenes")}
          {scenes.state === "error" && errorBox}
          {scenes.state === "ok" && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {scenes.data.map((s) => (
                <li key={s.code} className="card overflow-hidden">
                  <img src={`/previews/scene-${s.code}.webp`} alt={`Khung cảnh ${s.name}`} width={320} height={180} loading="lazy" className="pixel block h-auto w-full" />
                  <div className="space-y-1 p-4">
                    <h2 className="font-display text-lg font-bold">{s.name} {s.isDefault && <span className="chip ml-2">Mặc định</span>}</h2>
                    <p className="text-muted">{s.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
