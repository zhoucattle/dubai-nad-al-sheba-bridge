/**
 * Dubai Nad Al Sheba Cycling Bridge ("Sundial Bridge") — V2 True Dubai Compass
 * Coordinates: +X = East, +Y = Elevation, -Z = North (Burj Khalifa @ +273, 828, -2746)
 */

export const BRIDGE_SPECS = {
  coordinates: "25.1725°N, 55.2717°E",
  highway: "Al Khail Road (E44, 43° NE)",
  corridor: "Nad Al Sheba / District One (DXBike) ↔ Business Bay & Dubai Water Canal",
  existing: [
    { labelZh: "现状桥面外宽（含护栏）", labelEn: "Existing Outer Width (Parapet-to-Parapet)", value: "~6.0 m (5.8–6.2 m)" },
    { labelZh: "现状净通行宽度", labelEn: "Existing Clear Usable Width", value: "~5.0–5.4 m (3.2m 骑行 + 2.0m 步行)" },
    { labelZh: "现状跨 E44 主跨长度", labelEn: "Existing Main Span over E44", value: "208 m (含Z字转角过渡)" },
    { labelZh: "现状 Z 形桥及引道总长", labelEn: "Total Structure Length (OSM Z-Ramps)", value: "~612 m (SE 130m + 主跨 208m + NW 265m)" },
    { labelZh: "桥下高速净空", labelEn: "Vertical Clearance over E44", value: "≥ 6.0–6.5 m (桥面高程 ~7.8 m)" },
    { labelZh: "桥下 E44 车道（卫星影像核验）", labelEn: "E44 Lanes Below (Satellite-Verified)", value: "22 车道：集散 3 + 主线 6 | 中央分隔带 | 主线 6 + 5 + 辅路 2（Esri 0.27 m/px）" },
    { labelZh: "车道宽度与分隔带", labelEn: "Lane Width & Medians", value: "车道 ~3.4–3.5 m · 分隔带 6–9.5 m · 东侧沙丘隔离带 ~22 m · 高速总宽 ~135 m" }
  ],
  proposed: [
    { labelZh: "改造后主跨外宽", labelEn: "Renovated Main Span Outer Width", value: "~10.0 m (净宽 8.6–9.2 m)" },
    { labelZh: "四分区流线断面", labelEn: "4-Zone Fast Current Deck", value: "1.6m 人行 + 2.5m×2 双向骑行 + 1.6m 人行" },
    { labelZh: "西侧日落观景挑台", labelEn: "West Sunset Viewing Prow", value: "展宽至 ~22 m 悬挑锐角 + 遮阳罩" },
    { labelZh: "东侧日出观景剧场", labelEn: "East Sunrise Amphitheater", value: "展宽至 ~24 m 6级柚木阶梯 + 星纹窗花" },
    { labelZh: "中央日晷拱形观景框", labelEn: "Central Sundial Arch Height", value: "高 ~20.6 m（跨度 ~31 m · 23 根拉索锚固于两侧护板）" },
    { labelZh: "覆土 DXBIKE 驿站与坡道", labelEn: "Earth-Sheltered DXBIKE & Ramp", value: "下沉圆形广场 + S形下行坡道 + 7层沙丘绿地" },
    { labelZh: "真实现场城市地标坐标", labelEn: "True Context Alignment", value: "哈利法塔 828m（北 2.74 km · 东 0.27 km）· 迪拜运河 (北1.4km)" },
    { labelZh: "拱与护板一体化", labelEn: "Integrated Arch & Parapet", value: "拱壳由两侧 1.1 m 白色实体护板连续生长而出，斜跨桥面 ~51 m，拱顶距路面 ~20 m" },
    { labelZh: "两端城市衔接（卫星影像核验）", labelEn: "City Links at Both Ends (Satellite-Verified)", value: "坡道落地后接入 RTA 红色双向自行车道 3.0 m + 2.2 m 人行道：东南侧沿住区边缘向东北/西南延伸，西北侧沿 E44 匝道向东北延伸" },
    { labelZh: "E44 实际线形", labelEn: "E44 True Alignment", value: "按 OSM 与卫星影像实测中线建模，桥位两侧各 ~1.7 km：东北端向东弯，西南端过立交后向南弯" }
  ]
};

export const RENDERS = [
  {
    id: "night_pulse_skyline",
    file: "./assets/renders/night_pulse_skyline.jpg",
    thumb: "./assets/renders/thumbs/night_pulse_skyline.jpg",
    slide: "Slide 26 · 前夜天际线",
    titleZh: "Night Pulse · 迪拜天际线前夜流光",
    titleEn: "Night Pulse · Blue-Hour Skyline Vista",
    descZh: "入夜前夕（Blue Hour），西翼呈现青蓝光脉、东翼流淌暖金光线，跨越E44阿尔凯尔高速，与远处828米哈利法塔及商业湾运河天际线遥相呼应。",
    descEn: "Blue-hour dual-tone lighting traces the Z-shaped ribbon across Al Khail Road (E44), framing Downtown Dubai and the 828m Burj Khalifa."
  },
  {
    id: "night_pulse_aerial",
    file: "./assets/renders/night_pulse_aerial.jpg",
    thumb: "./assets/renders/thumbs/night_pulse_aerial.jpg",
    slide: "Slide 25 · 夜间鸟瞰",
    titleZh: "Night Pulse · 半蓝半金双色鸟瞰全貌",
    titleEn: "Night Pulse · Half-Cyan Half-Gold Aerial",
    descZh: "以“流光城市会客厅”串联高速车流与慢行系统，青蓝与暖金LED随桥体Z形飘带渐变交汇，成为夜间清晰可辨的城市慢行地标。",
    descEn: "Cyan west wing meets warm amber-gold east wing at the Sundial Arch, turning the overpass into a navigable nighttime urban beacon."
  },
  {
    id: "aerial_sunset",
    file: "./assets/renders/aerial_sunset.jpg",
    thumb: "./assets/renders/thumbs/aerial_sunset.jpg",
    slide: "Slide 21 · 日落鸟瞰",
    titleZh: "日落金辉 · Z形全桥与7层台地公园",
    titleEn: "Golden Hour · Aerial Overview & Terraced Park",
    descZh: "保留原有Z形跨高速走线并大幅柔和雕塑化处理，增设下行坡道串联东南角层叠绿丘沙丘公园与覆土DXBIKE骑行驿站。",
    descEn: "Sculpted Z-ribbon above E44 with a branch ramp descending into the 7-tier desert-oasis dune park and earth-sheltered DXBIKE center."
  },
  {
    id: "slow_current_platform",
    file: "./assets/renders/slow_current_platform.jpg",
    thumb: "./assets/renders/thumbs/slow_current_platform.jpg",
    slide: "Slide 23 · 慢流观景",
    titleZh: "Slow Current · 日出阶梯看台与覆土驿站",
    titleEn: "Slow Current · Stepped Viewing Plaza & DXBIKE",
    descZh: "桥面东侧大幅展宽至约24米，设置6级弧形柚木看台与星纹镂空遮阳罩；人们坐在台阶上眺望城市，下方坡道直通覆土DXBIKE服务中心。",
    descEn: "East bridge flares to ~24 m with 6-tier teak seating under a perforated canopy, people gathering on the steps above the sunken DXBIKE hub."
  },
  {
    id: "fast_current_cyclists",
    file: "./assets/renders/fast_current_cyclists.jpg",
    thumb: "./assets/renders/thumbs/fast_current_cyclists.jpg",
    slide: "Slide 22 · 快流骑行",
    titleZh: "Fast Current · 5米双向竞速骑行道",
    titleEn: "Fast Current · Dedicated 5.0m Two-Way Cycle Track",
    descZh: "快慢分流断面：中央5米双向高速骑行道（蓝灰运动沥青+白边线）与两侧暖橙色人行漫步道分离，保障高速骑行与驻足观景互不干扰。",
    descEn: "Separated Fast Current cycling deck (5.0 m two-way cerulean track) flanked by warm ochre pedestrian promenades and tilted white parapets."
  },
  {
    id: "climate_veil_detail",
    file: "./assets/renders/climate_veil_detail.jpg",
    thumb: "./assets/renders/thumbs/climate_veil_detail.jpg",
    slide: "Slide 24 · 气候面纱",
    titleZh: "Climate Veil · 阿拉伯星纹镂空窗花罩棚",
    titleEn: "Climate Veil · Arabian Mashrabiya Lattice Detail",
    descZh: "结合迪拜气候，在两侧慢流观景平台与护栏外立面设置变密度金属镂空星纹窗花，白天投下斑驳光影，夜间透出蓝金光晕。",
    descEn: "Perforated metallic canopy & parapet skirts inspired by traditional Islamic Mashrabiya star geometry."
  },
  {
    id: "sunrise_vista",
    file: "./assets/renders/sunrise_vista.jpg",
    thumb: "./assets/renders/thumbs/sunrise_vista.jpg",
    slide: "Slide 27 · 晨曦视角",
    titleZh: "晨曦破晓 · 高速公路仰视日晷拱框",
    titleEn: "Sunrise Rendering · Expressway Low-Angle Vista",
    descZh: "清晨第一缕阳光穿过拱形取景框与东侧台地，远眺圆柱形地标塔与城市天际线。",
    descEn: "First light rising beside the parabolic arch along Al Khail Road."
  },
  {
    id: "sunset_vista",
    file: "./assets/renders/sunset_vista.jpg",
    thumb: "./assets/renders/sunset_vista.jpg",
    slide: "Slide 28 · 日落视角",
    titleZh: "落日余晖 · 拱圈框景与城市剪影",
    titleEn: "Sunset Rendering · Sundial Arch Framing",
    descZh: "傍晚落日穿过中央张弦拱圈与21根斜拉钢索，在桥面上拉出金色光柱。",
    descEn: "Setting sun aligns directly inside the parabolic viewing frame and tension cables."
  },
  {
    id: "white_maquette",
    file: "./assets/renders/white_maquette.jpg",
    thumb: "./assets/renders/thumbs/white_maquette.jpg",
    slide: "Slide 22 · 建筑白模",
    titleZh: "结构形体推敲 · 纯白建筑实体模型",
    titleEn: "Architectural Clay Maquette · Form Study",
    descZh: "整体采用连续流体空气动力学箱梁壳体与门式渐变桥墩，在满足E44高速净空的同时实现轻盈飘逸的造型统一。",
    descEn: "Pure white spatial study highlighting the continuous ribbon soffit, flared viewing cantilevers, and organic dune park grading."
  }
  ,{
    id: "v6_01_sunset_highway", group: "blender",
    file: "./assets/renders/v6_01_sunset_highway.jpg", thumb: "./assets/renders/thumbs/v6_01_sunset_highway.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 落日下的 E44 车行视角", titleEn: "Blender Render · Sunset Drive on E44",
    descZh: "按卫星影像核验的 22 车道断面建模，落日从桥后西南方向落下，连续拱壳与两侧白色护板一体成形。",
    descEn: "Satellite-verified 22-lane E44 cross-section; the sun sets behind the bridge as the arch grows out of the white parapets."
  },
  {
    id: "v6_02_cyclist_arch", group: "blender",
    file: "./assets/renders/v6_02_cyclist_arch.jpg", thumb: "./assets/renders/thumbs/v6_02_cyclist_arch.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 桥面骑行穿越日晷拱", titleEn: "Blender Render · Riding Through the Sundial Arch",
    descZh: "骑行者视角：拱脚从两侧护板顺滑升起，21 根吊索扇形汇向桥面中线。",
    descEn: "Rider's eye view: arch feet rise seamlessly from the parapets, 21 hangers fan to the deck centreline."
  },
  {
    id: "v6_03_sunset_aerial", group: "blender",
    file: "./assets/renders/v6_03_sunset_aerial.jpg", thumb: "./assets/renders/thumbs/v6_03_sunset_aerial.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 日落鸟瞰", titleEn: "Blender Render · Sunset Aerial",
    descZh: "Z 形桥体、东西两翼窗花遮阳罩与东南侧沙丘公园、DXBIKE 驿站的整体关系。",
    descEn: "The Z-shaped ribbon, both mashrabiya canopies and the SE dune park with the DXBIKE hub."
  },
  {
    id: "v6_04_night_aerial", group: "blender",
    file: "./assets/renders/v6_04_night_aerial.jpg", thumb: "./assets/renders/thumbs/v6_04_night_aerial.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 夜间鸟瞰 Night Pulse", titleEn: "Blender Render · Night Pulse Aerial",
    descZh: "西翼青蓝、东翼暖金的双色光带，与高速车流光轨交织。",
    descEn: "Cyan west wing and amber east wing light lines interlace with highway light trails."
  },
  {
    id: "v6_05_sunrise_skyline", group: "blender",
    file: "./assets/renders/v6_05_sunrise_skyline.jpg", thumb: "./assets/renders/thumbs/v6_05_sunrise_skyline.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 清晨与哈利法塔天际线", titleEn: "Blender Render · Sunrise & Burj Khalifa Skyline",
    descZh: "哈利法塔按真实坐标（桥北 2.74 km）与 828 m 高度建模，晨光自东南方向照亮桥体。",
    descEn: "Burj Khalifa placed at its true position (2.74 km north) and 828 m height, lit by the south-east morning sun."
  },
  {
    id: "v6_06_night_highway", group: "blender",
    file: "./assets/renders/v6_06_night_highway.jpg", thumb: "./assets/renders/thumbs/v6_06_night_highway.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 夜间高速视角", titleEn: "Blender Render · Night Highway View",
    descZh: "夜间从高速车道仰望，拱壳灯带与护板踢脚灯勾勒桥体轮廓。",
    descEn: "From the carriageway at night, arch LED grooves and parapet toe lights outline the bridge."
  },
  {
    id: "v6_07_east_plaza_sunset", group: "blender",
    file: "./assets/renders/v6_07_east_plaza_sunset.jpg", thumb: "./assets/renders/thumbs/v6_07_east_plaza_sunset.jpg",
    slide: "Blender Cycles · V6",
    titleZh: "Blender 渲染 · 落日俯瞰主跨与日晷拱", titleEn: "Blender Render · Sunset over the Main Span & Arch",
    descZh: "从东翼上空回望：一体化拱壳跨越 22 车道高速，西翼窗花遮阳罩在落日中透光。",
    descEn: "Looking back from the east wing: the integrated arch spans 22 lanes while the west mashrabiya canopy glows at sunset."
  },
  {
    id: "v6_08_under_arch_cables", group: "blender",
    file: "./assets/renders/v6_08_under_arch_cables.jpg", thumb: "./assets/renders/thumbs/v6_08_under_arch_cables.jpg",
    slide: "Blender Cycles · V10",
    titleZh: "Blender 渲染 · 拱下步行视角（拉索锚于两侧护板）", titleEn: "Blender Render · Under the Arch (Cables on Both Parapets)",
    descZh: "23 根拉索全部锚固在两侧护板顶部，桥面人行与骑行通道完全无遮挡。",
    descEn: "All 23 cables land on the tops of both parapets, keeping the walking and cycling lanes completely clear."
  },
  {
    id: "ppt_site_aerial", group: "site",
    file: "./assets/renders/ppt_site_aerial.jpg", thumb: "./assets/renders/thumbs/ppt_site_aerial.jpg",
    slide: "PPT · 现状",
    titleZh: "现状 · 跨 Al Khail 路的 Z 形骑行桥", titleEn: "Existing · Z-Shaped Cycle Bridge over Al Khail Rd",
    descZh: "PPT 现状航拍：改造前的线状骑行桥横跨十余条车道的 E44 高速。",
    descEn: "Bid PPT aerial of the existing linear cycle bridge spanning the multi-lane E44."
  },
  {
    id: "ppt_context_3d", group: "site",
    file: "./assets/renders/ppt_context_3d.jpg", thumb: "./assets/renders/thumbs/ppt_context_3d.jpg",
    slide: "PPT · 区位",
    titleZh: "区位 · 商业湾运河与哈利法塔", titleEn: "Context · Business Bay Canal & Burj Khalifa",
    descZh: "PPT 区域三维影像：迪拜运河、商业湾高层簇群与项目所在片区。",
    descEn: "Bid PPT 3D context of the Dubai Water Canal, Business Bay towers and the project district."
  },
  {
    id: "ppt_context_3d_b", group: "site",
    file: "./assets/renders/ppt_context_3d_b.jpg", thumb: "./assets/renders/thumbs/ppt_context_3d_b.jpg",
    slide: "PPT · 区位",
    titleZh: "区位 · 运河与高速路网", titleEn: "Context · Canal & Highway Network",
    descZh: "PPT 区域三维影像：运河沿线与 E11 / E44 高速路网关系。",
    descEn: "Bid PPT 3D context showing the canal corridor and the E11 / E44 network."
  },
  {
    id: "ppt_white_massing", group: "site",
    file: "./assets/renders/ppt_white_massing.jpg", thumb: "./assets/renders/thumbs/ppt_white_massing.jpg",
    slide: "PPT · 白模",
    titleZh: "片区白模鸟瞰", titleEn: "District White Massing Aerial",
    descZh: "PPT 片区白模：哈利法塔、运河、高速路与改造桥的空间关系。",
    descEn: "Bid PPT white massing of Burj Khalifa, the canal, highways and the bridge."
  },
  {
    id: "ppt_night_corridor", group: "site",
    file: "./assets/renders/ppt_night_corridor.jpg", thumb: "./assets/renders/thumbs/ppt_night_corridor.jpg",
    slide: "PPT · 慢行廊道",
    titleZh: "夜间慢行廊道系统", titleEn: "Night Slow-Mobility Corridor",
    descZh: "PPT 夜景分析：以运河为脉络的慢行系统串联三座桥梁。",
    descEn: "Bid PPT night analysis: the canal-led slow-mobility network linking three bridges."
  }
];

// Bridge-local (lx, ly, lz) -> True Compass Three.js (x, y_up, z) matching OSM ROT_DEG = -41
const C41 = Math.cos((41 * Math.PI) / 180);
const S41 = Math.sin((41 * Math.PI) / 180);
function rotLocal(lx, ly, lz) {
  const x = +(lx * C41 + ly * S41).toFixed(2);
  const z = +(lx * S41 - ly * C41).toFixed(2);
  return [x, lz, z];
}

export const HOTSPOTS = [
  {
    id: "fast-current",
    num: "01",
    pos: rotLocal(-14, 0, 10.6),
    camPos: rotLocal(-48, -16, 17),
    camTarget: rotLocal(6, 0, 9.5),
    tagZh: "01 FAST CURRENT",
    titleZh: "竞速骑行主廊道 · 5.0m 双向赛道",
    titleEn: "Fast Current · 5.0m Two-Way Cycle Deck",
    descZh: "将原有约6米混行断面拓宽至约10米：中间5米独立双向骑行道配合两侧1.6米慢行观景步道，消除人车交织。",
    descEn: "Expanded from ~6.0 m existing width to ~10.0 m: central 5.0 m dual cycle lanes separated from twin 1.6 m pedestrian promenades.",
    renderIds: ["fast_current_cyclists", "white_maquette"]
  },
  {
    id: "sundial-arch",
    num: "02",
    pos: rotLocal(-12, 2, 20.6),
    camPos: rotLocal(-22, -118, 12),
    camTarget: rotLocal(-12, 2, 13.5),
    tagZh: "02 VIEWING FRAME",
    titleZh: "中央日晷拱框 · ~20m 跨河波浪拱门",
    titleEn: "Sundial Arch · ~20m Viewing Frame",
    descZh: "跨度约31米、顶点高~20.6米的流体抛物线波浪拱门与23根锚固于两侧护板的细拉索构成“城市日晷”，在E44高速上框出日出日落与城市地标。",
    descEn: "50 m span sculpted wave-arch rising ~20 m above grade with 23 tension hangers—framing sunrise, sunset, and Dubai skyline.",
    renderIds: ["sunset_vista", "sunrise_vista"]
  },
  {
    id: "slow-current",
    num: "03",
    pos: rotLocal(76, -8, 10.6),
    camPos: rotLocal(72, -118, 22),
    camTarget: rotLocal(76, -8, 9.5),
    tagZh: "03 SLOW CURRENT",
    titleZh: "东侧日出观景剧场 · 阶梯看台",
    titleEn: "Slow Current · East Sunrise Amphitheater",
    descZh: "东侧转角向南大幅展宽，设多级弧形柚木观景台阶与驻车区，骑行者与游客可坐看迪拜运河与天际线。",
    descEn: "Flared southeast viewing amphitheater with curved teak stepped seating, figures, and parked bicycles.",
    renderIds: ["slow_current_platform", "aerial_sunset"]
  },
  {
    id: "climate-veil",
    num: "04",
    pos: rotLocal(86, -12, 13.0),
    camPos: rotLocal(66, -78, 20.5),
    camTarget: rotLocal(78, -10, 10.8),
    tagZh: "04 CLIMATE VEIL",
    titleZh: "气候面纱 · 阿拉伯星纹窗花罩棚",
    titleEn: "Climate Veil · Mashrabiya Lattice Canopy",
    descZh: "双曲流线型遮阳罩与外侧护栏立面均融入迪拜传统Mashrabiya几何星纹窗花，遮阴透气并映衬蓝金夜间泛光。",
    descEn: "Double-curved metallic shade canopy & perforated parapet skirt with Islamic geometric star perforations.",
    renderIds: ["climate_veil_detail", "slow_current_platform"]
  },
  {
    id: "night-pulse",
    num: "05",
    pos: rotLocal(-78, 12, 11.5),
    camPos: [-125, 48, 220],
    camTarget: [40, 12, -260],
    tagZh: "05 NIGHT PULSE",
    titleZh: "前夜脉动 · 西青蓝东暖金双色光带",
    titleEn: "Night Pulse · Half-Cyan Half-Gold Blue Hour",
    descZh: "入夜前夕，西侧日落端泛起冷青蓝光晕，东侧日出端流淌暖琥珀金光线，与828米哈利法塔及迪拜运河夜景交相辉映。",
    descEn: "West sunset prow bathes in cool cyan while the east plaza radiates warm amber gold against the 828m Burj Khalifa skyline.",
    renderIds: ["night_pulse_skyline", "night_pulse_aerial"]
  },
  {
    id: "dxbike-park",
    num: "06",
    pos: rotLocal(86, -34, 6.2),
    camPos: rotLocal(72, -118, 24),
    camTarget: rotLocal(84, -22, 6.5),
    tagZh: "06 DXBIKE OASIS",
    titleZh: "下行坡道 · 层叠绿丘与 DXBIKE 广场",
    titleEn: "Branch Ramp · Terraced Park & DXBIKE Oasis",
    descZh: "由主桥分叉出S形下行坡道穿过沙丘绿化台地，直达覆盖在绿丘之下的下沉式椭圆广场与 DXBIKE 骑行服务中心。",
    descEn: "Graceful curved ramp descends through sinuous dune terraces into the sunken oval plaza and DXBIKE cycling hub.",
    renderIds: ["aerial_sunset", "slow_current_platform"]
  }
];

// Orbit pivot = centre of the sundial arch (three.js coords: x, y-up, z = -north).
// Every orbit view (manual drag and auto-rotate) revolves around this point.
export const ARCH_PIVOT = [-12.8, 14.0, -10.4];

// Camera placed on the ray pivot -> subject, beyond the subject, so a detail
// sits in the foreground while the view still orbits around the arch.
function frameFrom(subject, dist, lift) {
  const dx = subject[0] - ARCH_PIVOT[0];
  const dz = subject[2] - ARCH_PIVOT[2];
  const l = Math.hypot(dx, dz) || 1;
  return [+(subject[0] + (dx / l) * dist).toFixed(2), subject[1] + lift, +(subject[2] + (dz / l) * dist).toFixed(2)];
}

export const CAMERA_PRESETS = [
  { id: "aerial", labelZh: "全桥鸟瞰", labelEn: "Aerial", pos: rotLocal(70, -205, 98), target: ARCH_PIVOT },
  { id: "drive", labelZh: "车行视角", labelEn: "Drive E44", follow: "drive" },
  { id: "ride", labelZh: "骑行视角", labelEn: "Ride Deck", follow: "ride" },
  { id: "walk", labelZh: "步行视角", labelEn: "Walk", follow: "walk" },
  { id: "skyline", labelZh: "天际夜景", labelEn: "Skyline", pos: [-120, 58, 240], target: ARCH_PIVOT },
  { id: "masterplan", labelZh: "城市总图", labelEn: "Urban Plan", pos: [-1350, 1050, 1500], target: ARCH_PIVOT },
  { id: "highway", labelZh: "高速仰视", labelEn: "E44 Vista", pos: rotLocal(-30, -150, 6.5), target: ARCH_PIVOT },
  { id: "west_view", labelZh: "西侧视角", labelEn: "West View", pos: rotLocal(-150, 95, 66), target: rotLocal(-45, -5, 0) },
  { id: "east_view", labelZh: "东侧视角", labelEn: "East View", pos: rotLocal(190, -60, 66), target: rotLocal(45, -24, 0) },
  { id: "mashrabiya", labelZh: "窗花特写", labelEn: "Mashrabiya", pos: rotLocal(78.3, 12.7, 12.8), target: rotLocal(91.7, 21.1, 10.2) },
  { id: "dxbike", labelZh: "DXBIKE驿站", labelEn: "DXBIKE Hub", pos: [-14, 32, 88], target: [50, 3, 74] }
];

export const MOOD_PRESETS = {
  night: {
    id: "night",
    labelZh: "前夜流光",
    labelEn: "Blue Hour",
    skyTop: "#0a1430",
    skyMid: "#1a2a52",
    skyHorizon: "#3e5480",
    fogColor: "#17233f",
    fogDensity: 0.00014,
    sunColor: "#94b8ff",
    sunIntensity: 0.16,
    sunPos: [-220, 140, 180],
    hemiSky: "#6f8fc4",
    hemiGround: "#2a2630",
    hemiIntensity: 0.34,
    envIntensity: 0.24,
    exposure: 1.0,
    bloomStrength: 0.85,
    bloomThreshold: 0.78,
    ledIntensity: 2.4,
    canopyGlow: 1.7,
    starOpacity: 0.55,
    trafficGlow: 1.0,
    cityWinGlow: 0.42,
    canalGlow: 2.2,
    pointWash: 1.0,
    shellSideGlow: 0.38,
    bloomRadius: 0.55
  },
  sunset: {
    id: "sunset",
    labelZh: "日落金辉",
    labelEn: "Golden Sunset",
    skyTop: "#1a1b36",
    skyMid: "#82454e",
    skyHorizon: "#ff9e53",
    fogColor: "#8a6a64",
    fogDensity: 0.00018,
    sunColor: "#ffb066",
    sunIntensity: 3.0,
    sunPos: [-520, 95, -80],
    hemiSky: "#f2c2a0",
    hemiGround: "#3b2c26",
    hemiIntensity: 1.08,
    envIntensity: 0.84,
    exposure: 1.02,
    bloomStrength: 0.28,
    bloomThreshold: 0.86,
    ledIntensity: 0.60,
    canopyGlow: 0.04,
    starOpacity: 0.0,
    trafficGlow: 0.45,
    cityWinGlow: 0.28,
    canalGlow: 0.65,
    pointWash: 0.25
  },
  sunrise: {
    id: "sunrise",
    labelZh: "晨曦破晓",
    labelEn: "Dawn Mist",
    skyTop: "#12294b",
    skyMid: "#4d7499",
    skyHorizon: "#ffbc82",
    fogColor: "#5c7791",
    fogDensity: 0.00019,
    sunColor: "#ffd099",
    sunIntensity: 2.65,
    sunPos: [480, 110, -160],
    hemiSky: "#8fb8e6",
    hemiGround: "#3d3935",
    hemiIntensity: 1.08,
    envIntensity: 0.88,
    exposure: 1.04,
    bloomStrength: 0.20,
    bloomThreshold: 0.90,
    ledIntensity: 0.42,
    canopyGlow: 0.05,
    starOpacity: 0.06,
    trafficGlow: 0.35,
    cityWinGlow: 0.16,
    canalGlow: 0.45,
    pointWash: 0.15
  },
  maquette: {
    id: "maquette",
    labelZh: "建筑白模",
    labelEn: "Clay Maquette",
    skyTop: "#1a202b",
    skyMid: "#242b38",
    skyHorizon: "#313a4b",
    fogColor: "#222936",
    fogDensity: 0.00012,
    sunColor: "#ffffff",
    sunIntensity: 2.25,
    sunPos: [220, 320, 220],
    hemiSky: "#dce6f5",
    hemiGround: "#4d525c",
    hemiIntensity: 1.08,
    envIntensity: 0.72,
    exposure: 1.0,
    bloomStrength: 0.04,
    bloomThreshold: 0.98,
    ledIntensity: 0.08,
    canopyGlow: 0.0,
    starOpacity: 0.0,
    trafficGlow: 0.12,
    cityWinGlow: 0.0,
    canalGlow: 0.15,
    pointWash: 0.0
  }
};

export const MATERIAL_THEMES = {
  uhpc: {
    id: "uhpc",
    labelZh: "珍珠白UHPC+香槟铝格栅",
    labelEn: "Pearl UHPC + Champagne",
    swatch: "linear-gradient(135deg, #f3f1ec 50%, #d8c29d 50%)",
    shellColor: "#f2f0eb",
    shellMetal: 0.08,
    shellRough: 0.26,
    canopyColor: "#ebe2d2",
    canopyMetal: 0.55,
    canopyRough: 0.26,
    steelColor: "#cfd5de",
    clayOverride: false
  },
  titanium: {
    id: "titanium",
    labelZh: "拉丝钛金属+鎏金星纹",
    labelEn: "Brushed Titanium + Gold",
    swatch: "linear-gradient(135deg, #7e8a99 50%, #e5b762 50%)",
    shellColor: "#9aa6b5",
    shellMetal: 0.78,
    shellRough: 0.24,
    canopyColor: "#f0c674",
    canopyMetal: 0.85,
    canopyRough: 0.22,
    steelColor: "#e4e8ef",
    clayOverride: false
  },
  sandstone: {
    id: "sandstone",
    labelZh: "迪拜沙漠砂岩+古铜",
    labelEn: "Desert Sandstone + Bronze",
    swatch: "linear-gradient(135deg, #d7be9b 50%, #8b5e3c 50%)",
    shellColor: "#d8c3a5",
    shellMetal: 0.04,
    shellRough: 0.58,
    canopyColor: "#b98456",
    canopyMetal: 0.65,
    canopyRough: 0.34,
    steelColor: "#a8835e",
    clayOverride: false
  },
  plaster: {
    id: "plaster",
    labelZh: "纯白实体推敲模型",
    labelEn: "Pure Plaster Model",
    swatch: "linear-gradient(135deg, #ffffff 50%, #d2d6de 50%)",
    shellColor: "#f5f5f5",
    shellMetal: 0.0,
    shellRough: 0.65,
    canopyColor: "#eceef2",
    canopyMetal: 0.05,
    canopyRough: 0.55,
    steelColor: "#d9dde3",
    clayOverride: true
  }
};
