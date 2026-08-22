/** FDI tooth numbering system data for the visual odontogram. */

export interface ToothDef {
  number: number;
  x: number; // position in the SVG grid
  y: number;
  label: string;
  dentition: "PERMANENT" | "TEMPORARY";
  quadrant: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
}

export interface QuadrantDef {
  id: number;
  label: string;
  startX: number;
  startY: number;
  direction: "down" | "up";
  teeth: number[];
}

/** Permanent teeth per quadrant (FDI). */
export const PERMANENT_QUADRANTS: QuadrantDef[] = [
  { id: 1, label: "Sup. Derecha", startX: 0, startY: 0, direction: "down", teeth: [18, 17, 16, 15, 14, 13, 12, 11] },
  { id: 2, label: "Sup. Izquierda", startX: 9, startY: 0, direction: "down", teeth: [21, 22, 23, 24, 25, 26, 27, 28] },
  { id: 3, label: "Inf. Izquierda", startX: 9, startY: 3, direction: "up", teeth: [31, 32, 33, 34, 35, 36, 37, 38] },
  { id: 4, label: "Inf. Derecha", startX: 0, startY: 3, direction: "up", teeth: [41, 42, 43, 44, 45, 46, 47, 48] },
];

/** Temporary teeth per quadrant (FDI). */
export const TEMPORARY_QUADRANTS: QuadrantDef[] = [
  { id: 5, label: "Temporal Sup. Der.", startX: 2, startY: 1, direction: "down", teeth: [55, 54, 53, 52, 51] },
  { id: 6, label: "Temporal Sup. Izq.", startX: 9, startY: 1, direction: "down", teeth: [61, 62, 63, 64, 65] },
  { id: 7, label: "Temporal Inf. Izq.", startX: 9, startY: 2, direction: "up", teeth: [71, 72, 73, 74, 75] },
  { id: 8, label: "Temporal Inf. Der.", startX: 2, startY: 2, direction: "up", teeth: [81, 82, 83, 84, 85] },
];

/** All 32 permanent teeth + 20 temporary teeth. */
export const ALL_TEETH: ToothDef[] = [
  ...PERMANENT_QUADRANTS.flatMap((q) =>
    q.teeth.map((num, i) => ({
      number: num,
      x: q.startX + (q.id <= 2 ? i : 7 - i),
      y: q.startY,
      label: String(num),
      dentition: "PERMANENT" as const,
      quadrant: q.id as 1 | 2 | 3 | 4,
    })),
  ),
  ...TEMPORARY_QUADRANTS.flatMap((q) =>
    q.teeth.map((num, i) => ({
      number: num,
      x: q.startX + (q.id <= 6 ? i : 4 - i),
      y: q.startY,
      label: String(num),
      dentition: "TEMPORARY" as const,
      quadrant: q.id as 5 | 6 | 7 | 8,
    })),
  ),
];

/** Surfaces of a tooth for the odontogram detail view. */
export const TOOTH_SURFACES = [
  { key: "VESTIBULAR", label: "Vestibular", short: "V" },
  { key: "LINGUAL", label: "Lingual", short: "L" },
  { key: "MESIAL", label: "Mesial", short: "M" },
  { key: "DISTAL", label: "Distal", short: "D" },
  { key: "OCCLUSAL", label: "Oclusal", short: "O" },
] as const;
