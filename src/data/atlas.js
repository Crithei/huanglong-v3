/* 山鸟图鉴：声纹栈道五只鸟之外的七种鸟，和两套周边（小鸟套、书签套）的对应关系。用在 features/atlas.js。
   sets.cards 是每一套里有哪些鸟：s1 / s3 / s4 / s5 是栈道手册里的鸟（data/birds.js 的 stops），插画在 art 里；其余是下面 birds 的 id。
   周边芯片的网址是 …/?card=<id>&via=nfc。s3（戴菊）的插画不太像，先用着，以后重画。
   birds：photo 实拍抠图（tools/atlas-photos.py）和署名，都是物种经多人核对过的野外照片，优先选四川拍的；img 周边插画，只用在碰一碰动画和收到的卡片上；focus 碰一碰动画里插画的取景 [中心 x, 中心 y, 放大]（0–1，省略就整张放进去）；alt 海拔范围（米）；records 黄龙沟的公开观鸟记录条数；tone 照片底下那块纸的颜色；
   species 对应的生灵徽章 id（data/badges.js）；away 写了就表示它主要在别处；sources 资料出处。
   等号右边必须是合法 JSON，运行 python tools/check.py 校验。 */
HL.data.atlas = {
  "credit": "山鸟图鉴由本项目整理，不出自同济团队的《黄龙鸟类声纹栈道》宣传册。照片都是野外实拍，来自 iNaturalist（物种经多人核对的研究级观察）和维基共享资源，抠掉了背景；数字各家资料略有出入，取常见范围。",
  "record": "「黄龙沟记录」是公开观鸟数据库 GBIF 在黄龙沟一带（东经 103.75–103.90，北纬 32.70–32.80）的条数，2026-12-25 查询。观鸟的人去得勤，条数就多，只能当参考，不等于实际数量。",
  "sets": [
    {
      "id": "small",
      "name": "小鸟套",
      "line": "林子和溪边，个头都不大",
      "cards": [
        "s1",
        "s5",
        "s4",
        "s3",
        "tit",
        "thrush"
      ]
    },
    {
      "id": "bookmark",
      "name": "书签套",
      "line": "往高处、往远处，个头都不小",
      "cards": [
        "blue-eared-pheasant",
        "chinese-monal",
        "golden-pheasant",
        "golden-eagle",
        "black-necked-crane"
      ]
    }
  ],
  "art": {
    "s1": {
      "img": "assets/atlas/s1.webp"
    },
    "s3": {
      "img": "assets/atlas/s3.webp"
    },
    "s4": {
      "img": "assets/atlas/s4.webp"
    },
    "s5": {
      "img": "assets/atlas/s5.webp"
    }
  },
  "birds": [
    {
      "id": "tit",
      "set": "small",
      "name": "黑冠山雀",
      "pinyin": "hēi guān shān què",
      "latin": "Periparus rubidiventris",
      "en": "Rufous-vented Tit",
      "family": "雀形目 山雀科 黑冠山雀属",
      "protect": "",
      "photo": {
        "img": "assets/atlas/photo-tit.webp",
        "author": "Steve Martin",
        "license": "CC0",
        "page": "https://www.inaturalist.org/observations/243306771",
        "place": "黄龙迎宾池",
        "date": "2024 年 9 月"
      },
      "img": "assets/atlas/tit.webp",
      "colors": [
        "#1d1f22",
        "#f3ead2",
        "#8d8a86",
        "#c9682f"
      ],
      "size": [
        [
          "体长",
          "10–12 厘米"
        ],
        [
          "体重",
          "6–13 克"
        ]
      ],
      "alt": [
        2000,
        4000
      ],
      "records": 106,
      "line": "头顶一撮黑羽冠，脸颊一块白。",
      "look": "小小一只，羽冠竖起来像刚睡醒。头和喉黑色，脸颊有一块白斑，肚子灰色，尾巴底下带一抹棕红，英文名说的就是这一抹。",
      "habitat": "山地的针叶林、竹林和杜鹃灌丛，也见于林缘。",
      "food": "主要吃甲虫、蜂这类昆虫，也吃坚果和松子。",
      "habit": "不怕冷，一年四季都留在山上。",
      "breed": "",
      "where": "很容易遇到。上面这只就是在迎宾池拍到的。黄龙沟记录 106 条，十二个月都有，只比橙翅噪鹛少。",
      "tip": "冬天林子安静，听见枝头细碎的响动，先抬头找那撮羽冠。",
      "sources": [
        [
          "百度百科 · 黑冠山雀",
          "https://baike.baidu.com/item/%E9%BB%91%E5%86%A0%E5%B1%B1%E9%9B%80"
        ],
        [
          "Wikipedia",
          "https://en.wikipedia.org/wiki/Rufous-vented_tit"
        ]
      ],
      "tone": "#9dbba9"
    },
    {
      "id": "thrush",
      "set": "small",
      "name": "灰头鸫",
      "pinyin": "huī tóu dōng",
      "latin": "Turdus rubrocanus",
      "en": "Chestnut Thrush",
      "family": "雀形目 鸫科 鸫属",
      "protect": "",
      "photo": {
        "img": "assets/atlas/photo-thrush.webp",
        "author": "孙娇",
        "license": "CC BY 4.0",
        "page": "https://www.inaturalist.org/observations/331112097",
        "place": "岷山，黄龙东北约 27 公里",
        "date": "2024 年 5 月"
      },
      "img": "assets/atlas/thrush.webp",
      "colors": [
        "#7b7c80",
        "#c4702c",
        "#33333a",
        "#edb52c"
      ],
      "size": [
        [
          "体长",
          "23–29 厘米"
        ],
        [
          "体重",
          "85–125 克"
        ]
      ],
      "alt": [
        2000,
        3500
      ],
      "records": 26,
      "line": "灰脑袋，栗红身子，黄嘴黄眼圈。",
      "look": "头和脖子灰色，身体栗红，翅膀和尾巴近黑，嘴和眼圈是亮黄色，三段颜色分得清清楚楚。",
      "habitat": "山地的阔叶林、混交林和针叶林。在四川，记录多在海拔 3200–3400 米的林间灌丛。",
      "food": "夏天主要吃昆虫和幼虫，冬天也吃果实和种子。",
      "habit": "冬天下到低处的林缘灌丛和山脚。",
      "breed": "4–7 月。4 月初雄鸟就开始占地盘、唱歌；巢搭在离地 2–4 米的小树枝杈上，一窝 3–4 枚卵。",
      "where": "春夏容易遇到。黄龙沟记录 26 条，都在 4–8 月，6 月最多。",
      "tip": "五六月的清晨，留意林下的空地和枝头的歌声。",
      "sources": [
        [
          "百度百科 · 灰头鸫",
          "https://baike.baidu.com/item/%E7%81%B0%E5%A4%B4%E9%B8%AB/614549"
        ],
        [
          "国家动物标本资源共享平台",
          "http://museum.ioz.ac.cn/topic_detail.aspx?id=6904"
        ]
      ],
      "tone": "#a8bda2"
    },
    {
      "id": "blue-eared-pheasant",
      "set": "bookmark",
      "name": "蓝马鸡",
      "pinyin": "lán mǎ jī",
      "latin": "Crossoptilon auritum",
      "en": "Blue Eared Pheasant",
      "family": "鸡形目 雉科 马鸡属",
      "protect": "国家二级保护动物",
      "photo": {
        "img": "assets/atlas/photo-blue-eared-pheasant.webp",
        "author": "Wang.QG",
        "license": "CC BY 4.0",
        "page": "https://commons.wikimedia.org/wiki/File:Blue_Eared_Pheasant_(Crossoptilon_auritum),_Songpan_County,_Sichuan_1.jpg",
        "place": "四川松潘县",
        "date": "2025 年 6 月"
      },
      "img": "assets/shop/ill-blue-eared-pheasant.webp",
      "focus": [
        0.52,
        0.42,
        1.22
      ],
      "species": "blue-eared-pheasant",
      "colors": [
        "#4d6f96",
        "#b3342c",
        "#f2f0ea",
        "#23324a"
      ],
      "size": [
        [
          "体长",
          "♂ 89–103 厘米 · ♀ 74–94 厘米"
        ],
        [
          "体重",
          "♂ 1.7–2.1 千克 · ♀ 1.5–1.9 千克"
        ]
      ],
      "alt": [
        2000,
        4000
      ],
      "records": 2,
      "line": "一身灰蓝，耳后两撮白羽往上翘。",
      "look": "全身灰蓝，脸红，耳后两撮白羽向后翘起。中间的尾羽又长又散，像一把松开的扫帚。中国特有。",
      "habitat": "山地针叶林、混交林、灌丛，也到林子边的草地。",
      "food": "云杉、山柳、苔草、早熟禾、贝母，偶尔吃虫。",
      "habit": "除了繁殖的几个月，都是 10–30 只一群一起走。",
      "breed": "4–7 月，一窝 5–12 枚卵，孵 26–28 天。",
      "where": "有机会遇到。2025 年 6 月，黄龙管理局报道过后寺广场附近的成群蓝马鸡。黄龙沟记录 2 条。",
      "tip": "清晨和傍晚，看看林缘和寺前的空地。遇见了站住别追，让它们先走。",
      "sources": [
        [
          "黄龙管理局 · 蓝马鸡漫步黄龙景区",
          "https://m.thepaper.cn/newsDetail_forward_30951932"
        ],
        [
          "百度百科 · 蓝马鸡",
          "https://baike.baidu.com/item/%E8%93%9D%E9%A9%AC%E9%B8%A1/350980"
        ]
      ],
      "tone": "#dcb872"
    },
    {
      "id": "chinese-monal",
      "set": "bookmark",
      "name": "绿尾虹雉",
      "pinyin": "lǜ wěi hóng zhì",
      "latin": "Lophophorus lhuysii",
      "en": "Chinese Monal",
      "family": "鸡形目 雉科 虹雉属",
      "protect": "国家一级保护动物",
      "photo": {
        "img": "assets/atlas/photo-chinese-monal.webp",
        "author": "Wang.QG",
        "license": "CC BY 4.0",
        "page": "https://www.inaturalist.org/observations/216029245",
        "place": "四川阿坝州巴朗山",
        "date": "2023 年 5 月"
      },
      "img": "assets/shop/ill-chinese-monal-v2.webp",
      "focus": [
        0.55,
        0.39,
        1.0
      ],
      "species": "chinese-monal",
      "colors": [
        "#1f9488",
        "#3b63b8",
        "#e08a34",
        "#f4f2ee"
      ],
      "size": [
        [
          "体长",
          "♂ 76–80 厘米 · ♀ 72–75 厘米"
        ],
        [
          "体重",
          "约 3.2 千克"
        ]
      ],
      "alt": [
        3000,
        5000
      ],
      "records": 2,
      "line": "把彩虹披在身上的高山雉鸡。",
      "look": "雄鸟浑身闪金属光：头绿，后颈铜橙，背上蓝紫，腰白，尾巴蓝绿。尾巴颜色是认它的关键，橙色尾巴的是喜马拉雅的棕尾虹雉。中国特有。",
      "habitat": "林线以上的高山草甸、灌丛和裸岩。冬天会下到 3000 米左右的林缘。",
      "food": "嫩叶、花蕾、草根和球茎。爱刨贝母吃，当地人叫它「贝母鸡」。",
      "habit": "用带钩的嘴在草地上刨食。",
      "breed": "4–6 月，一窝 3–5 枚卵，孵 28 天左右。",
      "where": "住得比栈道高，很难在路上碰见。黄龙沟记录 2 条，周边高山 22 条。",
      "tip": "在五彩池抬头看雪山下的草甸，那一带才是它的家。",
      "sources": [
        [
          "BirdLife",
          "https://datazone.birdlife.org/species/factsheet/chinese-monal-lophophorus-lhuysii/text"
        ],
        [
          "桃花源基金会 · 为什么叫贝母鸡",
          "https://www.pfi.org.cn/news/c465ea78a9"
        ]
      ],
      "tone": "#e3bd78"
    },
    {
      "id": "golden-pheasant",
      "set": "bookmark",
      "name": "红腹锦鸡",
      "pinyin": "hóng fù jǐn jī",
      "latin": "Chrysolophus pictus",
      "en": "Golden Pheasant",
      "family": "鸡形目 雉科 锦鸡属",
      "protect": "国家二级保护动物",
      "photo": {
        "img": "assets/atlas/photo-golden-pheasant.webp",
        "author": "Jmhullot",
        "license": "CC BY 3.0",
        "page": "https://commons.wikimedia.org/wiki/File:Golden_Pheasant,_Tangjiahe_Nature_Reserve,_Sichuan.jpg",
        "place": "四川唐家河保护区",
        "date": "2015 年 4 月"
      },
      "img": "assets/shop/ill-golden-pheasant.webp",
      "focus": [
        0.56,
        0.42,
        1.08
      ],
      "species": "golden-pheasant",
      "colors": [
        "#e8b64a",
        "#c8452c",
        "#2f5d73",
        "#8a5a34"
      ],
      "size": [
        [
          "体长",
          "♂ 约 100 厘米 · ♀ 60–80 厘米"
        ],
        [
          "尾长",
          "雄鸟尾巴约占三分之二"
        ]
      ],
      "alt": [
        500,
        2500
      ],
      "records": 1,
      "line": "金冠、红腹，尾巴比身子长一倍。",
      "look": "雄鸟金黄的头冠披到脑后，肚子通红，尾巴占了全长的三分之二。雌鸟一身褐色带斑，方便藏着孵蛋。中国特有。",
      "habitat": "山地的阔叶林、混交林和林缘灌丛。",
      "food": "蕨类、豆科植物和草籽，也吃昆虫。",
      "habit": "爱在林下走，不爱飞。",
      "breed": "4–6 月，一只雄鸟配几只雌鸟，一窝 5–9 枚卵，孵 22 天左右。",
      "where": "黄龙沟偏高，不是它最常住的地方。它多在 2500 米以下的山林，沟里的公开记录只有 1 条。",
      "tip": "进沟和离开黄龙的路上，低处的山林更可能见到它。",
      "sources": [
        [
          "百度百科 · 红腹锦鸡",
          "https://baike.baidu.com/item/%E7%BA%A2%E8%85%B9%E9%94%A6%E9%B8%A1"
        ],
        [
          "Wikipedia",
          "https://en.wikipedia.org/wiki/Golden_pheasant"
        ]
      ],
      "tone": "#86a892"
    },
    {
      "id": "golden-eagle",
      "set": "bookmark",
      "name": "金雕",
      "pinyin": "jīn diāo",
      "latin": "Aquila chrysaetos",
      "en": "Golden Eagle",
      "family": "鹰形目 鹰科 雕属",
      "protect": "国家一级保护动物",
      "photo": {
        "img": "assets/atlas/photo-golden-eagle.webp",
        "author": "Giles Laurent",
        "license": "CC BY-SA 4.0",
        "page": "https://commons.wikimedia.org/wiki/File:015_Wild_Golden_Eagle_in_flight_at_Pfyn-Finges_(Switzerland)_Photo_by_Giles_Laurent.jpg",
        "place": "瑞士 Pfyn-Finges",
        "date": "2021 年 12 月"
      },
      "img": "assets/shop/ill-golden-eagle.webp",
      "focus": [
        0.5,
        0.5,
        0.98
      ],
      "species": "golden-eagle",
      "colors": [
        "#4a3524",
        "#a9783f",
        "#f0e6d2",
        "#1f1a16"
      ],
      "size": [
        [
          "体长",
          "76–102 厘米"
        ],
        [
          "翼展",
          "1.8–2.3 米"
        ]
      ],
      "alt": null,
      "records": 6,
      "line": "翅膀张开，比一个人还高。",
      "look": "一身深褐，后颈的羽毛在阳光下泛金。年轻的金雕翅下和尾巴根有白斑，长大后慢慢消失。",
      "habitat": "高山草原、裸岩和开阔的山谷，能飞到海拔 4000 米以上。",
      "food": "野兔、旱獭，也抓雉鸡。",
      "habit": "借着上升的热气流盘旋，很久才扇一下翅膀。平时很安静，叫声又细又尖，和体形不太相称。",
      "breed": "一窝通常 2 枚卵，雌雄轮流孵 43–45 天。",
      "where": "要抬头找。黄龙沟记录 6 条，多在 5–7 月。",
      "tip": "晴天中午前后，沿着山脊线看有没有慢慢转圈的大黑影。",
      "sources": [
        [
          "百度百科 · 金雕",
          "https://baike.baidu.com/item/%E9%87%91%E9%9B%95/49924"
        ],
        [
          "Wikipedia",
          "https://en.wikipedia.org/wiki/Golden_eagle"
        ]
      ],
      "tone": "#8fb3c8"
    },
    {
      "id": "black-necked-crane",
      "set": "bookmark",
      "name": "黑颈鹤",
      "pinyin": "hēi jǐng hè",
      "latin": "Grus nigricollis",
      "en": "Black-necked Crane",
      "family": "鹤形目 鹤科 鹤属",
      "protect": "国家一级保护动物",
      "photo": {
        "img": "assets/atlas/photo-black-necked-crane.webp",
        "author": "林孫鋒",
        "license": "CC BY-SA 4.0",
        "page": "https://www.inaturalist.org/observations/253130179",
        "place": "四川阿坝州",
        "date": "2024 年 10 月"
      },
      "img": "assets/shop/ill-black-necked-crane.webp",
      "focus": [
        0.6,
        0.37,
        1.12
      ],
      "colors": [
        "#1f2226",
        "#e9e9e6",
        "#b83a30",
        "#7f97a3"
      ],
      "size": [
        [
          "体长",
          "1.1–1.4 米"
        ],
        [
          "翼展",
          "约 2.35 米"
        ]
      ],
      "alt": [
        2500,
        5000
      ],
      "records": 1,
      "away": "若尔盖",
      "line": "唯一在高原上生儿育女的鹤。",
      "look": "身子灰白，脖子和尾巴黑色，头顶一块红。世界上的鹤里，只有它在高原上繁殖。",
      "habitat": "高原的沼泽、湖边和河滩。",
      "food": "莎草的块茎、草根，也吃昆虫和蛙。",
      "habit": "春天到若尔盖、青海一带的高原湿地，冬天去西藏南部、贵州和云南。",
      "breed": "5–6 月产卵，巢筑在水中的草墩上，一窝 1–2 枚。",
      "where": "它不住在黄龙沟。沟里的公开记录只有 1 条；往北到若尔盖一带，有 514 条。",
      "tip": "如果下一站去若尔盖草原，带上望远镜，离远一点看。",
      "sources": [
        [
          "生态中国网 · 黑颈鹤",
          "http://www.eco.gov.cn/news_info/18451.html"
        ],
        [
          "Wikipedia",
          "https://en.wikipedia.org/wiki/Black-necked_crane"
        ]
      ],
      "tone": "#8eaabb"
    }
  ]
};
