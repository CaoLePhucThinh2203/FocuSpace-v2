/** Ô nhập có nhãn và dòng báo lỗi (form tài khoản). */
export function Field(props: { label: string; type?: string; value: string; onChange: (v: string) => void; error?: string; autoComplete?: string }) {
  const id = props.label.replace(/\s/g, "-");
  return (
    <label htmlFor={id} className="grid gap-1">
      <span className="text-xs text-muted">{props.label}</span>
      <input id={id} className="field" type={props.type ?? "text"} value={props.value} autoComplete={props.autoComplete}
        aria-invalid={!!props.error} aria-describedby={props.error ? id + "-err" : undefined}
        onChange={(e) => props.onChange(e.target.value)} />
      {props.error && <span id={id + "-err"} className="text-xs text-danger">{props.error}</span>}
    </label>
  );
}
