import { products } from "@/lib/xingyueyang";

export const points = [
  {
    id: "coal",
    label: "输煤",
    name: "输煤皮带",
    en: "Coal handling",
    x: 239,
    y: 358,
    line: "M82 415L257 352 446 267",
    caption: "煤质随来煤批次变化，先从输煤皮带观察。",
    text: "原煤经皮带送入煤仓。把煤质变化与输送时间、来煤批次对齐，方便现场人员追溯不同批次的差异。",
    item: products[0],
    target: "入炉煤煤质",
    prepare: ["皮带宽度与带速", "煤层厚度范围", "现有采样及化验方式"],
  },
  {
    id: "mill",
    label: "制粉",
    name: "磨煤与送粉",
    en: "Pulverizing",
    x: 493,
    y: 376,
    line: "M492 282V382L557 373V332L623 321 674 348 744 337",
    caption: "从磨煤机出口，沿送粉管道追踪风粉输送。",
    text: "煤被磨细后，由气流送往燃烧器。对比不同支路时，需要先对应管道编号、弯头位置和运行工况。",
    item: products[1],
    target: "送粉管道中的风粉输送状态",
    prepare: ["磨煤机及支路数量", "管径与可用直管段", "现场温度与通信接口"],
  },
  {
    id: "boiler",
    label: "燃烧",
    name: "锅炉与蒸汽",
    en: "Steam generation",
    x: 787,
    y: 249,
    line: "M744 337L796 329V221L841 214 917 248V320",
    caption: "煤粉在炉膛内燃烧，热量经受热面传给水和蒸汽。",
    text: "锅炉把燃料释放的热量传递给工质，产生驱动汽轮机的蒸汽。要了解进入炉膛前的燃料输送情况，可回到制粉环节查看送粉管道测点。",
    related: 1,
  },
  {
    id: "turbine",
    label: "汽轮机",
    name: "汽轮机油路",
    en: "Turbine lubrication",
    x: 990,
    y: 345,
    line: "M917 320L930 363 1111 334",
    caption: "蒸汽驱动转子，润滑油在轴承与供油系统之间循环。",
    text: "润滑油帮助轴承保持润滑并带走热量。跟踪油液变化时，需要区分供油与回油位置，并结合油品牌号和机组工况解读。",
    item: products[2],
    target: "汽轮机润滑油",
    prepare: ["油品牌号与运行温度", "供油或回油取样点", "当前油样检测项目"],
  },
  {
    id: "grid",
    label: "发电",
    name: "发电与送出",
    en: "Power delivery",
    x: 1257,
    y: 389,
    line: "M1111 334L1176 366 1257 387 1355 363V247",
    caption: "发电机把轴上的机械能转为电能，经升压后送入电网。",
    text: "沿机组轴系向上游看，汽轮机与发电机共同完成从机械能到电能的转换。若关注转动设备的润滑状态，可回到汽轮机油路查看相关测点。",
    related: 3,
  },
];
export function draft(id: string | null) {
  const p = points.find((s) => s.id === id);
  if (!p?.item) return null;
  return {
    industry: "煤电",
    target: p.target,
    product: p.item.name,
    model: p.item.model,
    integration: null,
    projectIntent: true,
    requirement:
      "希望了解" +
      p.name +
      "的在线监测方案。\n" +
      p.prepare.map((k) => k + "：待补充").join("\n"),
  };
}
