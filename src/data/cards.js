/* 内容卡片：首页快捷入口、服务页三组入口、文创商品（variants 为款式图，第一张是封面）、服务页「我的记录」里的旅行记录。
   字段说明见 docs/开发指南.md 的「数据」一节。
   等号右边必须是合法 JSON（双引号、无尾逗号、不写注释），运行 python tools/check.py 校验。 */
HL.data.cards = {
  "quick": [
    {
      "id": "home-guide",
      "kind": "service",
      "title": "游览导览",
      "subtitle": "地图、路线和随行",
      "body": "在同一页查看景点位置、当前停留和沿途设施。",
      "icon": "map",
      "go": "tour",
      "cta": "进入游览",
      "url": "",
      "author": ""
    },
    {
      "id": "home-services",
      "kind": "service",
      "title": "景区服务",
      "subtitle": "出行、讲解与探索",
      "body": "找到游玩需要的服务，也能进入科普视频、专业演示和互动作品。",
      "icon": "grid",
      "go": "services",
      "cta": "查看服务",
      "url": "",
      "author": ""
    },
    {
      "id": "home-passport",
      "kind": "service",
      "title": "山水护照",
      "subtitle": "印章、徽章和生灵",
      "body": "收下地点印章，点亮徽章和黄龙生灵，都在底栏「互动」页。",
      "icon": "stamp",
      "go": "play",
      "cta": "打开护照",
      "url": "",
      "author": ""
    }
  ],
  "services": [
    {
      "title": "游玩必备",
      "items": [
        {
          "id": "service-ticket",
          "kind": "service",
          "title": "门票预约",
          "subtitle": "购票与入园信息",
          "body": "整合官方预约入口、入园须知与订单查询入口。",
          "icon": "ticket",
          "go": "",
          "cta": "查看预约入口",
          "url": "",
          "author": ""
        },
        {
          "id": "service-transport",
          "kind": "service",
          "title": "交通与索道",
          "subtitle": "到达 · 接驳 · 索道",
          "body": "查看到达景区的交通方式，以及接驳、索道的乘坐信息。",
          "icon": "bus",
          "go": "",
          "cta": "查看交通信息",
          "url": "",
          "author": ""
        },
        {
          "id": "service-nearby",
          "kind": "service",
          "title": "找设施",
          "subtitle": "厕所 · 休息 · 补给",
          "body": "返回游览地图，查找沿途服务设施。",
          "icon": "pin",
          "go": "facilities",
          "cta": "在游览页查看",
          "url": "",
          "author": ""
        },
        {
          "id": "service-help",
          "kind": "service",
          "title": "咨询与帮助",
          "subtitle": "游客中心 · 联系 · 求助",
          "body": "集中展示游客中心、景区咨询与求助入口。",
          "icon": "help",
          "go": "",
          "cta": "查看联系方式",
          "url": "",
          "author": ""
        },
        {
          "id": "service-feedback",
          "kind": "service",
          "title": "意见反馈",
          "subtitle": "给各个功能打分 · 说说哪里不好用",
          "body": "选一块功能打个分，写几句感受，匿名发给项目团队。",
          "icon": "chat",
          "go": "feedback",
          "cta": "写反馈",
          "url": "",
          "author": ""
        }
      ]
    },
    {
      "title": "听懂黄龙",
      "items": [
        {
          "id": "service-altitude",
          "kind": "service",
          "title": "高原反应服务",
          "subtitle": "高海拔适应 · 不适识别 · 求助指引",
          "body": "行前了解：认识高海拔环境，安排适应时间，按自身情况调整游览节奏。\n游中留意：头痛、恶心、头晕或明显疲乏可能与高海拔有关；出现不适时停止继续上升，休息并向现场工作人员或医务人员求助。\n及时求助：若出现静息时呼吸困难、意识异常或走路不稳，应立即寻求紧急医疗帮助，在安全条件下尽快下降。\n服务内容：可接入高原反应科普、医疗点与供氧点信息，以及景区求助渠道。",
          "icon": "altitude",
          "go": "medical",
          "cta": "查看最近的医疗点",
          "url": "",
          "author": "",
          "featured": true,
          "lead": "头晕、乏力或呼吸不畅时先看这里"
        },
        {
          "id": "service-avatar",
          "kind": "avatar",
          "title": "数字人导游",
          "subtitle": "有问题，和导游聊聊",
          "body": "用数字人承接景点问答、自然讲解与游览建议。可在此接入已有数字人作品。",
          "icon": "guide",
          "go": "guide",
          "cta": "进入数字人作品",
          "url": "",
          "author": ""
        },
        {
          "id": "service-audio",
          "kind": "audio",
          "title": "景点语音讲解",
          "subtitle": "边走边听，认识眼前风景",
          "body": "选择景点或主题播放讲解，支持回到当前游览。",
          "icon": "audio",
          "go": "",
          "cta": "收听讲解",
          "url": "",
          "author": ""
        },
        {
          "id": "service-video",
          "kind": "video",
          "title": "三分钟认识钙华",
          "subtitle": "科普视频 · 水与石的故事",
          "body": "视频内容入口：水如何携带溶解物质，又如何在合适条件下形成沉积。可替换为组员的科普视频页面。",
          "icon": "play",
          "go": "",
          "cta": "打开科普视频",
          "url": "",
          "author": ""
        }
      ]
    },
    {
      "title": "探索与互动",
      "items": [
        {
          "id": "service-demo",
          "kind": "demo",
          "title": "黄龙地貌演示",
          "subtitle": "剖面 · 地形 · 形成过程",
          "body": "展示景区地貌、地下水和钙华沉积的专业演示。可接入独立三维作品、图解或可视化页面。",
          "icon": "layers",
          "go": "",
          "cta": "打开专业演示",
          "url": "",
          "author": ""
        },
        {
          "id": "service-game",
          "kind": "game",
          "title": "彩池生长游戏",
          "subtitle": "四章互动 · 到站解锁",
          "body": "跟着同一滴水走过水流、溶解、出露、沉积四章：第 1 章直接能玩，其余到关联景点打卡后解锁，在底栏「互动」页里玩。也可以替换为组员自己的互动作品（填 url）。",
          "icon": "drop",
          "go": "water",
          "cta": "去玩彩池生长游戏",
          "url": "",
          "author": ""
        },
        {
          "id": "service-lab",
          "kind": "demo",
          "title": "彩池演化实验室",
          "subtitle": "改变条件，连续观察池群",
          "body": "在同一片池群里改变来水和沉积条件，连续观察水位、溢流与池沿怎样变化；可以留下观察卡前后对照，也能把此刻的现象问给钙华研学的华屿。到相关景点打卡后，集齐三类发现可收下「池群观察者」贴纸。",
          "icon": "pool",
          "go": "lab",
          "cta": "打开彩池实验室",
          "url": "",
          "author": ""
        },
        {
          "id": "service-ecology",
          "kind": "game",
          "title": "寻找黄龙的自然细节",
          "subtitle": "植物 · 水流 · 景观观察",
          "body": "以现场观察为主题的轻互动入口，可以扩展识别、配对或探索任务。",
          "icon": "leaf",
          "go": "",
          "cta": "开始自然探索",
          "url": "",
          "author": ""
        },
        {
          "id": "service-wishes",
          "kind": "game",
          "title": "黄龙祈愿小站",
          "subtitle": "寻愿打卡 · 时光信笺 · 祈愿树",
          "body": "合作团队做的祈愿打卡小站：沿途四处寻访集「灵印」，在后寺写一封定时启封的「时光信笺」，再到祈愿树上点一盏灯。\n在新页面打开，内容和记录都在那边的小站里，和本页的打卡、护照不互通。广场与结缘里的人数和留言是演示数据。",
          "icon": "send",
          "go": "",
          "cta": "打开祈愿小站",
          "url": "https://huanglong-wishes.app.workbuddy.host/?sharecode=WWX3PVV5OE",
          "author": "黄龙祈愿录团队"
        }
      ]
    }
  ],
  "products": [
    {
      "id": "shop-orchid-badge",
      "kind": "product",
      "title": "兰花珐琅徽章",
      "subtitle": "椭圆金边花框，四种黄龙兰花",
      "body": "以黄龙的四种野生兰花为题：盔花兰、羊耳蒜、舌喙兰、鸟巢兰。椭圆金边花框里是整株兰花，底部飘带上刻着学名，每种一款底色。\n野生兰花请只看不采，把它们带回家的方式就是这样一枚徽章。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "盔花兰",
          "img": "assets/shop/orchid-galearis-badge.webp"
        },
        {
          "label": "羊耳蒜",
          "img": "assets/shop/orchid-liparis-badge.webp"
        },
        {
          "label": "舌喙兰",
          "img": "assets/shop/orchid-hemipilia-badge.webp"
        },
        {
          "label": "鸟巢兰",
          "img": "assets/shop/orchid-neottia-badge.webp"
        }
      ]
    },
    {
      "id": "shop-orchid-pin",
      "kind": "product",
      "title": "兰花胸针",
      "subtitle": "一朵花的形状，别在衣襟上",
      "body": "把四种兰花各取一朵，按花的轮廓做成金边珐琅胸针，花瓣上的斑点和渐变都留着。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "盔花兰",
          "img": "assets/shop/orchid-galearis-pin.webp"
        },
        {
          "label": "羊耳蒜",
          "img": "assets/shop/orchid-liparis-pin.webp"
        },
        {
          "label": "舌喙兰",
          "img": "assets/shop/orchid-hemipilia-pin.webp"
        },
        {
          "label": "鸟巢兰",
          "img": "assets/shop/orchid-neottia-pin.webp"
        }
      ]
    },
    {
      "id": "shop-orchid-bookmark",
      "kind": "product",
      "title": "兰花流苏书签",
      "subtitle": "正面珐琅上色，背面金色镂空",
      "body": "镂空花枝书签，正面是上了珐琅色的兰花，背面是整片金色镂空，刻着兰花的中文名。细链末端坠一朵小花，夹在书页外也看得见。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "盔花兰 · 正面",
          "img": "assets/shop/orchid-galearis-bookmark.webp"
        },
        {
          "label": "盔花兰 · 背面",
          "img": "assets/shop/orchid-galearis-bookmark-back.webp"
        },
        {
          "label": "羊耳蒜 · 正面",
          "img": "assets/shop/orchid-liparis-bookmark.webp"
        },
        {
          "label": "羊耳蒜 · 背面",
          "img": "assets/shop/orchid-liparis-bookmark-back.webp"
        },
        {
          "label": "舌喙兰 · 正面",
          "img": "assets/shop/orchid-hemipilia-bookmark.webp"
        },
        {
          "label": "舌喙兰 · 背面",
          "img": "assets/shop/orchid-hemipilia-bookmark-back.webp"
        },
        {
          "label": "鸟巢兰 · 正面",
          "img": "assets/shop/orchid-neottia-bookmark.webp"
        },
        {
          "label": "鸟巢兰 · 背面",
          "img": "assets/shop/orchid-neottia-bookmark-back.webp"
        }
      ]
    },
    {
      "id": "shop-orchid-tickets",
      "kind": "product",
      "title": "兰花收藏票根",
      "subtitle": "七种黄龙野生兰花，收藏编号 1 / 7 到 7 / 7",
      "body": "竖版水彩票根，每张一种黄龙的野生兰花，用一个英文单词点出它的样子：斜着开的盔花兰、螺旋上升的绶草、一生只开一朵的独花兰、拖着细长花距的玉凤花、像小口袋的杓兰、花瓣下垂的角盘兰、不长叶子的天麻。票面印着学名、保护等级和收藏编号。\n野生兰花请只看不采。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "fit": "contain",
      "variants": [
        {
          "label": "河北盔花兰 · SLANT",
          "img": "assets/shop/ticket-1.webp"
        },
        {
          "label": "绶草 · SPIRAL",
          "img": "assets/shop/ticket-2.webp"
        },
        {
          "label": "独花兰 · SINGLE",
          "img": "assets/shop/ticket-3.webp"
        },
        {
          "label": "西藏玉凤花 · TRAIL",
          "img": "assets/shop/ticket-4.webp"
        },
        {
          "label": "黄花杓兰 · POUCH",
          "img": "assets/shop/ticket-5.webp"
        },
        {
          "label": "长瓣角盘兰 · DROOP",
          "img": "assets/shop/ticket-6.webp"
        },
        {
          "label": "天麻 · GHOST",
          "img": "assets/shop/ticket-7.webp"
        }
      ]
    },
    {
      "id": "shop-touka",
      "kind": "product",
      "title": "黄龙风物透卡",
      "subtitle": "四张一套，举起来对着真实风景看",
      "body": "透明卡片印着水彩风景，中间留空：举到眼前对准真实的山、寺和瀑布，画里画外连成一片。四张是扎嘎瀑布、藏式牧场、黄龙寺和扎拉寺，右上角竖排题名、钤一枚小印，边框是祥云和彩池纹。\n点商品图可以看手持效果图，倾斜手机或拖动看出前后层次。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "fit": "contain",
      "variants": [
        {
          "label": "扎嘎瀑布",
          "img": "assets/shop/touka-zhaga.webp",
          "scene": "assets/shop/touka-zhaga-scene.webp",
          "fg": "assets/shop/touka-zhaga-fg.webp",
          "bg": "assets/shop/touka-zhaga-bg.webp"
        },
        {
          "label": "藏式牧场",
          "img": "assets/shop/touka-muchang.webp",
          "scene": "assets/shop/touka-muchang-scene.webp",
          "fg": "assets/shop/touka-muchang-fg.webp",
          "bg": "assets/shop/touka-muchang-bg.webp"
        },
        {
          "label": "黄龙寺",
          "img": "assets/shop/touka-huanglong.webp",
          "scene": "assets/shop/touka-huanglong-scene.webp",
          "fg": "assets/shop/touka-huanglong-fg.webp",
          "bg": "assets/shop/touka-huanglong-bg.webp"
        },
        {
          "label": "扎拉寺",
          "img": "assets/shop/touka-zhala.webp",
          "scene": "assets/shop/touka-zhala-scene.webp",
          "fg": "assets/shop/touka-zhala-fg.webp",
          "bg": "assets/shop/touka-zhala-bg.webp"
        }
      ]
    },
    {
      "id": "shop-species-badges",
      "kind": "product",
      "title": "黄龙生灵徽章",
      "subtitle": "十种珍稀动物，一套金章",
      "body": "和「互动 · 黄龙生灵」是同一套图案：大熊猫、川金丝猴、绿尾虹雉等十种动物，六边形金章上写着学名和英文名。\n线上的徽章边走边点亮，这里是可以带走的实物款。",
      "go": "play",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "大熊猫",
          "img": "assets/species/giant-panda.webp"
        },
        {
          "label": "小熊猫",
          "img": "assets/species/red-panda.webp"
        },
        {
          "label": "川金丝猴",
          "img": "assets/species/golden-monkey.webp"
        },
        {
          "label": "羚牛",
          "img": "assets/species/takin.webp"
        },
        {
          "label": "红腹锦鸡",
          "img": "assets/species/golden-pheasant.webp"
        },
        {
          "label": "绿尾虹雉",
          "img": "assets/species/chinese-monal.webp"
        },
        {
          "label": "蓝马鸡",
          "img": "assets/species/blue-eared-pheasant.webp"
        },
        {
          "label": "金雕",
          "img": "assets/species/golden-eagle.webp"
        },
        {
          "label": "黑头噪鸦",
          "img": "assets/species/sichuan-jay.webp"
        },
        {
          "label": "黑额山噪鹛",
          "img": "assets/species/snowy-cheeked-laughingthrush.webp"
        }
      ],
      "fit": "contain"
    },
    {
      "id": "shop-sticker",
      "kind": "product",
      "title": "黄龙生灵贴纸",
      "subtitle": "林间和高处，两张贴纸页",
      "body": "把黄龙山里的动物画成圆滚滚的贴纸，分「林间」和「高处」两页，可以贴在手账、水杯和行李箱上。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "林间",
          "img": "assets/shop/sticker-forest.webp"
        },
        {
          "label": "高处",
          "img": "assets/shop/sticker-alpine.webp"
        }
      ]
    },
    {
      "id": "shop-stamps",
      "kind": "product",
      "title": "生灵邮票贴",
      "subtitle": "黄喉貂、豹猫、小熊猫、川金丝猴",
      "body": "四枚齿孔边的邮票贴纸，画的是黄喉貂、豹猫、小熊猫和川金丝猴，适合贴在明信片和手账上。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "四连张",
          "img": "assets/shop/stamps-four.webp"
        }
      ]
    },
    {
      "id": "shop-postcard-park",
      "kind": "product",
      "title": "黄龙明信片 · 国家公园风格",
      "subtitle": "四张一套，正反面都能翻过来看",
      "body": "扁平插画风格的黄龙风景明信片，借了美国国家公园海报的配色和构图：雪山、彩池、钙华滩和冷杉林，每张一句「与黄龙相逢」的主题。背面是统一的邮寄面，留好了邮编格和写字的横线。\n在详情里拖动卡片可以翻到背面看。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "与时光相逢",
          "img": "assets/shop/pc-park-1.webp",
          "back": "assets/shop/pc-park-back.webp"
        },
        {
          "label": "与山野相逢",
          "img": "assets/shop/pc-park-2.webp",
          "back": "assets/shop/pc-park-back.webp"
        },
        {
          "label": "与清寒相逢",
          "img": "assets/shop/pc-park-3.webp",
          "back": "assets/shop/pc-park-back.webp"
        },
        {
          "label": "与造化相逢",
          "img": "assets/shop/pc-park-4.webp",
          "back": "assets/shop/pc-park-back.webp"
        }
      ]
    },
    {
      "id": "shop-postcard-monet",
      "kind": "product",
      "title": "黄龙明信片 · 莫奈风格",
      "subtitle": "印象派笔触的彩池，四张各配一张背面",
      "body": "用印象派油画的笔触画黄龙的水和山：云影落在彩池里、山涧晨雾、静水倒映的山色、泉水漫过钙华滩。每张背面都配了同一幅画的小图和邮寄格。\n在详情里拖动卡片可以翻到背面看。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "云落彩池间",
          "img": "assets/shop/pc-monet-1.webp",
          "back": "assets/shop/pc-monet-1-back.webp"
        },
        {
          "label": "山涧漫晓晴",
          "img": "assets/shop/pc-monet-2.webp",
          "back": "assets/shop/pc-monet-2-back.webp"
        },
        {
          "label": "静泽揽山晖",
          "img": "assets/shop/pc-monet-3.webp",
          "back": "assets/shop/pc-monet-3-back.webp"
        },
        {
          "label": "泉响漫岷山",
          "img": "assets/shop/pc-monet-4.webp",
          "back": "assets/shop/pc-monet-4-back.webp"
        }
      ]
    },
    {
      "id": "shop-bird-postcards",
      "kind": "product",
      "title": "山林鸟类明信片",
      "subtitle": "雪线上下的鸟",
      "body": "以黄龙及周边山地的鸟为题的插画明信片：红腹锦鸡、绿尾虹雉、蓝马鸡、金雕、黑颈鹤，另有一张九种小鸟的习作。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "红腹锦鸡",
          "img": "assets/shop/ill-golden-pheasant.webp"
        },
        {
          "label": "绿尾虹雉",
          "img": "assets/shop/ill-chinese-monal-v2.webp"
        },
        {
          "label": "蓝马鸡",
          "img": "assets/shop/ill-blue-eared-pheasant.webp"
        },
        {
          "label": "蓝马鸡 · 特写",
          "img": "assets/shop/ill-blue-eared-pheasant-close.webp"
        },
        {
          "label": "金雕",
          "img": "assets/shop/ill-golden-eagle.webp"
        },
        {
          "label": "黑颈鹤",
          "img": "assets/shop/ill-black-necked-crane.webp"
        },
        {
          "label": "九种小鸟",
          "img": "assets/shop/ill-nine-birds.webp"
        }
      ]
    },
    {
      "id": "shop-takin-plush",
      "kind": "product",
      "title": "羚牛发声玩偶",
      "subtitle": "约 20 厘米，捏一下会叫",
      "body": "把高山上的羚牛做成一团毛茸茸的玩偶，高约 20 厘米，捏一下会出声。另有一款皱着眉、背着金色爆炸星的「生气版」。",
      "go": "",
      "cta": "",
      "url": "",
      "author": "",
      "variants": [
        {
          "label": "仰头叫",
          "img": "assets/shop/takin-plush.webp"
        },
        {
          "label": "背面",
          "img": "assets/shop/takin-plush-back.webp"
        },
        {
          "label": "生气版",
          "img": "assets/shop/takin-plush-angry.webp"
        }
      ]
    }
  ],
  "mine": [
    {
      "id": "mine-journal",
      "kind": "journal",
      "title": "数字手账",
      "subtitle": "印章、照片与一句观察",
      "body": "把旅程的地点、观察和印章排成自己的页面，编辑并导出留念。",
      "go": "",
      "cta": "翻开数字手账",
      "url": "",
      "author": "",
      "icon": "book",
      "hint": "暂为介绍，功能开发中"
    },
    {
      "id": "mine-gift",
      "kind": "guide",
      "title": "把观察带回家",
      "subtitle": "观察折册 · 层积纪念片",
      "body": "将数字观察与个人折册、池沿层积观察片等实体纪念设计联系起来。",
      "go": "",
      "cta": "看看纪念品构想",
      "url": "",
      "author": "",
      "icon": "leaf",
      "hint": "暂为介绍，功能开发中"
    }
  ]
};
