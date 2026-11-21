"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { OperationListRow as Row } from "./operation-list-model";
import { date, money } from "./types";
import { Badge, Icon } from "./ui";
import { phaseLabels } from "@4pack/domain";
export function OperationsTable({
  rows,
  base,
  initialStatus = "",
  initialQuery = "",
}: {
  rows: Row[];
  base: string;
  initialStatus?: string;
  initialQuery?: string;
}) {
  const [q, setQ] = useState(initialQuery),
    [status, setStatus] = useState(initialStatus),
    [filter, setFilter] = useState({ q: initialQuery, status: initialStatus }),
    [selected, setSelected] = useState<string | null>(null),
    [narrow, setNarrow] = useState(false);
  const buttons = useRef(new Map<string, HTMLButtonElement>()),
    panel = useRef<HTMLElement>(null);
  const visible = rows.filter(
      (r) =>
        (filter.status === "all" ||
          (filter.status
            ? r.phase === filter.status
            : !["completed", "cancelled", "failed"].includes(r.phase))) &&
        `${r.code} ${r.title} ${r.origin} ${r.destination}`
          .toLocaleLowerCase("es")
          .includes(filter.q.toLocaleLowerCase("es")),
    ),
    active = visible.find((r) => r.id === selected);
  function close() {
    const id = selected;
    setSelected(null);
    if (id) buttons.current.get(id)?.focus({ preventScroll: true });
  }
  function apply(q: string, status: string) {
    setFilter({ q, status });
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (status) query.set("estado", status);
    window.history.replaceState(
      null,
      "",
      `${base}/operaciones${query.size ? "?" + query : ""}`,
    );
  }
  useEffect(() => {
    const media = matchMedia("(max-width:1000px)"),
      update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!selected) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        setSelected(null);
        buttons.current.get(selected)?.focus({ preventScroll: true });
      }
      if (narrow && e.key === "Tab") {
        const links =
          panel.current?.querySelectorAll<HTMLElement>("button,a[href]");
        if (!links?.length) return;
        const first = links[0],
          last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    if (narrow) panel.current?.querySelector<HTMLElement>("button")?.focus();
    return () => window.removeEventListener("keydown", key);
  }, [selected, narrow]);
  return (
    <>
      <form
        className="op-search-bar"
        onSubmit={(e) => {
          e.preventDefault();
          apply(q, status);
        }}
      >
        <label>
          Buscar operación
          <input
            name="q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Número, origen o destino"
          />
        </label>
        <label>
          Estado de operación
          <select
            name="estado"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Todos los estados activos</option>
            <option value="all">Todas las operaciones</option>
            {Object.entries(phaseLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="op-button secondary">Filtrar operaciones</button>
        <button
          type="button"
          className="op-text-link"
          onClick={() => {
            setQ("");
            setStatus("");
            apply("", "");
          }}
        >
          Limpiar
        </button>
      </form>
      <div className={`op-operations-split ${active ? "has-selection" : ""}`}>
        <div
          className="op-operations-table-scroll"
          data-testid="operation-list-scroll"
        >
          <table className="op-table op-operations-table">
            <thead>
              <tr>
                <th>Operación</th>
                <th>Origen</th>
                <th>Destino acordado</th>
                <th>Estado</th>
                <th>Último hito</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr
                  key={row.id}
                  data-operation-id={row.id}
                  className={`op-operation-row ${selected === row.id ? "is-selected" : ""}`}
                  onClick={() => setSelected(row.id)}
                >
                  <td>
                    <button
                      ref={(el) => {
                        if (el) buttons.current.set(row.id, el);
                        else buttons.current.delete(row.id);
                      }}
                      type="button"
                      className="op-row-select"
                      aria-expanded={selected === row.id}
                      aria-controls="operation-inspector"
                    >
                      #{row.code}
                      <Icon name="arrow" />
                    </button>
                    <small>{row.title}</small>
                  </td>
                  <td>{row.origin}</td>
                  <td>{row.destination}</td>
                  <td>
                    <Badge status={row.phase} />
                    <small>{row.stage}</small>
                  </td>
                  <td>
                    {row.last ? (
                      <>
                        <strong>{row.last.title}</strong>
                        <small>{date(row.last.at)}</small>
                      </>
                    ) : (
                      <small>Sin hitos registrados</small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visible.length && (
            <div className="op-empty">
              <h3>Sin operaciones para estos filtros</h3>
              <p>
                Tus ofertas adjudicadas aparecerán acá. Podés consultar también
                las operaciones completadas.
              </p>
            </div>
          )}
        </div>
        {active && (
          <>
            <button
              className="op-inspector-backdrop"
              type="button"
              aria-label="Cerrar ficha de operación"
              onClick={close}
            />
            <aside
              ref={panel}
              id="operation-inspector"
              className="op-operation-inspector"
              role={narrow ? "dialog" : "region"}
              aria-modal={narrow ? true : undefined}
              aria-labelledby="operation-inspector-title"
            >
              <header>
                <div>
                  <p className="op-caption">FICHA DE OPERACIÓN</p>
                  <h2 id="operation-inspector-title">#{active.code}</h2>
                  <Badge status={active.phase} />
                </div>
                <button
                  className="op-button secondary small"
                  type="button"
                  aria-label="Cerrar ficha"
                  onClick={close}
                >
                  <Icon name="close" />
                  Cerrar
                </button>
              </header>
              <p className="op-small">{active.title}</p>
              <dl className="op-inspector-route">
                <div>
                  <dt>Origen</dt>
                  <dd>{active.origin}</dd>
                </div>
                <div>
                  <dt>Destino acordado</dt>
                  <dd>{active.destination}</dd>
                </div>
              </dl>
              <section className={`op-inspector-next ${active.next.tone}`}>
                <p className="op-caption">PRÓXIMA ACCIÓN</p>
                <h3>{active.next.label}</h3>
                <p>Responsable: {active.next.responsible}</p>
              </section>
              <dl className="profile-facts">
                <div>
                  <dt>Etapa actual</dt>
                  <dd>{active.stage}</dd>
                </div>
                {active.amount !== null && (
                  <div>
                    <dt>Monto acordado</dt>
                    <dd>{money(active.amount, active.currency)}</dd>
                  </div>
                )}
                {active.days !== null && (
                  <div>
                    <dt>Plazo cotizado</dt>
                    <dd>{active.days} días</dd>
                  </div>
                )}
              </dl>
              {active.paymentApproved && (
                <p className="op-notice success">Pago de prueba aprobado</p>
              )}
              <section>
                <h3>Último hito</h3>
                {active.last ? (
                  <>
                    <p>{active.last.title}</p>
                    <time>{date(active.last.at)}</time>
                    {active.last.location && (
                      <p className="op-small">{active.last.location}</p>
                    )}
                  </>
                ) : (
                  <p className="op-small">Sin hitos registrados.</p>
                )}
              </section>
              {active.documents.length > 0 && (
                <section>
                  <h3>Documentación</h3>
                  <ul>
                    {active.documents.map((d, i) => (
                      <li key={i}>
                        {d.type} · <Badge status={d.status} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <Link
                className="op-button op-inspector-full"
                href={`${base}/operaciones/${active.id}`}
              >
                Abrir detalle completo
                <Icon name="arrow" />
              </Link>
            </aside>
          </>
        )}
      </div>
    </>
  );
}
