"use client";

import { useState } from "react";
import { ALL_TEETH, TOOTH_SURFACES, type ToothDef } from "./tooth-data";
import { cn } from "@/lib/utils";

interface ToothCondition {
  id: string;
  code: string;
  name: string;
  color: string;
}

interface OdontogramEntry {
  id: string;
  toothNumber: number;
  surface: string | null;
  conditionId: string;
  condition: ToothCondition;
  entryType: string;
  notes: string | null;
  performedAt: Date;
}

interface Props {
  entries: OdontogramEntry[];
  conditions: ToothCondition[];
  onToothClick?: (toothNumber: number) => void;
  selectedTooth?: number | null;
}

const CELL_SIZE = 48;
const GAP = 4;
const PADDING = 16;

export function OdontogramChart({  entries,
  conditions,
  onToothClick, selectedTooth }: Props) {
  const [hoveredTooth, setHoveredTooth] = useState<number | null>(null);

  // Build a map: toothNumber -> condition color (latest entry per tooth)
  const toothColors = new Map<number, string>();
  const toothEntries = new Map<number, OdontogramEntry[]>();

  for (const entry of entries) {
    const existing = toothEntries.get(entry.toothNumber) ?? [];
    existing.push(entry);
    toothEntries.set(entry.toothNumber, existing);
    // Use the latest entry's condition color (entries are sorted desc by performedAt)
    if (!toothColors.has(entry.toothNumber)) {
      toothColors.set(entry.toothNumber, entry.condition.color);
    }
  }

  // SVG dimensions
  const cols = 10; // 8 teeth + 2 gap
  const rows = 4;
  const svgWidth = cols * (CELL_SIZE + GAP) + PADDING * 2;
  const svgHeight = rows * (CELL_SIZE + GAP) + PADDING * 2;

  const getToothPos = (tooth: ToothDef) => ({
    x: PADDING + tooth.x * (CELL_SIZE + GAP),
    y: PADDING + tooth.y * (CELL_SIZE + GAP),
  });

  return (
    <div className="space-y-4">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full max-w-2xl"
        style={{ fontSize: "12px" }}
      >
        {/* Separator lines */}
        <line
          x1={svgWidth / 2}
          y1={PADDING}
          x2={svgWidth / 2}
          y2={svgHeight - PADDING}
          stroke="#e2e8f0"
          strokeWidth="1"
          strokeDasharray="4"
        />
        <line
          x1={PADDING}
          y1={PADDING + 2 * (CELL_SIZE + GAP) - GAP / 2}
          x2={svgWidth - PADDING}
          y2={PADDING + 2 * (CELL_SIZE + GAP) - GAP / 2}
          stroke="#e2e8f0"
          strokeWidth="1"
          strokeDasharray="4"
        />

        {/* Quadrant labels */}
        <text x={PADDING + 2} y={PADDING - 4} className="fill-slate-400 text-[10px]">Q1</text>
        <text x={svgWidth - PADDING - 16} y={PADDING - 4} className="fill-slate-400 text-[10px]">Q2</text>
        <text x={PADDING + 2} y={svgHeight - PADDING + 12} className="fill-slate-400 text-[10px]">Q4</text>
        <text x={svgWidth - PADDING - 16} y={svgHeight - PADDING + 12} className="fill-slate-400 text-[10px]">Q3</text>

        {/* Teeth */}
        {ALL_TEETH.map((tooth) => {
          const pos = getToothPos(tooth);
          const color = toothColors.get(tooth.number) ?? "#e2e8f0";
          const isSelected = selectedTooth === tooth.number;
          const isHovered = hoveredTooth === tooth.number;
          const hasEntries = toothEntries.has(tooth.number);

          return (
            <g
              key={tooth.number}
              onClick={() => onToothClick?.(tooth.number)}
              onMouseEnter={() => setHoveredTooth(tooth.number)}
              onMouseLeave={() => setHoveredTooth(null)}
              className="cursor-pointer"
            >
              {/* Tooth body */}
              <rect
                x={pos.x}
                y={pos.y}
                width={CELL_SIZE}
                height={CELL_SIZE}
                rx={6}
                fill={color}
                stroke={isSelected ? "#0d9488" : isHovered ? "#94a3b8" : "#cbd5e1"}
                strokeWidth={isSelected ? 2.5 : 1}
                opacity={tooth.dentition === "TEMPORARY" ? 0.7 : 1}
              />
              {/* Tooth number */}
              <text
                x={pos.x + CELL_SIZE / 2}
                y={pos.y + CELL_SIZE / 2 - 2}
                textAnchor="middle"
                dominantBaseline="middle"
                className={cn(
                  "font-bold",
                  hasEntries ? "fill-white" : "fill-slate-600",
                )}
                style={{ fontSize: "11px" }}
              >
                {tooth.number}
              </text>
              {/* Surface indicator (small dot if has entries) */}
              {hasEntries && (
                <circle
                  cx={pos.x + CELL_SIZE - 6}
                  cy={pos.y + 6}
                  r={3}
                  fill="white"
                  opacity={0.8}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        {conditions.map((c) => (
          <div key={c.id} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: c.color }} />
            <span className="text-slate-600">{c.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Detail view for a single tooth showing surfaces. */
export function ToothDetail({
  toothNumber,
  entries,
}: {
  toothNumber: number;
  entries: OdontogramEntry[];
}) {
  const [selectedSurface, setSelectedSurface] = useState<string | null>(null);

  // Group entries by surface
  const entriesBySurface = new Map<string, OdontogramEntry[]>();
  for (const e of entries) {
    const surface = e.surface ?? "FULL";
    const list = entriesBySurface.get(surface) ?? [];
    list.push(e);
    entriesBySurface.set(surface, list);
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
      <h4 className="font-semibold text-slate-900">Pieza {toothNumber}</h4>

      {/* Surface grid */}
      <div className="grid grid-cols-3 gap-2 max-w-xs">
        {/* Vestibular (top) */}
        <div className="col-start-2">
          <SurfaceButton
            label="Vestibular"
            short="V"
            entries={entriesBySurface.get("VESTIBULAR")}
            isSelected={selectedSurface === "VESTIBULAR"}
            onClick={() => setSelectedSurface("VESTIBULAR")}
          />
        </div>
        {/* Mesial, Full, Distal */}
        <SurfaceButton
          label="Mesial"
          short="M"
          entries={entriesBySurface.get("MESIAL")}
          isSelected={selectedSurface === "MESIAL"}
          onClick={() => setSelectedSurface("MESIAL")}
        />
        <SurfaceButton
          label="Oclusal"
          short="O"
          entries={entriesBySurface.get("OCCLUSAL") ?? entriesBySurface.get("FULL")}
          isSelected={selectedSurface === "OCCLUSAL" || selectedSurface === "FULL"}
          onClick={() => setSelectedSurface("OCCLUSAL")}
        />
        <SurfaceButton
          label="Distal"
          short="D"
          entries={entriesBySurface.get("DISTAL")}
          isSelected={selectedSurface === "DISTAL"}
          onClick={() => setSelectedSurface("DISTAL")}
        />
        {/* Lingual (bottom) */}
        <div className="col-start-2">
          <SurfaceButton
            label="Lingual"
            short="L"
            entries={entriesBySurface.get("LINGUAL")}
            isSelected={selectedSurface === "LINGUAL"}
            onClick={() => setSelectedSurface("LINGUAL")}
          />
        </div>
      </div>

      {/* Entry history for selected surface */}
      {selectedSurface && (
        <div className="border-t border-slate-200 pt-3">
          <p className="text-xs font-medium text-slate-500 uppercase mb-2">
            Historial — {TOOTH_SURFACES.find((s) => s.key === selectedSurface)?.label ?? selectedSurface}
          </p>
          {(entriesBySurface.get(selectedSurface) ?? entriesBySurface.get("FULL") ?? []).length === 0 ? (
            <p className="text-xs text-slate-400">Sin registros en esta superficie</p>
          ) : (
            <div className="space-y-1">
              {(entriesBySurface.get(selectedSurface) ?? entriesBySurface.get("FULL") ?? []).map((e) => (
                <div key={e.id} className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded" style={{ backgroundColor: e.condition.color }} />
                  <span className="font-medium text-slate-700">{e.condition.name}</span>
                  <span className="text-slate-400">({e.entryType})</span>
                  <span className="ml-auto text-slate-400">
                    {new Date(e.performedAt).toLocaleDateString("es-ES")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SurfaceButton({
  label,
  short,
  entries,
  isSelected,
  onClick,
}: {
  label: string;
  short: string;
  entries?: OdontogramEntry[];
  isSelected: boolean;
  onClick: () => void;
}) {
  const latestEntry = entries?.[0];
  const color = latestEntry?.condition.color ?? "#f1f5f9";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border-2 p-2 text-xs transition-all",
        isSelected ? "border-teal-500 shadow-sm" : "border-slate-200 hover:border-slate-300",
      )}
      style={{ backgroundColor: color }}
      title={`${label}: ${latestEntry?.condition.name ?? "Sano"}`}
    >
      <span className={cn("font-bold", latestEntry ? "text-white" : "text-slate-500")}>{short}</span>
      {latestEntry && (
        <span className="text-[9px] text-white/80 truncate max-w-full">{latestEntry.condition.name}</span>
      )}
    </button>
  );
}
