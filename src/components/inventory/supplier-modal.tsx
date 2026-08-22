"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { X, Building2 } from "lucide-react";
import { createSupplierAction } from "@/server/actions/inventory.actions";

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export function SupplierModal({ onClose, onSuccess }: Props) {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setError("El nombre de la empresa es obligatorio");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await createSupplierAction({
        companyName,
        contactName,
        phone,
        email,
        address,
        notes,
      });

      if (!res.ok) {
        setError(res.message || "Error al crear el proveedor");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Nuevo Proveedor
              </h2>
              <p className="text-xs text-zinc-500">Distribuidor de insumos dentales</p>
            </div>
          </div>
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
          <Field label="Razón Social / Empresa Distribuidora">
            <Input
              placeholder="Ej. Dental Corp S.A."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              autoFocus
            />
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Persona de Contacto / Asesor">
              <Input
                placeholder="Ej. Juan Pérez"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </Field>

            <Field label="Teléfono / Celular">
              <Input
                placeholder="Ej. +593 99 123 4567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Correo Electrónico">
              <Input
                type="email"
                placeholder="ventas@dentalcorp.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            <Field label="Dirección / Ciudad">
              <Input
                placeholder="Ej. Av. Principal 123"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Notas o Condiciones Comerciales">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Descuento por pronto pago 5%, entrega los martes..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-xs focus:border-cyan-600 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Guardar Proveedor
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
