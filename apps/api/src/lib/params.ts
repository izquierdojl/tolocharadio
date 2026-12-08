import type { Request } from "express";
import { badRequest } from "../errors.js";

export function routeParam(req: Request, name: string): string {
  const value = req.params[name];
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

export function parseIdParam(req: Request, name: string): number {
  const raw = routeParam(req, name);
  if (!/^\d+$/.test(raw)) {
    throw badRequest("VALIDATION_ERROR", `El parametro ${name} debe ser un entero positivo`);
  }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw badRequest("VALIDATION_ERROR", `El parametro ${name} debe ser un entero positivo`);
  }
  return n;
}

export function parseIdQuery(raw: unknown, name: string): number {
  const message = `El parametro ${name} debe ser un entero positivo`;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
    throw badRequest("VALIDATION_ERROR", message);
  }
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw badRequest("VALIDATION_ERROR", message);
  }
  return n;
}
