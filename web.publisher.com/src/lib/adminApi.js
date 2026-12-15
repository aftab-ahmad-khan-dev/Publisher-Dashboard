import { apiFetch } from "./backendApi.js";

/** Platform admin settings. The API enforces admin access on every call. */
export async function fetchBankSettings() {
  return apiFetch("/admin/settings/bank-details");
}

export async function saveBankSettings(banks) {
  return apiFetch("/admin/settings/bank-details", { method: "PUT", body: { banks } });
}

export async function fetchAuditLog(limit = 100) {
  return apiFetch(`/admin/audit-log?limit=${encodeURIComponent(limit)}`);
}

export async function fetchAdminModules() {
  return apiFetch("/admin/settings/modules");
}

export async function saveAdminModules(modules) {
  return apiFetch("/admin/settings/modules", { method: "PUT", body: { modules } });
}

export async function fetchAdminSystem() {
  return apiFetch("/admin/settings/system");
}

export async function saveAdminSystem(system) {
  return apiFetch("/admin/settings/system", { method: "PUT", body: { system } });
}

export async function fetchAdminMaintenance() {
  return apiFetch("/admin/settings/maintenance");
}

export async function saveAdminMaintenance(maintenance) {
  return apiFetch("/admin/settings/maintenance", { method: "PUT", body: { maintenance } });
}

export async function fetchAdminRoles() {
  return apiFetch("/admin/settings/roles");
}

export async function saveAdminRoles(roles) {
  return apiFetch("/admin/settings/roles", { method: "PUT", body: { roles } });
}

export async function fetchAdminIntegrations() {
  return apiFetch("/admin/settings/integrations");
}

export async function fetchAdminPlansConfig() {
  return apiFetch("/admin/settings/plans");
}

export async function fetchAdminAiCredits() {
  return apiFetch("/admin/settings/ai-credits");
}
