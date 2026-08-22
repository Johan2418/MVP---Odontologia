"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X } from "lucide-react";
import { createInventoryItemAction, updateInventoryItemAction } from "@/server/actions/inventory.actions";

interface InventoryItemData {
  id?: string;
  code?: string;
  name?: string;
  categoryId?: string | null;
  brand?: string | null;
  unit?: string;
  stock?: number | string;
  minStock?: number | string;
  cost?: number | string;
  supplierId?: string | null;
  lot?: string | null;
  expiryDate?: Date | string | null;
  location?: string | null;
}

interface Props {
  item?: InventoryItemData;
  categories: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; companyName: string }>;
  onClose: () => void;
  onSuccess: () => void;
}

export function InventoryItemModal({ item, categories, suppliers, onClose, onSuccess }: Props) {
  const isEditing = !!item;
  const [code, setCode] = useState(item?.code ?? "");
  const [name, setName] = useState(item?.name ?? "");
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? "");
  const [brand, setBrand] = useState(item?.brand ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "unidad");
  const [stock, setStock] = useState(item?.stock ? Number(item.stock).toString() : "0");
  const [minStock, setMinStock] = useState(item?.minStock ? Number(item.minStock).toString() : "5");
  const [cost, setCost] = useState(item?.cost ? Number(item.cost).toString() : "0");
  const [supplierId, setSupplierId] = useState(item?.supplierId ?? "");
  const [lot, setLot] = useState(item?.lot ?? "");
  const [expiryDate, setExpiryDate] = useState(
    item?.expiryDate ? new Date(item.expiryDate).toISOString().split("T")[0] : "",
  );
  const [location, setLocation] = useState(item?.location ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setError("Código y nombre son obligatorios");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        code,
        name,
        categoryId: categoryId || null,
        brand: brand || null,
        unit,
        stock: Number(stock) || 0,
        minStock: Number(minStock) || 0,
        cost: Number(cost) || 0,
        supplierId: supplierId || null,
        lot: lot || null,
        expiryDate: expiryDate || null,
        location: location || null,
      };

      const res = item?.id
        ? await updateInventoryItemAction(item.id, payload)
        : await createInventoryItemAction(payload);

      if (!res.ok) {
        setError(res.message || "Error al guardar el insumo");
        return;
      }
      onSuccess();
    } catch {
      setError("Error inesperado al guardar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {isEditing ? `Editar Insumo: ${item.name}` : "Nuevo Insumo / Material Odontológico"}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4">
            <Alert kind="error">{error}</Alert>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Código SKU / Identificador">
              <Input
                placeholder="Ej. RES-A2-01"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={isEditing}
                required
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="Nombre del Insumo / Producto">
                <Input
                  placeholder="Ej. Resina Compuesta Filtek Z350 XT A2"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Categoría">
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="">Sin categoría...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Marca / Fabricante">
              <Input
                placeholder="Ej. 3M ESPE, Dentsply"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </Field>

            <Field label="Unidad de Medida">
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="unidad">Unidad (ud)</option>
                <option value="jeringa">Jeringa</option>
                <option value="caja">Caja</option>
                <option value="frasco">Frasco</option>
                <option value="par">Par</option>
                <option value="tubo">Tubo</option>
                <option value="paquete">Paquete</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {!isEditing && (
              <Field label="Stock Inicial">
                <Input
                  type="number"
                  step="1"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </Field>
            )}

            <Field label="Stock Mínimo (Alerta)">
              <Input
                type="number"
                step="1"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
              />
            </Field>

            <Field label="Costo Unitario ($)">
              <Input
                type="number"
                step="0.01"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Proveedor Principal">
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                <option value="">Ninguno / Varios</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.companyName}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Lote">
              <Input
                placeholder="Ej. LOT-2026-X"
                value={lot}
                onChange={(e) => setLot(e.target.value)}
              />
            </Field>

            <Field label="Fecha de Vencimiento">
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Ubicación en Clínica (Gabinete / Estante)">
            <Input
              placeholder="Ej. Consultorio 1, Gabinete A - Estante 2"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              {isEditing ? "Guardar Cambios" : "Crear Insumo"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
