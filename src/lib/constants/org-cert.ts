/** 机构认证授权书模板（public/documents） */
export const ORG_AUTHORIZATION_TEMPLATE_URL =
  "/documents/org-authorization-template.docx";

export const ORG_CERT_INSTRUCTIONS = [
  "下载《授权委托书》模板，用 A4 纸打印；",
  "填写机构名称、被授权人信息及授权事项，加盖机构公章；",
  "将营业执照原件（或副本）与盖章后的授权书一并拍照或扫描；",
  "上传清晰、完整的 JPG/PNG 图片或 PDF 文件（单文件不超过 5MB）。",
] as const;

export const ORG_CERT_BENEFITS = [
  "注册后立即显示机构名称，进入机构工作台",
  "审核通过后可发布招聘/兼职（大学生可见）",
  "审核通过后可面向家长发布班课/托管等服务",
] as const;
