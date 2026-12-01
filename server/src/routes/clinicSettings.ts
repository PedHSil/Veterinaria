import { Router } from "express";
import { prisma } from "../db";
import { CLINIC_SETTINGS_ID as SETTINGS_ID, getClinicSettings } from "../lib/clinicSettings";
import { validateBody } from "../middleware/validate";
import { clinicSettingsUpdateSchema } from "../validation/schemas";

export const clinicSettingsRouter = Router();

clinicSettingsRouter.get("/", async (_req, res, next) => {
  try {
    // Leitura de verdade (findUnique), nao mais um upsert a cada GET - ver
    // src/lib/clinicSettings.ts.
    const settings = await getClinicSettings();
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

clinicSettingsRouter.put("/", validateBody(clinicSettingsUpdateSchema), async (req, res, next) => {
  try {
    const data = req.body as {
      name: string;
      document: string;
      phone: string;
      email: string;
      address: string;
      bankName: string;
      pixKey: string;
      accountHolder: string;
      kmRate: string;
      closedThrough?: string;
    };

    const settings = await prisma.clinicSettings.upsert({
      where: { id: SETTINGS_ID },
      update: data,
      create: { id: SETTINGS_ID, ...data },
    });
    res.json(settings);
  } catch (err) {
    next(err);
  }
});
