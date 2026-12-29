import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DAILY_COIN_CAP, type ItemType } from "@focuspace/shared";
import { errorMessage } from "../../../lib/api";
import { toggleBtn } from "../../../lib/toggleBtn";
import { GOODS, roomsOf, type ShowRoom } from "../showcase";
import { buyItem, type Wallet } from "../wallet";
import { CoinPrice } from "./CoinPrice";
import { ItemSprite, ROOM_NAME, RoomPreview } from "./ItemArt";

interface Props { wallet: Wallet | null; guest: boolean; error: string; onWallet: (w: Wallet) => void }
const FOCUS_MIN = 25;   // phiên Focus mặc định, để đổi số coin còn thiếu ra số phiên

/** Thẻ Cửa hàng trong trang Thư viện (UC.13, FR-SHOP-02): lưới đồ vật; bấm một món thì xem thử trong phòng rồi mua. */
export default function Shop(props: Props) {
  const { wallet, error } = props;
  const [params, setParams] = useSearchParams();
  const code = params.get("item") ?? "";
  const t = GOODS.find((g) => g.code === code);
  const cards = useRef(new Map<string, HTMLButtonElement>()), back = useRef<HTMLButtonElement>(null), last = useRef<string | null>(null);

  // Món đang xem nằm ở URL nên nút Quay lại của trình duyệt dùng được; mở / đóng món thì chuyển focus theo
  const open = t?.code ?? "";
  useEffect(() => {
    if (last.current === "" && open) { window.scrollTo(0, 0); back.current?.focus({ preventScroll: true }); }
    if (last.current && !open) cards.current.get(last.current)?.focus();
    last.current = open;
  }, [open]);

  return (
    <section className="mt-6 grid gap-4">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Mỗi phút Focus hoàn thành được 1 coin (phiên từ 10 phút, tối đa {DAILY_COIN_CAP} coin mỗi ngày).</p>
        {wallet && <CoinPrice n={wallet.balance} size={20} className="border border-line bg-panel px-3 py-1.5 text-xl" />}
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {t ? (
        <>
          <button ref={back} type="button" className="btn justify-self-start" onClick={() => setParams({ tab: "shop" })}>← Tất cả món đồ</button>
          <TryRoom key={t.code} t={t} {...props} />
        </>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {GOODS.map((g) => (
            <li key={g.code}>
              <button type="button" ref={(el) => { if (el) cards.current.set(g.code, el); }} onClick={() => setParams({ tab: "shop", item: g.code })}
                className="card relative flex h-full w-full cursor-pointer flex-col text-left hover:border-amber">
                <span className="flex h-28 w-full items-center justify-center pt-4 [--z:3] sm:h-36 sm:[--z:4]"><ItemSprite t={g} /></span>
                <span className="grid w-full flex-1 content-start gap-2 p-3 sm:p-4">
                  <span>
                    <span className="block font-display text-base font-bold sm:text-lg">{g.name}</span>
                    <span className="block text-xs text-muted sm:text-sm">{g.description ?? "Đồ trang trí"}</span>
                  </span>
                  <CardStatus t={g} wallet={wallet} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Một dòng cuối thẻ: giá và tình trạng; chưa đủ coin thì thêm vạch tiến độ ở mép dưới thẻ, không làm thẻ cao thêm. Khách chỉ thấy giá */
function CardStatus({ t, wallet }: { t: ItemType; wallet: Wallet | null }) {
  if (wallet?.owned.includes(t.code)) return <span className="text-lg font-bold text-ok">Đã có</span>;
  const lack = wallet ? t.price - wallet.balance : 0;
  return (
    <span className="flex flex-wrap items-center justify-between gap-x-2">
      <CoinPrice n={t.price} className="text-lg" />
      {wallet && <span className="text-xs text-muted">{lack > 0 ? `Thiếu ${lack}` : "Đủ coin"}</span>}
      {wallet && lack > 0 && (
        <span className="absolute inset-x-0 bottom-0 block h-1 bg-deep" aria-hidden="true">
          <span className="block h-full bg-amber" style={{ width: `${(wallet.balance / t.price) * 100}%` }} />
        </span>
      )}
    </span>
  );
}

/** Xem thử một món trong phòng, giá và nút mua ở bên cạnh */
function TryRoom({ t, wallet, guest, onWallet }: Props & { t: ItemType }) {
  const rooms = roomsOf(t);
  const [room, setRoom] = useState<ShowRoom>(rooms[0]);
  return (
    <div className={`grid border lg:grid-cols-[minmax(0,1fr)_18rem] ${room === "bed" ? "border-bed-line bg-bed" : "border-line bg-panel"}`}>
      <RoomPreview t={t} room={room} />
      <div className="flex flex-col justify-between gap-6 p-5">
        <div>
          <h2 className="font-display text-2xl font-bold">{t.name}</h2>
          <p className="mt-1 text-muted">{t.description ?? "Đồ trang trí"}</p>
          <p className="mt-1 text-xs text-muted">Dùng ở {rooms.map((r) => ROOM_NAME[r]).join(", ")}</p>
          {rooms.length > 1 && (
            <div className="mt-4 flex gap-2" role="group" aria-label="Xem thử ở phòng">
              {rooms.map((r) => <button key={r} type="button" aria-pressed={r === room} className={toggleBtn(r === room)} onClick={() => setRoom(r)}>{ROOM_NAME[r]}</button>)}
            </div>
          )}
        </div>
        <BuyArea t={t} wallet={wallet} guest={guest} onWallet={onWallet} />
      </div>
    </div>
  );
}

function BuyArea({ t, wallet, guest, onWallet }: Omit<Props, "error"> & { t: ItemType }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const lack = wallet ? t.price - wallet.balance : 0;

  async function buy() {
    setBusy(true);
    setMsg(null);
    try { onWallet(await buyItem(t.code)); setMsg({ ok: true, text: `Đã mua ${t.name}` }); } catch (e) { setMsg({ ok: false, text: errorMessage(e) }); }
    setBusy(false);
  }

  let body = <CoinPrice n={t.price} className="text-2xl" />;
  if (wallet?.owned.includes(t.code)) body = (
    <>
      <p>Có sẵn trong khay đồ vật ở Căn phòng.</p>
      <a href="/room" className="btn w-full py-2.5">Vào phòng để đặt</a>
    </>
  );
  else if (guest) body = (
    <>
      {body}
      <Link to="/account" className="btn btn-primary w-full py-2.5">Đăng nhập để mua</Link>
    </>
  );
  else if (wallet && lack > 0) body = (
    <>
      {body}
      <div className="h-3 border border-line bg-deep p-px" aria-hidden="true">
        <div className="h-full bg-amber" style={{ width: `${(wallet.balance / t.price) * 100}%` }} />
      </div>
      <p>Còn thiếu {lack} coin</p>
      <p className="text-xs text-muted">Khoảng {Math.ceil(lack / FOCUS_MIN)} phiên Focus {FOCUS_MIN} phút nữa.</p>
    </>
  );
  else if (wallet) body = (
    <>
      {body}
      <button type="button" className="btn btn-primary w-full py-2.5" disabled={busy} onClick={() => void buy()}>Mua {t.name}</button>
      <p className="text-xs text-muted">Mua xong bạn còn {-lack} coin.</p>
    </>
  );
  return (
    <div className="grid gap-2">
      <p role="status" className={`font-semibold empty:hidden ${msg?.ok ? "text-ok" : "text-danger"}`}>{msg?.text}</p>
      {body}
    </div>
  );
}
