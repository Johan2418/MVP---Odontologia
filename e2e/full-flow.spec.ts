import { expect, test, type Locator } from "@playwright/test";

const ADMIN_EMAIL = "admin@clinica.test";
const ADMIN_PASSWORD = "Clinica123!";

async function selectByText(select: Locator, text: string): Promise<void> {
  const option = select.locator("option", { hasText: text }).first();
  const value = await option.getAttribute("value");
  if (!value) throw new Error(`No se encontró una opción que contenga "${text}"`);
  await select.selectOption(value);
}

function futureDateTime(daysAhead: number): string {
  const now = Date.now();
  const d = new Date(now + daysAhead * 24 * 3600 * 1000);
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
  }
  const hour = 8 + (now % 9);
  const minute = now % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:${pad(minute)}`;
}

test("flujo completo: login, paciente, cita, atencion, pago", async ({ page }) => {
  const ts = Date.now();
  const firstName = "E2E";
  const lastName = `Prueba${ts}`;
  const documentNumber = String(ts).slice(-10);

  await test.step("login", async () => {
    await page.goto("/login");
    await page.locator('input[name="email"]').fill(ADMIN_EMAIL);
    await page.locator('input[name="password"]').fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  });

  await test.step("paciente: registro", async () => {
    await page.goto("/pacientes/nuevo");
    await page.locator('input[name="firstName"]').fill(firstName);
    await page.locator('input[name="lastName"]').fill(lastName);
    await page.locator('input[name="documentNumber"]').fill(documentNumber);
    await page.locator('input[name="phone"]').fill("+593 99 000 0000");
    await page.getByRole("button", { name: "Crear Paciente" }).click();
    await page.waitForURL("**/pacientes");
  });

  await test.step("cita: programacion", async () => {
    await page.goto("/agenda/nueva");
    await selectByText(page.locator('select[name="patientId"]'), lastName);
    await page.locator('select[name="professionalId"]').selectOption({ index: 1 });
    await page.locator('input[name="startAt"]').fill(futureDateTime(30));
    await page.getByRole("button", { name: "Crear Cita" }).click();
    await page.waitForURL("**/agenda");
  });

  await test.step("atencion: consulta clinica", async () => {
    await page.goto("/historial-clinico/nueva");
    await selectByText(page.locator('select[name="patientId"]'), lastName);
    await page.locator('select[name="professionalId"]').selectOption({ index: 1 });
    await page.locator('textarea[name="reason"]').fill("Dolor en pieza 36");
    await page.getByRole("button", { name: "Registrar Consulta" }).click();
    await page.waitForURL("**/historial-clinico");
  });

  await test.step("pago: cobro en caja", async () => {
    await page.goto("/caja");

    const openCashBtn = page.getByRole("button", { name: "Abrir Caja del Día" });
    if ((await openCashBtn.count()) > 0) {
      await openCashBtn.click();
      const openModal = page.locator("div.fixed.inset-0").last();
      await openModal.getByRole("button", { name: "Abrir Caja" }).click();
      await expect(page.getByRole("button", { name: "Registrar Cobro" })).toBeEnabled();
    }

    await page.getByRole("button", { name: "Registrar Cobro" }).first().click();
    const modal = page.locator("div.fixed.inset-0").last();
    await selectByText(modal.locator("select").first(), lastName);
    await modal.getByPlaceholder("0.00").fill("50.00");
    await modal.getByRole("button", { name: "Registrar Cobro" }).click();
    await expect(page.getByText("Comprobante de Pago")).toBeVisible();
  });
});
