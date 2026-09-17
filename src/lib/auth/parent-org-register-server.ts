import type { SupabaseClient } from "@supabase/supabase-js";
import {
  parseOrgCertFormFile,
  uploadOrgCertWithFallback,
} from "@/lib/org/org-cert-upload-server";
import { validateParentOrgRegistrationFields } from "@/lib/auth/parent-org-register-validation";

export { validateParentOrgRegistrationFields };

export function parseParentOrgRegistrationForm(formData: FormData) {
  const orgCertEnabled = String(formData.get("orgCertEnabled") ?? "") === "1";
  const orgName = String(formData.get("orgName") ?? "").trim();
  const license = parseOrgCertFormFile(formData, "licenseFile");
  const authorization = parseOrgCertFormFile(formData, "authorizationFile");
  return { orgCertEnabled, orgName, license, authorization };
}

export function parseParentOrgCertSubmitForm(formData: FormData) {
  const orgName = String(formData.get("orgName") ?? "").trim();
  const license = parseOrgCertFormFile(formData, "licenseFile");
  const authorization = parseOrgCertFormFile(formData, "authorizationFile");
  return { orgName, license, authorization };
}

export async function saveParentOrgCertification(
  admin: SupabaseClient,
  input: {
    userId: string;
    orgName: string;
    licenseBlob: Blob;
    licenseFileName: string;
    authorizationBlob: Blob;
    authorizationFileName: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const licenseUpload = await uploadOrgCertWithFallback(
    admin,
    input.userId,
    "license",
    input.licenseBlob,
    input.licenseFileName
  );
  if (licenseUpload.error) {
    return { ok: false, error: licenseUpload.error };
  }

  const authUpload = await uploadOrgCertWithFallback(
    admin,
    input.userId,
    "authorization",
    input.authorizationBlob,
    input.authorizationFileName
  );
  if (authUpload.error) {
    return { ok: false, error: authUpload.error };
  }

  const now = new Date().toISOString();
  const { error } = await admin
    .from("profiles")
    .update({
      org_name: input.orgName,
      display_name: input.orgName,
      org_license_path: licenseUpload.path,
      org_authorization_path: authUpload.path,
      org_cert_status: "pending",
      org_verified: false,
      org_cert_submitted_at: now,
      org_cert_reviewed_at: null,
      updated_at: now,
    })
    .eq("id", input.userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
