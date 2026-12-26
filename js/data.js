/**
 * Dubai Nad Al Sheba Cycling Bridge ("Sundial Bridge") — V2 True Dubai Compass
 * Coordinates: +X = East, +Y = Elevation, -Z = North (Burj Khalifa @ +273, 828, -2746)
 */

export const BRIDGE_SPECS = {
  coordinates: "25.1725°N, 55.2717°E",
  highway: "Al Khail Road (E44, 43° NE)",
  corridor: "Nad Al Sheba / District One (DXBike) ↔ Business Bay & Dubai Water Canal",
  existing: [
    { labelZh: "现状桥面外宽（含护栏）", labelEn: "Existing Outer Width (Parapet-to-Parapet)", value: "~6.0 m (5.8–6.2 m)", valueEn: "~6.0 m (5.8–6.2 m)" },
    { labelZh: "现状净通行宽度", labelEn: "Existing Clear Usable Width", value: "~5.0–5.4 m (3.2m 骑行 + 2.0m 步行)", valueEn: "~5.0–5.4 m (3.2 m cycling + 2.0 m walking)" },
    { labelZh: "现状跨 E44 主跨长度", labelEn: "Existing Main Span over E44", value: "208 m (含Z字转角过渡)", valueEn: "208 m (with the Z-shaped corner transitions)" },
    { labelZh: "现状 Z 形桥及引道总长", labelEn: "Total Structure Length (OSM Z-Ramps)", value: "~612 m (SE 130m + 主跨 208m + NW 265m)", valueEn: "~612 m (SE 130 m + main span 208 m + NW 265 m)" },
    { labelZh: "桥下高速净空", labelEn: "Vertical Clearance over E44", value: "≥ 6.0–6.5 m (桥面高程 ~7.8 m)", valueEn: "≥ 6.0–6.5 m (deck level ~7.8 m)" },
    { labelZh: "桥下 E44 车道（卫星影像核验）", labelEn: "E44 Lanes Below (Satellite-Verified)", value: "22 车道：集散 3 + 主线 6 | 中央分隔带 | 主线 6 + 5 + 辅路 2（Esri 0.27 m/px）", valueEn: "22 lanes: collector 3 + main 6 | median | main 6 + 5 + service 2 (Esri 0.27 m/px)" },
    { labelZh: "车道宽度与分隔带", labelEn: "Lane Width & Medians", value: "车道 ~3.4–3.5 m · 分隔带 6–9.5 m · 东侧沙丘隔离带 ~22 m · 高速总宽 ~135 m", valueEn: "Lanes ~3.4–3.5 m · medians 6–9.5 m · east dune strip ~22 m · total ~135 m" }
  ],
  // measured in the client's model of 2026-12-25
  proposed: [
    { labelZh: "主跨桥面外宽", labelEn: "Main Span Outer Width", value: "~6.6 m（拱脚处 ~7.9 m）", valueEn: "~6.6 m (~7.9 m at the arch feet)" },
    { labelZh: "骑行道 / 隔离石 / 砖铺步道", labelEn: "Cycle Track / Kerb / Brick Walkway", value: "3.5 m / 0.4 m / 1.8 m", valueEn: "3.5 m / 0.4 m / 1.8 m" },
    { labelZh: "西侧观景台最宽处", labelEn: "West Terrace, Widest Point", value: "~22.9 m", valueEn: "~22.9 m" },
    { labelZh: "东侧观景剧场最宽处", labelEn: "East Theatre, Widest Point", value: "~19.7 m", valueEn: "~19.7 m" },
    { labelZh: "日晷拱顶", labelEn: "Sundial Arch Crown", value: "高出桥面 ~12.4 m · 离地 ~20.5 m · 无拉索", valueEn: "~12.4 m above deck · ~20.5 m above ground · no cables" },
    { labelZh: "镂空窗花", labelEn: "Pierced Lattice", value: "东翼 ~191 m + 西翼 ~118 m · 内外双层，间距 0.25 m · 约 18,750 个真实开孔 · 最高 ~6.5 m", valueEn: "East wing ~191 m + west wing ~118 m · two skins 0.25 m apart · about 18,750 real openings · up to ~6.5 m high" },
    { labelZh: "桥面标高", labelEn: "Deck Level", value: "主跨 ~8.2 m", valueEn: "Main span ~8.2 m" },
    { labelZh: "桥与引道中线总长", labelEn: "Centreline Length with Ramps", value: "~732 m（模型范围内）", valueEn: "~732 m (within the model)" },
    { labelZh: "连续灯带", labelEn: "Continuous Light Lines", value: "11 条 · 黄蓝 / 星光 / 纯白 / 纯蓝 四种方案", valueEn: "11 lines · gold & blue / starlight / white / blue" },
    { labelZh: "DXBIKE 驿站", labelEn: "DXBIKE Hub", value: "覆土屋面 + 弧形玻璃立面 + 下沉椭圆草坪", valueEn: "Planted roof + curved glass front + sunken oval lawn" },
    { labelZh: "城市坐标", labelEn: "Context Alignment", value: "哈利法塔 828 m（北 2.74 km · 东 0.27 km）· 迪拜运河北 1.4 km", valueEn: "Burj Khalifa 828 m (2.74 km N · 0.27 km E) · Dubai Canal 1.4 km N" }
  ]
};

// V30: the 27 renderings of 2026-12-26; `view` is the matching camera in the 3D scene
export const RENDERS = [
  {"id": "r30_aerial_day", "group": "day", "file": "./assets/renders/r30_aerial_day.jpg", "thumb": "./assets/renders/thumbs/r30_aerial_day.jpg", "slide": "00 · 日间鸟瞰", "slideEn": "Aerial · Day", "titleZh": "全桥日间鸟瞰", "titleEn": "Aerial of the Whole Bridge", "descZh": "Z 形桥体跨越 E44，东侧串联下沉椭圆草坪、DXBIKE 驿站和层叠沙丘公园。", "descEn": "The Z-shaped bridge crosses the E44 and ties the sunken oval lawn, DXBIKE hub and dune park together.", "view": {"pos": [40, 300, 330], "target": [20, 0, 30], "fov": 36, "mood": "sunrise"}},
  {"id": "r30_drive_sunrise", "group": "day", "file": "./assets/renders/r30_drive_sunrise.jpg", "thumb": "./assets/renders/thumbs/r30_drive_sunrise.jpg", "slide": "01 · 日出车行", "slideEn": "Sunrise · Driving", "titleZh": "日出车行视角", "titleEn": "Sunrise from the E44", "descZh": "清晨沿 E44 驶近，太阳刚好升到拱框之内。", "descEn": "Approaching along the E44 at dawn, the sun rises inside the arch.", "view": {"follow": "drive", "mood": "sunrise"}},
  {"id": "r30_sunrise_arch", "group": "day", "file": "./assets/renders/r30_sunrise_arch.jpg", "thumb": "./assets/renders/thumbs/r30_sunrise_arch.jpg", "slide": "02 · 日出", "slideEn": "Sunrise", "titleZh": "日出框景", "titleEn": "Sunrise Framed by the Arch", "descZh": "拱框像日晷一样，把日出定格在高速中央。", "descEn": "Like a sundial, the arch holds the sunrise over the centre of the highway.", "view": {"follow": "drive", "mood": "sunrise"}},
  {"id": "r30_west_corner", "group": "day", "file": "./assets/renders/r30_west_corner.jpg", "thumb": "./assets/renders/thumbs/r30_west_corner.jpg", "slide": "02 · 日出观景", "slideEn": "Sunrise · West Corner", "titleZh": "西侧转角观景台", "titleEn": "West Corner Terrace", "descZh": "西翼转角向外展宽，窗花护墙随桥体连续扭转。", "descEn": "The west corner widens outwards, its lattice wall twisting with the deck.", "view": {"pos": [-140, 36, -25], "target": [-52, 6, -42], "fov": 48, "mood": "sunrise"}},
  {"id": "r30_aerial_west", "group": "day", "file": "./assets/renders/r30_aerial_west.jpg", "thumb": "./assets/renders/thumbs/r30_aerial_west.jpg", "slide": "03 · 日出观景台", "slideEn": "Sunrise · Terrace", "titleZh": "西侧观景台与全桥", "titleEn": "West Terrace and the Bridge", "descZh": "从西北侧俯瞰，观景台、主跨、拱和东侧公园连成一线。", "descEn": "From the north-west: terrace, main span, arch and east park in one line.", "view": {"pos": [-85, 62, -165], "target": [-12, 4, 4], "fov": 44, "mood": "sunrise"}},
  {"id": "r30_wing_aerial", "group": "day", "file": "./assets/renders/r30_wing_aerial.jpg", "thumb": "./assets/renders/thumbs/r30_wing_aerial.jpg", "slide": "04 · 日出观景", "slideEn": "Sunrise · Wing", "titleZh": "西翼窗花近景鸟瞰", "titleEn": "West Wing Lattice from Above", "descZh": "镂空窗花沿外缘展开，内侧是木质阶梯看台。", "descEn": "The pierced lattice runs along the outer edge with timber steps inside.", "view": {"pos": [-98, 34, -135], "target": [-48, 7, -38], "fov": 48, "mood": "sunrise"}},
  {"id": "r30_deck_high", "group": "day", "file": "./assets/renders/r30_deck_high.jpg", "thumb": "./assets/renders/thumbs/r30_deck_high.jpg", "slide": "05 · 日出", "slideEn": "Sunrise · Deck", "titleZh": "日出时的桥面", "titleEn": "The Deck at Sunrise", "descZh": "蓝紫色骑行道、红砖步道和木质看台一路延伸到拱下。", "descEn": "Violet-blue track, red brick walkway and timber steps lead to the arch.", "view": {"pos": [-57.8, 16.7, -44.1], "target": [-36.9, 8.7, -17.9], "fov": 50, "mood": "sunrise"}},
  {"id": "r30_terrace_view", "group": "day", "file": "./assets/renders/r30_terrace_view.jpg", "thumb": "./assets/renders/thumbs/r30_terrace_view.jpg", "slide": "06 · 日出观景", "slideEn": "Sunrise · Timber Terrace", "titleZh": "木质看台远眺", "titleEn": "View from the Timber Terrace", "descZh": "坐在木质看台上，越过骑行道远眺沙漠与城市。", "descEn": "Looking across the cycle track to the desert and the city.", "view": {"pos": [-94.6, 10.8, -58.7], "target": [-28.3, 12.8, -25.4], "fov": 58, "mood": "sunrise"}},
  {"id": "r30_deck_run", "group": "day", "file": "./assets/renders/r30_deck_run.jpg", "thumb": "./assets/renders/thumbs/r30_deck_run.jpg", "slide": "07 · 日出跑步", "slideEn": "Sunrise · Running", "titleZh": "晨跑与骑行", "titleEn": "Morning Run and Ride", "descZh": "骑行道与步道分开，沿线设自行车停放区。", "descEn": "Separate track and walkway with cycle parking alongside.", "view": {"pos": [-58.3, 9.9, -41.7], "target": [-32.4, 12.6, -21.0], "fov": 50, "mood": "sunrise"}},
  {"id": "r30_cooling", "group": "day", "file": "./assets/renders/r30_cooling.jpg", "thumb": "./assets/renders/thumbs/r30_cooling.jpg", "slide": "08 · 上午降温", "slideEn": "Morning · Cooling", "titleZh": "喷雾降温启动", "titleEn": "Misting System On", "descZh": "气温升高后，护栏喷雾为桥面降温。", "descEn": "As it warms up, mist along the parapet cools the deck.", "view": {"pos": [-37.4, 10.0, -28.0], "target": [-17.7, 14.0, -10.6], "fov": 56, "mood": "noon"}},
  {"id": "r30_morning", "group": "day", "file": "./assets/renders/r30_morning.jpg", "thumb": "./assets/renders/thumbs/r30_morning.jpg", "slide": "09 · 上午", "slideEn": "Morning", "titleZh": "上午的桥面", "titleEn": "Morning on the Deck", "descZh": "圆孔穿孔护栏透风透景，另一侧望向 DXBIKE。", "descEn": "Perforated parapets let air and views through, with DXBIKE beyond.", "view": {"pos": [4.8, 10.5, 2.5], "target": [48.0, 10.6, 31.4], "fov": 52, "mood": "noon"}},
  {"id": "r30_court_noon", "group": "day", "file": "./assets/renders/r30_court_noon.jpg", "thumb": "./assets/renders/thumbs/r30_court_noon.jpg", "slide": "10 · 正午", "slideEn": "Noon", "titleZh": "正午的 DXBIKE 庭院", "titleEn": "DXBIKE Court at Noon", "descZh": "覆土屋面下的弧形玻璃立面，围合出椭圆草坪。", "descEn": "A curved glass front under the planted roof embraces the oval lawn.", "view": {"pos": [14, 6, 96], "target": [62, 7, 62], "fov": 50, "mood": "noon"}},
  {"id": "r30_park_day", "group": "day", "file": "./assets/renders/r30_park_day.jpg", "thumb": "./assets/renders/thumbs/r30_park_day.jpg", "slide": "11 · 下午", "slideEn": "Afternoon", "titleZh": "沙丘公园步道", "titleEn": "Dune Park Path", "descZh": "步道穿过沙漠灌木，通向椭圆草坪和驿站。", "descEn": "A path through desert shrubs leads to the lawn and the hub.", "view": {"pos": [22, 8, 128], "target": [6, 13, 20], "fov": 52, "mood": "noon"}},
  {"id": "r30_park_afternoon", "group": "day", "file": "./assets/renders/r30_park_afternoon.jpg", "thumb": "./assets/renders/thumbs/r30_park_afternoon.jpg", "slide": "12 · 下午", "slideEn": "Afternoon · Lawn", "titleZh": "草坪望向全桥", "titleEn": "The Bridge from the Lawn", "descZh": "从草坪边望出去，桥体、拱与哈利法塔同框。", "descEn": "Bridge, arch and Burj Khalifa in one frame from the lawn.", "view": {"pos": [50, 6.5, 98], "target": [14, 11, 20], "fov": 58, "mood": "noon"}},
  {"id": "r30_dusk_steps", "group": "dusk", "file": "./assets/renders/r30_dusk_steps.jpg", "thumb": "./assets/renders/thumbs/r30_dusk_steps.jpg", "slide": "15 · 黄昏观景", "slideEn": "Dusk · Steps", "titleZh": "黄昏阶梯看台", "titleEn": "Steps at Dusk", "descZh": "东翼看台面向城市天际线，是看日落的地方。", "descEn": "The east steps face the skyline and the sunset.", "view": {"pos": [72.7, 9.9, 87.2], "target": [82.6, 12.2, 48.8], "fov": 58, "mood": "sunset"}},
  {"id": "r30_dusk_theatre", "group": "dusk", "file": "./assets/renders/r30_dusk_theatre.jpg", "thumb": "./assets/renders/thumbs/r30_dusk_theatre.jpg", "slide": "16 · 黄昏", "slideEn": "Dusk", "titleZh": "东翼观景剧场", "titleEn": "East Wing Theatre", "descZh": "弧形木阶梯环抱骑行道，窗花墙在背后升起。", "descEn": "Curved timber steps wrap the track with the lattice rising behind.", "view": {"pos": [85.0, 11.3, 75.2], "target": [63.5, 12.4, 35.3], "fov": 62, "mood": "sunset"}},
  {"id": "r30_dusk_walk", "group": "dusk", "file": "./assets/renders/r30_dusk_walk.jpg", "thumb": "./assets/renders/thumbs/r30_dusk_walk.jpg", "slide": "16 · 黄昏 02", "slideEn": "Dusk · Walk", "titleZh": "黄昏漫步", "titleEn": "An Evening Walk", "descZh": "夕阳照亮窗花和阶梯，桥面通向远处的拱。", "descEn": "Low sun lights the lattice and steps on the way to the arch.", "view": {"pos": [72.2, 10.1, 45.5], "target": [24.0, 11.4, 4.4], "fov": 55, "mood": "sunset"}},
  {"id": "r30_dusk_ride", "group": "dusk", "file": "./assets/renders/r30_dusk_ride.jpg", "thumb": "./assets/renders/thumbs/r30_dusk_ride.jpg", "slide": "16 · 入夜 01", "slideEn": "Nightfall · Ride", "titleZh": "入夜骑行", "titleEn": "Riding at Nightfall", "descZh": "穿着日常衣服的骑行者从桥上经过。", "descEn": "Riders in everyday clothes cross the bridge.", "view": {"pos": [40.9, 9.9, 25.8], "target": [14.4, 11.1, 0.7], "fov": 52, "mood": "night"}},
  {"id": "r30_night_arch", "group": "night", "file": "./assets/renders/r30_night_arch.jpg", "thumb": "./assets/renders/thumbs/r30_night_arch.jpg", "slide": "16 · 入夜 02", "slideEn": "Nightfall · Arch", "titleZh": "入夜的拱", "titleEn": "The Arch at Nightfall", "descZh": "灯带勾勒拱的曲线，暖光沿护墙底部铺开。", "descEn": "Light lines trace the arch and warm light washes the wall.", "view": {"pos": [3.8, 10.0, 2.2], "target": [-8.5, 13.2, -13.5], "fov": 62, "mood": "night", "scheme": "dual"}},
  {"id": "r30_star_arch", "group": "night", "file": "./assets/renders/r30_star_arch.jpg", "thumb": "./assets/renders/thumbs/r30_star_arch.jpg", "slide": "17-1 · 星光夜景", "slideEn": "Starlight · Arch", "titleZh": "星光色的拱", "titleEn": "The Arch in Starlight", "descZh": "点点星光嵌在拱与窗花上，与银河呼应。", "descEn": "Points of light on arch and lattice answer the Milky Way.", "view": {"pos": [3.8, 10.0, 2.2], "target": [-8.5, 13.2, -13.5], "fov": 62, "mood": "night", "scheme": "star"}},
  {"id": "r30_star_span", "group": "night", "file": "./assets/renders/r30_star_span.jpg", "thumb": "./assets/renders/thumbs/r30_star_span.jpg", "slide": "17 · 夜景", "slideEn": "Night · Main Span", "titleZh": "夜色中的主跨", "titleEn": "Main Span at Night", "descZh": "主跨横越高速，灯带从桥面连到拱顶。", "descEn": "The span over the highway, lit continuously from deck to arch.", "view": {"pos": [18, 17, 52], "target": [-22, 12, -24], "fov": 50, "mood": "night", "scheme": "star"}},
  {"id": "r30_night_park", "group": "night", "file": "./assets/renders/r30_night_park.jpg", "thumb": "./assets/renders/thumbs/r30_night_park.jpg", "slide": "18 · 夜景", "slideEn": "Night · Park", "titleZh": "公园夜景", "titleEn": "The Park at Night", "descZh": "西翼青蓝、东翼暖金，背后是城市与银河。", "descEn": "Cyan west wing, golden east wing, city and Milky Way behind.", "view": {"pos": [22, 9, 132], "target": [4, 15, 20], "fov": 52, "mood": "night", "scheme": "dual"}},
  {"id": "r30_night_rail", "group": "night", "file": "./assets/renders/r30_night_rail.jpg", "thumb": "./assets/renders/thumbs/r30_night_rail.jpg", "slide": "19 · 夜景", "slideEn": "Night · Railing", "titleZh": "沿护栏望全桥", "titleEn": "Along the Railing", "descZh": "暖光从护栏穿孔中透出，全桥灯光尽收眼底。", "descEn": "Warm light through the perforations and the whole bridge beyond.", "view": {"pos": [48.8, 8.2, 130.9], "target": [0, 13, -5], "fov": 52, "mood": "night", "scheme": "dual"}},
  {"id": "r30_light_dual", "group": "night", "file": "./assets/renders/r30_light_dual.jpg", "thumb": "./assets/renders/thumbs/r30_light_dual.jpg", "slide": "20 · 灯光：黄蓝双色", "slideEn": "Lighting · Blue + Gold", "titleZh": "黄蓝双色灯光", "titleEn": "Blue and Gold Scheme", "descZh": "西翼青蓝、东翼暖金，在拱处交汇。", "descEn": "Cyan in the west and gold in the east meet at the arch.", "view": {"pos": [40, 300, 330], "target": [20, 0, 30], "fov": 36, "mood": "night", "scheme": "dual"}},
  {"id": "r30_light_warm", "group": "night", "file": "./assets/renders/r30_light_warm.jpg", "thumb": "./assets/renders/thumbs/r30_light_warm.jpg", "slide": "21 · 灯光：暖金桥面", "slideEn": "Lighting · Warm Deck", "titleZh": "暖金桥面与青蓝转角", "titleEn": "Warm Deck, Cyan Corner", "descZh": "桥面以暖金为主，西侧转角外缘保留青蓝。", "descEn": "A mostly golden deck with a cyan outer edge at the west corner.", "view": {"pos": [40, 300, 330], "target": [20, 0, 30], "fov": 36, "mood": "night", "scheme": "dual"}},
  {"id": "r30_light_star", "group": "night", "file": "./assets/renders/r30_light_star.jpg", "thumb": "./assets/renders/thumbs/r30_light_star.jpg", "slide": "22 · 灯光：星光色", "slideEn": "Lighting · Starlight", "titleZh": "星光色灯光", "titleEn": "Starlight Scheme", "descZh": "冷白外缘配星点灯，椭圆草坪如一池星光。", "descEn": "Cool white edges with points of light and a lawn full of stars.", "view": {"pos": [40, 300, 330], "target": [20, 0, 30], "fov": 36, "mood": "night", "scheme": "star"}},
  {"id": "r30_light_white", "group": "night", "file": "./assets/renders/r30_light_white.jpg", "thumb": "./assets/renders/thumbs/r30_light_white.jpg", "slide": "23 · 灯光：纯白", "slideEn": "Lighting · Pure White", "titleZh": "白色外缘灯光", "titleEn": "White Edge Scheme", "descZh": "白色线条干净地勾勒出 Z 形桥体。", "descEn": "Clean white lines trace the Z of the bridge.", "view": {"pos": [40, 300, 330], "target": [20, 0, 30], "fov": 36, "mood": "night", "scheme": "white"}},
  {
    id: "ppt_site_aerial", group: "site",
    file: "./assets/renders/ppt_site_aerial.jpg", thumb: "./assets/renders/thumbs/ppt_site_aerial.jpg",
    slide: "PPT · 现状", slideEn: "PPT · Existing",
    titleZh: "现状 · 跨 Al Khail 路的 Z 形骑行桥", titleEn: "Existing · Z-Shaped Cycle Bridge over Al Khail Rd",
    descZh: "PPT 现状航拍：改造前的线状骑行桥横跨十余条车道的 E44 高速。",
    descEn: "Bid PPT aerial of the existing linear cycle bridge spanning the multi-lane E44."
  },
  {
    id: "ppt_context_3d", group: "site",
    file: "./assets/renders/ppt_context_3d.jpg", thumb: "./assets/renders/thumbs/ppt_context_3d.jpg",
    slide: "PPT · 区位", slideEn: "PPT · Context",
    titleZh: "区位 · 商业湾运河与哈利法塔", titleEn: "Context · Business Bay Canal & Burj Khalifa",
    descZh: "PPT 区域三维影像：迪拜运河、商业湾高层簇群与项目所在片区。",
    descEn: "Bid PPT 3D context of the Dubai Water Canal, Business Bay towers and the project district."
  },
  {
    id: "ppt_context_3d_b", group: "site",
    file: "./assets/renders/ppt_context_3d_b.jpg", thumb: "./assets/renders/thumbs/ppt_context_3d_b.jpg",
    slide: "PPT · 区位", slideEn: "PPT · Context",
    titleZh: "区位 · 运河与高速路网", titleEn: "Context · Canal & Highway Network",
    descZh: "PPT 区域三维影像：运河沿线与 E11 / E44 高速路网关系。",
    descEn: "Bid PPT 3D context showing the canal corridor and the E11 / E44 network."
  },
  {
    id: "ppt_white_massing", group: "site",
    file: "./assets/renders/ppt_white_massing.jpg", thumb: "./assets/renders/thumbs/ppt_white_massing.jpg",
    slide: "PPT · 白模", slideEn: "PPT · White Model",
    titleZh: "片区白模鸟瞰", titleEn: "District White Massing Aerial",
    descZh: "PPT 片区白模：哈利法塔、运河、高速路与改造桥的空间关系。",
    descEn: "Bid PPT white massing of Burj Khalifa, the canal, highways and the bridge."
  },
  {
    id: "ppt_night_corridor", group: "site",
    file: "./assets/renders/ppt_night_corridor.jpg", thumb: "./assets/renders/thumbs/ppt_night_corridor.jpg",
    slide: "PPT · 慢行廊道", slideEn: "PPT · Slow Corridor",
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
    titleZh: "骑行主廊道 · 3.5m 双向骑行道",
    titleEn: "Fast Current · 3.5 m Two-Way Track",
    descZh: "蓝紫色双向骑行道与红砖步道之间以隔离石分开，人车各行其道；圆孔穿孔护栏透风透景。",
    descEn: "A kerb separates the violet-blue two-way cycle track from the red brick walkway; perforated parapets let air and views through.",
    renderIds: ["r30_deck_run", "r30_morning", "r30_dusk_ride"]
  },
  {
    id: "sundial-arch",
    num: "02",
    pos: rotLocal(-12, 2, 26.5),
    camPos: rotLocal(-22, -118, 12),
    camTarget: rotLocal(-12, 2, 13.5),
    tagZh: "02 VIEWING FRAME",
    titleZh: "中央日晷拱框 · 离地 ~20m",
    titleEn: "Sundial Arch · ~20m Viewing Frame",
    descZh: "拱由两侧护墙连续生长而出，斜跨桥面，拱顶离地约 20.5 米，在 E44 上框出日出、日落与城市地标。",
    descEn: "The arch grows out of the parapets and crosses the deck diagonally, about 20.5 m above ground, framing sunrise, sunset and the skyline.",
    renderIds: ["r30_drive_sunrise", "r30_night_arch", "r30_star_arch"]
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
    renderIds: ["r30_dusk_theatre", "r30_dusk_steps", "r30_dusk_walk"]
  },
  {
    id: "climate-veil",
    num: "04",
    pos: rotLocal(86, -12, 13.0),
    camPos: rotLocal(66, -78, 20.5),
    camTarget: rotLocal(78, -10, 10.8),
    tagZh: "04 CLIMATE VEIL",
    titleZh: "气候面纱 · 阿拉伯星纹窗花",
    titleEn: "Climate Veil · Mashrabiya Lattice Canopy",
    descZh: "窗花按效果图做成真正镂空的星纹板，沿东西两翼外缘连续扭转，遮阴透风；入夜后灯光从孔洞中透出。",
    descEn: "Truly pierced star-pattern panels twist along the outer edge of both wings, giving shade and breeze; at night light shines through the openings.",
    renderIds: ["r30_wing_aerial", "r30_terrace_view", "r30_dusk_walk"]
  },
  {
    id: "night-pulse",
    num: "05",
    pos: rotLocal(-78, 12, 11.5),
    camPos: [-125, 48, 220],
    camTarget: [40, 12, -260],
    tagZh: "05 NIGHT PULSE",
    titleZh: "夜景灯光 · 四种可选方案",
    titleEn: "Night Lighting · Four Schemes",
    descZh: "黄蓝双色、星光色、纯白、纯蓝四种灯光可随时切换；灯带沿桥体、护栏和拱连续不断。",
    descEn: "Switch between blue and gold, starlight, pure white and pure blue; the light lines run unbroken along deck, railings and arch.",
    renderIds: ["r30_light_dual", "r30_light_star", "r30_light_white", "r30_night_park"]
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
    renderIds: ["r30_court_noon", "r30_park_afternoon", "r30_park_day"]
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
    skyTop: "#04102a",
    skyMid: "#0a2148",
    skyHorizon: "#1d3d68",
    fogColor: "#12274a",
    fogDensity: 0.00024,
    sunColor: "#94b8ff",
    sunIntensity: 0.3,
    sunPos: [-220, 140, 180],
    hemiSky: "#5a86d8",
    hemiGround: "#1c2234",
    hemiIntensity: 1.15,
    envIntensity: 0.3,
    exposure: 1.0,
    bloomStrength: 0.8,
    bloomNear: 0.36, // on the deck the lines fill the picture, so less glow is needed
    bloomHue: 1,
    bloomThreshold: 0.76,
    ledIntensity: 2.4,
    canopyGlow: 1.7,
    starOpacity: 0.55,
    trafficGlow: 1.0,
    cityWinGlow: 0.5,
    canalGlow: 2.2,
    pointWash: 1.0,
    shellSideGlow: 0.38,
    bloomRadius: 0.86
  },
  noon: {
    id: "noon", labelZh: "晴空正午", labelEn: "Clear Noon",
    skyTop: "#1f5fae", skyMid: "#5f9bd6", skyHorizon: "#c9dcec",
    fogColor: "#b9cfe2", fogDensity: 0.00015,
    sunColor: "#fff3e0", sunIntensity: 3.2, sunPos: [170, 330, 250],
    hemiSky: "#bcd8f5", hemiGround: "#8a7a64", hemiIntensity: 1.05, envIntensity: 0.6, exposure: 0.92,
    bloomStrength: 0.08, bloomThreshold: 0.95, ledIntensity: 0, canopyGlow: 0, starOpacity: 0, trafficGlow: 0,
    cityWinGlow: 0.0, canalGlow: 0.1, pointWash: 0, cloud: 0.18
  },
  sunset: {
    id: "sunset",
    labelZh: "日落金辉",
    labelEn: "Golden Sunset",
    skyTop: "#2a62ab",
    skyMid: "#86a9cf",
    skyHorizon: "#ffc795",
    cloud: 0.9, cloudCol: "#ffc09a", cloudShade: "#e7a3a4",
    fogColor: "#a98a80",
    fogDensity: 0.00018,
    sunColor: "#ffb066",
    sunIntensity: 2.5,
    sunPos: [-520, 115, -80],
    hemiSky: "#f2c2a0",
    hemiGround: "#3b2c26",
    hemiIntensity: 0.95,
    envIntensity: 0.6,
    exposure: 0.92,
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
    skyTop: "#3a74b4",
    skyMid: "#9dbdd4",
    skyHorizon: "#ffc27e",
    cloud: 0.55, cloudCol: "#ffe6c8", cloudShade: "#e9e2dc",
    fogColor: "#c9a987",
    fogDensity: 0.00034,
    sunColor: "#ffbd7c",
    sunIntensity: 3.1,
    sunPos: [480, 110, -160],
    hemiSky: "#8fb8e6",
    hemiGround: "#3d3935",
    hemiIntensity: 0.72,
    envIntensity: 0.65,
    exposure: 0.96,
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
    shellColor: "#d9d6cf",
    shellMetal: 0.08,
    shellRough: 0.26,
    canopyColor: "#dcd7cd",
    canopyMetal: 0.1,
    canopyRough: 0.45,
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
