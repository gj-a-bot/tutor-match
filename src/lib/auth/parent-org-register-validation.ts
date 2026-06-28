export function validateParentOrgRegistrationFields(input: {
  orgCertEnabled: boolean;
  orgName: string;
  hasLicense: boolean;
  hasAuthorization: boolean;
}): string | null {
  if (!input.orgCertEnabled) return null;
  if (!input.orgName) return "请填写机构名称";
  if (input.orgName.length > 100) return "机构名称不能超过 100 字";
  if (!input.hasLicense) return "请上传营业执照";
  if (!input.hasAuthorization) return "请上传盖章后的授权委托书";
  return null;
}
