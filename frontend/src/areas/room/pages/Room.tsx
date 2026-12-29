import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import roomCss from "../engine/room.css?inline";
import { ROOM_MARKUP } from "../engine/markup";
import { startRoomEngine } from "../../../engine/core/roomEngine";
import { Logo, SiteNav } from "../../site/components/SiteNav";
import { pullBeforeStart, resolveMerge, startAutoPush, type MergeChoice } from "../roomSync";
import { fetchWallet } from "../../shop/wallet";
import { useTitle } from "../../../lib/useTitle";
import { useAuth } from "../../../store/auth";

type Merge = Extract<Awaited<ReturnType<typeof pullBeforeStart>>, { needMerge: true }>;

/**
 * Căn phòng (UC.01–UC.06, UC.09). Trang này luôn được mở bằng tải trang đầy đủ (thẻ <a href="/room">)
 * để engine có tài liệu sạch; rời phòng cũng tải trang mới nên không cần dọn engine.
 */
export default function Room() {
  useTitle("FocuSpace — Căn phòng", "Phòng học ảo có sẵn bàn học, nhạc Lo-fi, Pomodoro và hẹn giờ ngủ. Nhấp vào phòng để bật âm thanh.");
  const host = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const { user, ready } = useAuth();
  const [merge, setMerge] = useState<Merge | null>(null);
  const [notice, setNotice] = useState("");
  const [headSlot, setHeadSlot] = useState<HTMLElement | null>(null);

  // Thông báo ngắn từ engine (ví dụ "Phòng đã đầy…", AC-04.2): hiện 3 giây ở ô role="status".
  useEffect(() => {
    let timer = 0;
    const onNotice = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      setNotice(msg);
      clearTimeout(timer);
      timer = window.setTimeout(() => setNotice((n) => (n === msg ? "" : n)), 3000);
    };
    window.addEventListener("focuspace:notice", onNotice);
    return () => { clearTimeout(timer); window.removeEventListener("focuspace:notice", onNotice); };
  }, []);

  useEffect(() => {
    if (!ready || started.current || !host.current) return;
    started.current = true;
    const style = document.createElement("style");
    style.textContent = roomCss;
    document.head.appendChild(style);
    document.getElementById("root")?.style.setProperty("height", "100%");
    host.current.innerHTML = ROOM_MARKUP;
    setHeadSlot(document.getElementById("siteHead"));

    (async () => {
      if (user) {
        const r = await pullBeforeStart(user.id).catch(() => ({ needMerge: false as const }));
        if (r.needMerge) { setMerge(r); return; }
      }
      boot();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  /** Coin (BR-15): nhớ số dư lúc vào phòng; mỗi phiên Focus lưu xong thì hỏi lại và báo số coin vừa được. */
  function watchCoins() {
    let last: number | null = null;
    const load = () => fetchWallet().then((w) => {
      const gain = last === null ? 0 : w.balance - last;
      last = w.balance;
      return gain;
    }, () => 0);
    void load();
    window.addEventListener("focuspace:focus-saved", () => void load().then((gain) => {
      if (gain > 0) window.dispatchEvent(new CustomEvent("focuspace:notice", { detail: `Xong phiên Focus, bạn được ${gain} coin` }));
    }));
  }

  function boot() {
    startRoomEngine();
    if (user) {
      watchCoins();
      startAutoPush(
        user.id,
        () => { setNotice("Phòng đã được cập nhật từ thiết bị khác."); setTimeout(() => location.reload(), 1500); },
        (off) => setNotice(off ? "Đang ngoại tuyến" : ""),
      );
    }
  }

  async function choose(choice: MergeChoice) {
    if (!merge || !user) return;
    await resolveMerge(user.id, choice, merge.remote).catch(() => undefined);
    setMerge(null);
    boot();
  }

  return (
    <>
      <div ref={host} className="contents" />
      {headSlot && createPortal(<><Logo fullReload /><SiteNav current="/room" fullReload /></>, headSlot)}
      {notice && (
        <p role="status" className="fixed bottom-4 left-1/2 z-[1000] -translate-x-1/2 border border-[#3e2c21] bg-[#211712] px-4 py-2 text-sm text-[#f2e4cf]">
          {notice}
        </p>
      )}
      {merge && (
        <div role="dialog" aria-modal="true" aria-labelledby="merge-title" className="fixed inset-0 z-[1000] grid place-items-center bg-black/70 p-4">
          <div className="grid w-full max-w-sm gap-4 border border-[#3e2c21] bg-[#211712] p-6 text-[#f2e4cf]">
            <h2 id="merge-title" className="text-xl font-bold">Giữ căn phòng nào?</h2>
            <p className="text-sm text-[#b49b81]">Máy này và tài khoản đều có phòng. Phòng không chọn sẽ bị thay.</p>
            <button type="button" className="border border-[#f3a84b] bg-[#f3a84b] px-4 py-2 font-semibold text-[#2a1606]" onClick={() => void choose("local")}>Giữ phòng trên máy này</button>
            <button type="button" className="border border-[#3e2c21] px-4 py-2 font-semibold" onClick={() => void choose("cloud")}>Dùng phòng đã lưu trên tài khoản</button>
          </div>
        </div>
      )}
    </>
  );
}
