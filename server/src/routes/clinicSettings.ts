import { Router } from "express";
import { prisma } from "../db";

export const clinicSettingsRouter = Router();

const SETTINGS_ID = "default";

const EMPTY_SETTINGS = {
  id: SETTINGS_ID,
  name: "",
  document: "",
  phone: "",
  email: "",
  address: "",
  bankName: "",
  pixKey: "",
  accountHolder: "",
};

clinicSettingsRouter.get("/", async (_req, res, next) => {
  try {
    const settings = await prisma.clinicSettings.upsert({
      where: { id: SETTINGS_ID },
      update: {},
      create: EMPTY_SETTINGS,
    });
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

clinicSettingsRouter.put("/", async (req, res, next) => {
  try {
    const { name, document, phone, email, address, bankName, pixKey, accountHolder } = req.body as {
      name?: string;
      document?: string;
      phone?: string;
      email?: string;
      address?: string;
      bankName?: string;
      pixKey?: string;
      accountHolder?: string;
    };

    const data = {
      name: name ?? "",
      document: document ?? "",
      phone: phone ?? "",
      email: email ?? "",
      address: address ?? "",
      bankName: bankName ?? "",
      pixKey: pixKey ?? "",
      accountHolder: accountHolder ?? "",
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
