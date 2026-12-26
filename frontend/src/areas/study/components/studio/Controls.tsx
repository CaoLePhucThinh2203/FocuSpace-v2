import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/** Nút và menu dùng chung của Xưởng vẽ. */

/** Nút biểu tượng vuông; `label` là tên đọc được (kèm phím tắt ở `title`). */
export function IconBtn({ icon, label, keyHint, active, disabled, onClick, className = "" }: {
  icon: IconName; label: string; keyHint?: string; active?: boolean; disabled?: boolean; onClick: () => void; className?: string;
}) {
  return (
    <button type="button" aria-label={label} title={keyHint ? `${label} (${keyHint})` : label} aria-pressed={active} disabled={disabled} onClick={onClick}
      className={`grid h-9 w-9 shrink-0 place-items-center border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${active ? "border-amber bg-amber text-amber-ink" : "border-transparent text-ink hover:border-line hover:bg-panel-2"} ${className}`}>
      <Icon name={icon} />
    </button>
  );
}

/** Menu nhỏ bật ra từ một nút; bấm ra ngoài hoặc Esc thì đóng. */
export function Menu({ icon = "more", label, children, align = "right", up = false }: { icon?: IconName; label: string; children: (close: () => void) => ReactNode; align?: "left" | "right"; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <IconBtn icon={icon} label={label} active={open} onClick={() => setOpen((o) => !o)} />
      {open && (
        <div role="menu" className={`absolute z-50 grid min-w-56 gap-1 border border-line bg-panel p-2 text-sm shadow-[3px_3px_0_var(--color-shadow)] ${align === "right" ? "right-0" : "left-0"} ${up ? "bottom-full mb-2" : "top-full mt-2"}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
export const menuItem = "px-3 py-2 text-left hover:bg-panel-2 disabled:opacity-40 disabled:hover:bg-transparent";
