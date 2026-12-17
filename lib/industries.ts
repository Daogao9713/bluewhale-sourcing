// Public guidance only. Product availability is resolved by the catalogue or plant tour.
type Scenario = {
  id: string;
  name: string;
  scene: string;
  problem: string;
  steps: readonly [string, string, string];
  prepare: string;
};

export type Industry = Readonly<Scenario & { inquiryHref: string }>;

const scenarios: readonly Scenario[] = [
  {
    id: "refining",
    name: "炼油",
    scene: "油品取样与分析",
    problem: "两次化验之间，油品指标发生了变化。怎样找出变化对应的生产时段？",
    steps: [
      "选定一种油品和要跟踪的指标。",
      "对齐取样点、取样时间与实验室结果。",
      "若取样间隔过长，结合油温和取样条件评估在线分析。",
    ],
    prepare: "油品种类、取样位置、温度范围和实验室参照方法。",
  },
  {
    id: "chemical",
    name: "化工",
    scene: "反应过程中的组分变化",
    problem: "等到成品检验才发现组分偏差，在哪个环节增加测量更有帮助？",
    steps: [
      "列出原料、反应中间样和成品的目标组分。",
      "比对各环节的样品，定位最早出现偏差的工序。",
      "按工序时长和样品状态，比较定时取样与在线跟踪。",
    ],
    prepare: "工艺环节、样品状态、目标组分和期望的分析周期。",
  },
  {
    id: "coal-power",
    name: "煤电",
    scene: "输煤、送粉与机组润滑",
    problem: "要追溯来煤批次、比较送粉支路，还是观察汽轮机油液变化？",
    steps: [
      "按监测对象定位输煤皮带、送粉管道或汽轮机油路。",
      "在电厂导览中核对带速、管径或供回油位置。",
      "结合安装空间和通信接口，与工程人员确认测点及型号。",
    ],
    prepare: "监测对象、测点位置、可用安装空间和通信要求。",
  },
  {
    id: "pharma",
    name: "制药",
    scene: "原料鉴别与混合过程",
    problem: "需要在投料前核对原料，还是在混合过程中观察不同位置的样品差异？",
    steps: [
      "区分原料鉴别与混合均匀性评估。",
      "按现有检验流程，选取不同批次或位置的样品作对照。",
      "按取样限制和验证要求，评估离线检测或过程监测。",
    ],
    prepare: "样品形态、取样位置、检验流程和验证要求。",
  },
  {
    id: "tobacco",
    name: "烟草",
    scene: "输送线上的物料变化",
    problem: "不同批次的物料连续经过输送线，怎样将检测结果对应到具体批次？",
    steps: [
      "确定加工工序、物料形态与跟踪指标。",
      "记录批次切换时间、输送速度和取样位置。",
      "按批次持续时间，评估抽样频率是否足够或是否需要连续检测。",
    ],
    prepare: "物料形态、目标指标、输送速度和批次切换间隔。",
  },
  {
    id: "agriculture",
    name: "农业",
    scene: "作物水分检测",
    problem: "不同品种的作物集中到货，怎样安排水分检测才能跟上验收节奏？",
    steps: [
      "按作物品种和含水范围划分样品。",
      "统一样品处理方式，与现用水分测定方法比对。",
      "根据到货频率和检测地点，比较分批离线检测与输送线监测。",
    ],
    prepare: "作物品种、含水范围、样品处理方式和检测地点。",
  },
];

export const industries: readonly Industry[] = scenarios.map((scenario) => ({
  ...scenario,
  inquiryHref: "/inquiry?industry=" + encodeURIComponent(scenario.name),
}));
