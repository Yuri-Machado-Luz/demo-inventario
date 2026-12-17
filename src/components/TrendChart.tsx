"use client";

import { useState } from "react";
import { formatBRL } from "@/lib/format";

export type TrendPoint = {
  label: string;
  faturamento: number;
  lucro: number;
};

function compactBRL(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `R$ ${(value / 1000).toFixed(1).replace(".", ",")} mil`;
  }
  return `R$ ${Math.round(value)}`;
}

/**
 * Tendência do período em SVG, mesmo desenho do Vira Tempo:
 * faturamento como área, lucro bruto como linha verde ou vermelha
 * conforme o saldo. Sem biblioteca de gráfico.
 */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const width = 720;
  const height = 208;
  const pad = { top: 12, right: 12, bottom: 26, left: 64 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(0, ...data.flatMap((p) => [p.faturamento, p.lucro]));
  const min = Math.min(0, ...data.map((p) => p.lucro));
  const span = max - min || 1;
  const x = (i: number) =>
    pad.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => pad.top + ((max - v) / span) * innerH;
  const line = (key: "faturamento" | "lucro") =>
    data.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const area = `${line("faturamento")} L${x(data.length - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;
  const totalProfit = data.reduce((sum, p) => sum + p.lucro, 0);
  const profitColor = totalProfit < 0 ? "#fda4af" : "#6ee7b7";
  const ticks = [max, min + span / 2, min];
  // No máximo 6 rótulos, distribuídos incluindo primeiro e último,
  // para não sobrepor no mobile nem colar o penúltimo no último.
  const labelCount = Math.min(data.length, 6);
  const labelIndices = new Set(
    Array.from({ length: labelCount }, (_, i) =>
      labelCount <= 1 ? 0 : Math.round((i * (data.length - 1)) / (labelCount - 1)),
    ),
  );
  const point = active !== null ? data[active] : null;

  return (
    <div className="trend">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Gráfico de tendência de faturamento e lucro bruto por dia no período"
        onMouseLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id="demo-faturamento" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f64646" stopOpacity={0.32} />
            <stop offset="100%" stopColor="#f64646" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="rgba(255,255,255,0.08)"
            />
            <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end" className="trend-axis">
              {compactBRL(tick)}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#demo-faturamento)" />
        <path d={line("faturamento")} fill="none" stroke="#f64646" strokeWidth={2} />
        <path d={line("lucro")} fill="none" stroke={profitColor} strokeWidth={2} />
        {data.map((p, i) =>
          labelIndices.has(i) ? (
            <text
              key={p.label + i}
              x={x(i)}
              y={height - 6}
              textAnchor={i === data.length - 1 ? "end" : "middle"}
              className="trend-axis"
            >
              {p.label}
            </text>
          ) : null,
        )}
        {point && active !== null ? (
          <g>
            <line
              x1={x(active)}
              x2={x(active)}
              y1={pad.top}
              y2={height - pad.bottom}
              stroke="rgba(246,70,70,0.5)"
              strokeDasharray="4 4"
            />
            <circle cx={x(active)} cy={y(point.faturamento)} r={3.5} fill="#f64646" />
            <circle cx={x(active)} cy={y(point.lucro)} r={3.5} fill={profitColor} />
          </g>
        ) : null}
        {data.map((p, i) => (
          <rect
            key={p.label + i}
            x={x(i) - innerW / Math.max(data.length, 1) / 2}
            y={0}
            width={innerW / Math.max(data.length, 1)}
            height={height}
            fill="transparent"
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(i)}
          >
            <title>
              {p.label}: faturamento {formatBRL(p.faturamento)}, lucro bruto{" "}
              {formatBRL(p.lucro)}
            </title>
          </rect>
        ))}
      </svg>
      <p className="trend-readout" aria-live="polite">
        {point ? (
          <>
            <strong>{point.label}</strong> · Faturamento {formatBRL(point.faturamento)} ·
            Lucro bruto {formatBRL(point.lucro)}
          </>
        ) : (
          "Passe o cursor ou toque em um dia para ver os valores."
        )}
      </p>
    </div>
  );
}
