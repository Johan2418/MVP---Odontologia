"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InventoryItemModal } from "@/components/inventory/inventory-item-modal";
import { MovementModal } from "@/components/inventory/movement-modal";
import { SupplierModal } from "@/components/inventory/supplier-modal";
import {
  Package,
  Plus,
  ArrowUpDown,
  AlertTriangle,
  Building2,
  Search,
  Pencil,
  History,
} from "lucide-react";
import { formatMoney, formatDate } from "@/lib/utils";

interface InventoryItem {
  id: string;
  code: string;
  name: string;
  brand?: string | null;
  categoryId?: string | null;
  category?: { name: string } | null;
  stock: number | string;
  minStock: number | string;
  cost: number | string;
  unit: string;
  expiryDate?: Date | string | null;
  supplierId?: string | null;
  lot?: string | null;
  location?: string | null;
}

interface InventoryCategory {
  id: string;
  name: string;
}

interface InventorySupplier {
  id: string;
  companyName: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  _count: { inventoryItems: number };
}

interface InventoryMovementRecord {
  id: string;
  createdAt: Date | string;
  type: string;
  quantity: number | string;
  balanceAfter: number | string;
  reason?: string | null;
  item: { code: string; name: string; unit: string };
}

interface Props {
  items: InventoryItem[];
  categories: InventoryCategory[];
  suppliers: InventorySupplier[];
  movements: InventoryMovementRecord[];
}

export function InventoryClient({ items, categories, suppliers, movements }: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"items" | "alerts" | "movements" | "suppliers">("items");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [modalMode, setModalMode] = useState<"item" | "movement" | "supplier" | null>(null);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [selectedMovementItem, setSelectedMovementItem] = useState<string | undefined>(undefined);

  const handleRefresh = () => {
    setModalMode(null);
    setEditingItem(null);
    setSelectedMovementItem(undefined);
    router.refresh();
  };

  // Identificar alertas de stock bajo y vencimientos
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  const lowStockItems = items.filter((it) => Number(it.stock) <= Number(it.minStock));
  const expiringItems = items.filter((it) => {
    if (!it.expiryDate) return false;
    const exp = new Date(it.expiryDate);
    return exp <= thirtyDaysFromNow;
  });

  const totalAlertsCount = lowStockItems.length + expiringItems.length;

  const filteredItems = items.filter((it) => {
    const matchesSearch =
      !search.trim() ||
      it.name.toLowerCase().includes(search.toLowerCase()) ||
      it.code.toLowerCase().includes(search.toLowerCase()) ||
      (it.brand && it.brand.toLowerCase().includes(search.toLowerCase()));

    const matchesCategory = !categoryFilter || it.categoryId === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const MOVEMENT_LABELS: Record<string, { label: string; tone: "green" | "red" | "amber" | "blue" }> = {
    IN: { label: "Entrada", tone: "green" },
    OUT: { label: "Salida", tone: "red" },
    CLINICAL_USE: { label: "Uso Clínico", tone: "blue" },
    ADJUSTMENT: { label: "Ajuste", tone: "amber" },
    EXPIRATION: { label: "Vencimiento", tone: "red" },
    LOSS: { label: "Pérdida", tone: "red" },
  };

  return (
    <div className="space-y-6">
      {/* Botones de Acción */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => {
              setEditingItem(null);
              setModalMode("item");
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Nuevo Insumo
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedMovementItem(undefined);
              setModalMode("movement");
            }}
          >
            <ArrowUpDown className="h-4 w-4 mr-1.5 text-cyan-600" />
            Registrar Movimiento
          </Button>
          <Button
            variant="outline"
            onClick={() => setModalMode("supplier")}
          >
            <Building2 className="h-4 w-4 mr-1.5 text-zinc-600" />
            Nuevo Proveedor
          </Button>
        </div>

        {totalAlertsCount > 0 && (
          <div
            onClick={() => setActiveTab("alerts")}
            className="cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-semibold"
          >
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>
              {totalAlertsCount} {totalAlertsCount === 1 ? "alerta" : "alertas"} de inventario
            </span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-200 dark:border-zinc-800">
        <nav className="flex space-x-6">
          <button
            onClick={() => setActiveTab("items")}
            className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 ${
              activeTab === "items"
                ? "border-cyan-600 text-cyan-600 dark:text-cyan-400"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            <Package className="h-4 w-4" />
            Catálogo de Insumos ({items.length})
          </button>

          <button
            onClick={() => setActiveTab("alerts")}
            className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 ${
              activeTab === "alerts"
                ? "border-cyan-600 text-cyan-600 dark:text-cyan-400"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            Alertas de Stock ({totalAlertsCount})
          </button>

          <button
            onClick={() => setActiveTab("movements")}
            className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 ${
              activeTab === "movements"
                ? "border-cyan-600 text-cyan-600 dark:text-cyan-400"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            <History className="h-4 w-4" />
            Kardex / Movimientos ({movements.length})
          </button>

          <button
            onClick={() => setActiveTab("suppliers")}
            className={`pb-3 text-sm font-semibold border-b-2 flex items-center gap-2 ${
              activeTab === "suppliers"
                ? "border-cyan-600 text-cyan-600 dark:text-cyan-400"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Proveedores ({suppliers.length})
          </button>
        </nav>
      </div>

      {/* Contenido según Tab */}
      {activeTab === "items" && (
        <Card className="p-6">
          <div className="flex flex-col sm:flex-row gap-4 justify-between mb-6">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Buscar por código, nombre o marca..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-cyan-600"
              />
            </div>

            <div className="w-full sm:w-60">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:border-cyan-600"
              >
                <option value="">Todas las categorías</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="text-center py-12 text-zinc-400">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-sm">No se encontraron insumos</p>
              <p className="text-xs">Registra nuevos insumos para controlar tu inventario.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500 font-semibold">
                  <tr>
                    <th className="py-3 px-3">Código</th>
                    <th className="py-3 px-3">Nombre / Marca</th>
                    <th className="py-3 px-3">Categoría</th>
                    <th className="py-3 px-3 text-center">Stock Actual</th>
                    <th className="py-3 px-3 text-center">Mínimo</th>
                    <th className="py-3 px-3 text-right">Costo ($)</th>
                    <th className="py-3 px-3">Vencimiento</th>
                    <th className="py-3 px-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredItems.map((it) => {
                    const isLow = Number(it.stock) <= Number(it.minStock);
                    const isOut = Number(it.stock) <= 0;
                    return (
                      <tr key={it.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                        <td className="py-3 px-3 font-mono font-bold text-xs text-cyan-700 dark:text-cyan-400">
                          {it.code}
                        </td>
                        <td className="py-3 px-3 font-medium text-zinc-900 dark:text-zinc-100">
                          {it.name}
                          {it.brand && (
                            <span className="block text-xs text-zinc-400 font-normal">
                              Marca: {it.brand}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-600 dark:text-zinc-400">
                          {it.category?.name || "—"}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              isOut
                                ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                : isLow
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            }`}
                          >
                            {Number(it.stock)} {it.unit}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center text-xs text-zinc-500">
                          {Number(it.minStock)} {it.unit}
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-zinc-900 dark:text-zinc-100">
                          {formatMoney(Number(it.cost))}
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-500">
                          {it.expiryDate ? formatDate(new Date(it.expiryDate)) : "—"}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedMovementItem(it.id);
                                setModalMode("movement");
                              }}
                              title="Registrar Movimiento"
                            >
                              <ArrowUpDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingItem(it);
                                setModalMode("item");
                              }}
                              title="Editar Insumo"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === "alerts" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stock Bajo o Agotado */}
          <Card className="p-6">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              Insumos con Stock Bajo o Agotado ({lowStockItems.length})
            </h3>
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center">
                Todos los insumos se encuentran sobre su stock mínimo.
              </p>
            ) : (
              <div className="space-y-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                {lowStockItems.map((it) => (
                  <div key={it.id} className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                        {it.name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        Código: {it.code} | Mínimo requerido: {Number(it.minStock)} {it.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={Number(it.stock) <= 0 ? "red" : "amber"}>
                        {Number(it.stock) <= 0 ? "Agotado" : `${Number(it.stock)} ${it.unit}`}
                      </Badge>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setSelectedMovementItem(it.id);
                          setModalMode("movement");
                        }}
                      >
                        Abastecer
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Próximos a Vencer */}
          <Card className="p-6">
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Próximos a Vencer (30 días) ({expiringItems.length})
            </h3>
            {expiringItems.length === 0 ? (
              <p className="text-xs text-zinc-400 py-6 text-center">
                No hay insumos próximos a vencer en los próximos 30 días.
              </p>
            ) : (
              <div className="space-y-3 divide-y divide-zinc-100 dark:divide-zinc-800">
                {expiringItems.map((it) => (
                  <div key={it.id} className="pt-3 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                        {it.name}
                      </p>
                      <p className="text-xs text-zinc-400">
                        Lote: {it.lot || "S/L"} | Stock: {Number(it.stock)} {it.unit}
                      </p>
                    </div>
                    <Badge tone="red">
                      {it.expiryDate ? formatDate(new Date(it.expiryDate)) : "—"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === "movements" && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Historial de Kardex y Movimientos
          </h3>
          {movements.length === 0 ? (
            <div className="text-center py-12 text-zinc-400">
              <History className="h-10 w-10 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-sm">Sin movimientos registrados</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500 font-semibold">
                  <tr>
                    <th className="py-3 px-3">Fecha y Hora</th>
                    <th className="py-3 px-3">Insumo</th>
                    <th className="py-3 px-3">Tipo</th>
                    <th className="py-3 px-3 text-center">Cantidad</th>
                    <th className="py-3 px-3 text-center">Saldo Resultante</th>
                    <th className="py-3 px-3">Motivo / Factura</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {movements.map((m) => {
                    const typeCfg = MOVEMENT_LABELS[m.type] || { label: m.type, tone: "gray" };
                    return (
                      <tr key={m.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                        <td className="py-3 px-3 text-xs text-zinc-500">
                          {formatDate(new Date(m.createdAt))}
                        </td>
                        <td className="py-3 px-3 font-medium text-zinc-900 dark:text-zinc-100">
                          {m.item.name}
                          <span className="block text-xs text-zinc-400">[{m.item.code}]</span>
                        </td>
                        <td className="py-3 px-3">
                          <Badge tone={typeCfg.tone}>{typeCfg.label}</Badge>
                        </td>
                        <td className="py-3 px-3 text-center font-bold">
                          <span className={Number(m.quantity) > 0 ? "text-emerald-600" : "text-red-600"}>
                            {Number(m.quantity) > 0 ? `+${Number(m.quantity)}` : Number(m.quantity)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center font-semibold text-zinc-900 dark:text-zinc-100">
                          {Number(m.balanceAfter)}
                        </td>
                        <td className="py-3 px-3 text-xs text-zinc-600 dark:text-zinc-400">
                          {m.reason}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === "suppliers" && (
        <Card className="p-6">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-4">
            Proveedores y Distribuidores
          </h3>
          {suppliers.length === 0 ? (
            <div className="text-center py-12 text-zinc-400">
              <Building2 className="h-10 w-10 mx-auto mb-2 opacity-40" />
              <p className="font-semibold text-sm">No hay proveedores registrados</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliers.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 space-y-2"
                >
                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100 text-base">
                    {s.companyName}
                  </h4>
                  {s.contactName && (
                    <p className="text-xs text-zinc-500">Contacto: {s.contactName}</p>
                  )}
                  {s.phone && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">📞 {s.phone}</p>
                  )}
                  {s.email && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">✉️ {s.email}</p>
                  )}
                  {s.address && (
                    <p className="text-xs text-zinc-500">📍 {s.address}</p>
                  )}
                  <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-400 flex justify-between">
                    <span>{s._count.inventoryItems} insumos asociados</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Modales */}
      {modalMode === "item" && (
        <InventoryItemModal
          item={editingItem ?? undefined}
          categories={categories}
          suppliers={suppliers}
          onClose={() => setModalMode(null)}
          onSuccess={handleRefresh}
        />
      )}

      {modalMode === "movement" && (
        <MovementModal
          items={items}
          preselectedItemId={selectedMovementItem}
          onClose={() => setModalMode(null)}
          onSuccess={handleRefresh}
        />
      )}

      {modalMode === "supplier" && (
        <SupplierModal
          onClose={() => setModalMode(null)}
          onSuccess={handleRefresh}
        />
      )}
    </div>
  );
}
