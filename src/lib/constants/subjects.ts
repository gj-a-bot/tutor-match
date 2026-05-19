/** 方向分类：以家教/学业为主，兼顾技能与成长（分组仅用于展示） */
export const SUBJECT_GROUPS = [
  {
    label: "学科辅导",
    items: [
      "数学",
      "英语",
      "物理",
      "化学",
      "语文",
      "生物",
      "历史",
      "地理",
      "政治",
    ],
  },
  {
    label: "语言提升",
    items: ["英语口语", "日语", "雅思", "托福"],
  },
  {
    label: "技能兴趣",
    items: [
      "编程",
      "AI工具",
      "PPT",
      "摄影",
      "视频剪辑",
      "绘画",
      "钢琴",
    ],
  },
  {
    label: "学业成长",
    items: ["考研经验", "大学生课程答疑", "学习习惯培养"],
  },
] as const;

export const SUBJECTS = SUBJECT_GROUPS.flatMap((g) => g.items);

export type Subject = (typeof SUBJECTS)[number];
