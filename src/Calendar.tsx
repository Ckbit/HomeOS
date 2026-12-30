import { shift, today, type Row } from "./domain";
export function Calendar({
  day,
  items,
  select,
}: {
  day: string;
  items: Row[];
  select: (d: string) => void;
}) {
  const start = day.slice(0, 7) + "-01",
    offset = new Date(start + "T12:00Z").getUTCDay(),
    end = shift(shift(start, 1, "Meses"), -1);
  return (
    <div className="calendar panel">
      {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((k) => (
        <b key={k}>{k}</b>
      ))}
      {Array.from({ length: Number(end.slice(-2)) }, (_, i) => {
        const date = shift(start, i),
          n = items.filter((x) => x.date === date).length;
        return (
          <button
            key={date}
            style={i === 0 ? { gridColumnStart: offset + 1 } : {}}
            className={date === today() ? "active" : ""}
            onClick={() => select(date)}
          >
            {i + 1}
            {n > 0 && <strong>{n}</strong>}
          </button>
        );
      })}
    </div>
  );
}
