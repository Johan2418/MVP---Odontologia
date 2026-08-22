"use server";

import { requirePermission } from "@/lib/auth";
import { ok, fail, toUserMessage, type ActionResult } from "@/lib/errors";
import { getGeneralReport } from "@/server/services/reports.service";

export async function getGeneralReportAction(
  startDateStr: string,
  endDateStr: string,
): Promise<ActionResult> {
  const user = await requirePermission("reports", "view");
  try {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    endDate.setHours(23, 59, 59, 999);

    const data = await getGeneralReport(user.clinicId, { startDate, endDate });
    return ok(data) as ActionResult;
  } catch (error) {
    return fail(toUserMessage(error));
  }
}
