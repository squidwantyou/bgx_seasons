# seasons 本地 ID 对照表（给 BGA 映射用）

生成自 `src/protocol/seasons-cards-all.ts` 与 `src/server/rules/dice.ts`。BGA type 列已按主人 2026-12-09 核对确认：1–50、101–120、201–221、92→303、93→302、94→301、222→222。骰子映射已按 BGA 日志的 400 局、100 个 `(season,die,face)` 签名建立，见下文。

## 骰子（每季 5 颗，id 在季内唯一）

每颗 6 面，记法：`p{步数}:{奖励}`，召=召唤、转=转化、牌=抽牌、晶N=水晶，元素+数字=获得元素。

| 季 | 本地 id | 面1 | 面2 | 面3 | 面4 | 面5 | 面6 |
|---|---:|---|---|---|---|---|---|
| 冬·水 | 1 | 1:p1:召+水2 | 2:p1:转+水1+气1 | 3:p2:晶6 | 4:p2:晶2+水2 | 5:p3:召+火1 | 6:p3:召+转+气1 |
| 冬·水 | 2 | 1:p1:召+火1 | 2:p1:召+转+气1 | 3:p2:转+气2 | 4:p2:晶1+水2 | 5:p3:晶6 | 6:p3:召+水2 |
| 冬·水 | 3 | 1:p1:牌 | 2:p1:召+水2 | 3:p2:召+火1 | 4:p2:召+转+气1 | 5:p3:转+水1+气1 | 6:p3:晶3+水2 |
| 冬·水 | 4 | 1:p1:晶3+水2 | 2:p1:转+水1+气1 | 3:p2:牌 | 4:p2:召+水2 | 5:p3:召+气2 | 6:p3:召+转+火1 |
| 冬·水 | 5 | 1:p1:召+火2 | 2:p1:召+转+气1 | 3:p2:转+水1+气1 | 4:p2:晶1+水2 | 5:p3:牌 | 6:p3:召+水2 |
| 春·气 | 1 | 1:p1:召+气2 | 2:p1:转+气1+火1 | 3:p2:晶6 | 4:p2:晶2+气2 | 5:p3:召+转+火1 | 6:p3:召+土1 |
| 春·气 | 2 | 1:p1:召+转+火1 | 2:p1:召+土1 | 3:p2:晶1+气2 | 4:p2:转+火2 | 5:p3:晶6 | 6:p3:召+气2 |
| 春·气 | 3 | 1:p1:晶3+气2 | 2:p1:转+气1+火1 | 3:p2:召+气2 | 4:p2:牌 | 5:p3:召+转+土1 | 6:p3:召+火2 |
| 春·气 | 4 | 1:p1:召+气2 | 2:p1:牌 | 3:p2:召+转+火1 | 4:p2:召+土1 | 5:p3:晶3+气2 | 6:p3:转+气1+火1 |
| 春·气 | 5 | 1:p1:召+转+火1 | 2:p1:召+土2 | 3:p2:晶1+气2 | 4:p2:转+气1+火1 | 5:p3:召+气2 | 6:p3:牌 |
| 夏·火 | 1 | 1:p1:召+火2 | 2:p1:转+火1+土1 | 3:p2:晶6 | 4:p2:晶2+火2 | 5:p3:召+水1 | 6:p3:召+转+土1 |
| 夏·火 | 2 | 1:p1:召+水1 | 2:p1:召+转+土1 | 3:p2:晶1+火2 | 4:p2:转+土2 | 5:p3:晶6 | 6:p3:召+火2 |
| 夏·火 | 3 | 1:p1:晶3+火2 | 2:p1:转+火1+土1 | 3:p2:牌 | 4:p2:召+火2 | 5:p3:召+土2 | 6:p3:召+转+水1 |
| 夏·火 | 4 | 1:p1:召+火2 | 2:p1:牌 | 3:p2:召+转+土1 | 4:p2:召+水1 | 5:p3:晶3+火2 | 6:p3:转+火1+土1 |
| 夏·火 | 5 | 1:p1:召+转+土1 | 2:p1:召+水2 | 3:p2:晶1+火2 | 4:p2:转+火1+土1 | 5:p3:召+火2 | 6:p3:牌 |
| 秋·土 | 1 | 1:p1:转+水1+土1 | 2:p1:召+土2 | 3:p2:晶6 | 4:p2:晶2+土2 | 5:p3:召+转+水1 | 6:p3:召+气1 |
| 秋·土 | 2 | 1:p1:召+气1 | 2:p1:召+转+水1 | 3:p2:晶1+土2 | 4:p2:转+水2 | 5:p3:召+土2 | 6:p3:晶6 |
| 秋·土 | 3 | 1:p1:牌 | 2:p1:召+土2 | 3:p2:召+转+水1 | 4:p2:召+气1 | 5:p3:晶3+土2 | 6:p3:转+水1+土1 |
| 秋·土 | 4 | 1:p1:晶3+土2 | 2:p1:转+水1+土1 | 3:p2:牌 | 4:p2:召+土2 | 5:p3:召+转+气1 | 6:p3:召+水2 |
| 秋·土 | 5 | 1:p1:召+气2 | 2:p1:召+转+水1 | 3:p2:转+水1+土1 | 4:p2:晶1+土2 | 5:p3:召+土2 | 6:p3:牌 |

## BGA die_type → 本地骰子映射（2026-12-09 建立）

BGA 的 `chooseDie.args.die_type` 是三位数字：`season(1–4) + die(1–5) + face(1–5)`。BGA 的骰子有 bug，`face=6` 永远不出现；因此每颗骰只能观测到 5 个面，剩下 1 个本地面无法从日志确认。方法：对 400 局按 `gameStateChange id 28→30` 收集该玩家资源/召唤等级/水晶/抽牌，得到每种 `(season,die,face)` 的奖励签名；每个签名有 150–230 个样本。能量类型由卡牌费用反推确认：**1=气、2=水、3=火、4=土**（泽拉神盾 energy1=气1、熔岩核 energy3=火1、水晶球 energy4+3=土1+火1、时光魔环 energy2=水1+土1+晶2）。

BGA season 与本地季节一致：**1=冬/水、2=春/土、3=夏/火、4=秋/气**。每颗 BGA 骰的 5 个面与本地某颗骰的 5 个面**精确匹配**，且同季内 5 颗骰一一对应。表中「BGA 面1..5→本地面」按顺序给出；「未观测」是本地第 6 面（BGA 永不出现）。

| BGA season | BGA die | 本地季 | 本地元素 | 本地 die | BGA 面1..5 → 本地面 | 未观测本地面 |
|---:|---:|---|---|---:|---|---|
| 1 | 1 | 冬 | water | 4 | 6 / 4 / 1 / 5 / 3 | 2 |
| 1 | 2 | 冬 | water | 5 | 6 / 4 / 1 / 5 / 3 | 2 |
| 1 | 3 | 冬 | water | 3 | 2 / 4 / 5 / 1 / 3 | 6 |
| 1 | 4 | 冬 | water | 1 | 2 / 4 / 6 / 1 / 3 | 5 |
| 1 | 5 | 冬 | water | 2 | 3 / 5 / 1 / 2 / 6 | 4 |
| 2 | 1 | 春 | earth | 4 | 3 / 6 / 1 / 4 / 5 | 2 |
| 2 | 2 | 春 | earth | 5 | 2 / 3 / 6 / 1 / 4 | 5 |
| 2 | 3 | 春 | earth | 3 | 2 / 3 / 6 / 1 / 4 | 5 |
| 2 | 4 | 春 | earth | 1 | 1 / 4 / 5 / 2 / 3 | 6 |
| 2 | 5 | 春 | earth | 2 | 2 / 4 / 6 / 1 / 3 | 5 |
| 3 | 1 | 夏 | fire | 3 | 3 / 5 / 1 / 4 / 6 | 2 |
| 3 | 2 | 夏 | fire | 5 | 4 / 6 / 2 / 3 / 5 | 1 |
| 3 | 3 | 夏 | fire | 4 | 3 / 6 / 2 / 4 / 5 | 1 |
| 3 | 4 | 夏 | fire | 1 | 4 / 6 / 1 / 3 / 5 | 2 |
| 3 | 5 | 夏 | fire | 2 | 6 / 2 / 4 / 5 / 1 | 3 |
| 4 | 1 | 秋 | air | 3 | 2 / 4 / 6 / 1 / 3 | 5 |
| 4 | 2 | 秋 | air | 5 | 1 / 4 / 6 / 2 / 3 | 5 |
| 4 | 3 | 秋 | air | 4 | 1 / 3 / 6 / 2 / 4 | 5 |
| 4 | 4 | 秋 | air | 1 | 2 / 4 / 5 / 1 / 3 | 6 |
| 4 | 5 | 秋 | air | 2 | 4 / 5 / 2 / 3 / 6 | 1 |

注意：这是 **BGA `(season,die)` → 本地 `(element,die)`** 的映射，不是全局 die id 映射；`dieIndex` 还要在当前 BGX 骰池里定位本地 die，BGA 日志本身不提供 BGX 骰池，所以不能只凭 BGA 动作伪造 index。适配器应保留 `bgxDie`/`bgxFace` 元数据，等有 BGX 状态时再换 `dieIndex`。

## 卡牌（1–94 + 复制牌 222；BGA type 已确认）

| 本地 id | BGA type（已确认） | 中文名 | English | 类型 | 费用(2p) | 分 | 扩展 | 效果 typeKey |
|---:|---:|---|---|---|---:|---:|---|---|
| 1 | 1 | 风之护符 | Amulet of Air | 魔器 | 气2 | 6 | base | summon_gauge |
| 2 | 2 | 火之护符 | Amulet of Fire | 魔器 | 火2 | 6 | base | draw_cards |
| 3 | 3 | 土之护符 | Amulet of Earth | 魔器 | 土2 | 6 | base | gain_crystals |
| 4 | 4 | 水之护符 | Amulet of Water | 魔器 | 水2 | 6 | base | gain_energy |
| 5 | 5 | 伊斯塔的天秤 | Balance of Ishtar | 魔器 | 晶2 | 4 | base | balance_of_ishtar |
| 6 | 6 | 春意权杖 | Staff of Spring | 魔器 | 土3 | 9 | base | on_play_card_crystal |
| 7 | 7 | 时光魔靴 | Temporal Boots | 魔器 | 0 | 8 | base | temporal_boots |
| 8 | 8 | 伊欧的藏宝袋 | Purse of Io | 魔器 | 气1火1 | 6 | base | purse_of_io |
| 9 | 9 | 神圣金杯 | Divine Chalice | 魔器 | 水1气1火1土1 | 10 | base | divine_chalice |
| 10 | 10 | 忠诚的塞拉斯 | Syllas the Faithful | 使魔 | 火3 | 14 | base | syllas |
| 11 | 11 | 贪婪的菲格林 | Figrim the Avaricious | 使魔 | 晶3 | 7 | base | figrim |
| 12 | 12 | 先知娜丽亚 | Naria the Prophetess | 使魔 | 晶3 | 8 | base | naria |
| 13 | 13 | 奇异宝箱 | Wondrous Chest | 魔器 | 水1火1 | 4 | base | wondrous_chest |
| 14 | 14 | 乞灵犄角 | Beggar's Horn | 魔器 | 气1土1 | 8 | base | beggars_horn |
| 15 | 15 | 捣蛋魔骰 | Die of Malice | 魔器 | 0 | 8 | base | die_of_malice |
| 16 | 16 | 毁灭者凯恩 | Kairn the Destroyer | 使魔 | 气3 | 9 | base | kairn |
| 17 | 17 | 龙颈 | Amsug Longneck | 使魔 | 水1气1 | 8 | base | amsug |
| 18 | 18 | 魔法书 | Bespelled Grimoire | 魔器 | 水1土1 | 8 | base | bespelled_grimoire |
| 19 | 19 | 拉格菲尔德之盔 | Ragfield's Helm | 魔器 | 气3 | 10 | base | ragfields_helm |
| 20 | 20 | 财富之手 | Hand of Fortune | 魔器 | 气1火1土1晶3 | 9 | base | cost_reduction |
| 21 | 21 | 灰脸路易斯 | Lewis Greyface | 使魔 | 气1火1 | 6 | base | lewis |
| 22 | 22 | 艾欧里斯的符文石 | Runic Cube of Eolis | 魔器 | 晶20 | 30 | base | points |
| 23 | 23 | 魔力药剂 | Potion of Power | 魔器 | 火2 | 0 | base | potion_power |
| 24 | 24 | 梦境药剂 | Potion of Dreams | 魔器 | 气2 | 0 | base | potion_dreams |
| 25 | 25 | 知识药剂 | Potion of Knowledge | 魔器 | 水2 | 0 | base | potion_knowledge |
| 26 | 26 | 生命药剂 | Potion of Life | 魔器 | 土2 | 0 | base | potion_life |
| 27 | 27 | 时光沙漏 | Hourglass of Time | 魔器 | 水1气1火1土1 | 6 | base | on_season_change_energy |
| 28 | 28 | 辉煌权杖 | Scepter of Greatness | 魔器 | 水1气1火1土1 | 8 | base | per_magic_item_crystal |
| 29 | 29 | 奥拉夫的祈福雕像 | Olaf's Blessed Statue | 魔器 | 水3 | 0 | base | gain_crystals |
| 30 | 30 | 遗忘之瓶 | Yjang's Forgotten Vase | 魔器 | 水1火1土1 | 6 | base | on_play_card_energy |
| 31 | 31 | 元素护符 | Elemental Amulet | 魔器 | 0 | 2 | base | elemental_amulet |
| 32 | 32 | 光明之树 | Tree of Light | 魔器 | 土2 | 12 | base | tree_of_light |
| 33 | 33 | 邪术魔蛭 | Arcano Leech | 使魔 | 晶2 | 8 | base | arcano_leech |
| 34 | 34 | 水晶球 | Crystal Orb | 魔器 | 火1土1 | 6 | base | crystal_orb |
| 35 | 35 | 贪吃锅 | Glutton Cauldron | 魔器 | 0 | 0 | base | glutton_cauldron |
| 36 | 36 | 吸血鬼王冠 | Vampiric Crown | 魔器 | 水1气1 | 0 | base | vampiric_crown |
| 37 | 37 | 巨龙骸骨 | Dragon Skull | 魔器 | 水1火1土1 | 9 | base | dragon_skull |
| 38 | 38 | 阿尔戈斯森林的恶魔 | Demon of Argos | 使魔 | 水1气1火1土1 | 16 | base | demon_of_argos |
| 39 | 39 | 凝望者提图斯 | Titus Deepgaze | 使魔 | 火1 | 4 | base | titus |
| 40 | 40 | 风灵使者 | Air Elemental | 使魔 | 气3 | 12 | base | air_elemental |
| 41 | 41 | 盗窃妖精 | Thieving Fairies | 使魔 | 0 | 6 | base | thieving_fairies |
| 42 | 42 | 诅咒契约 | Cursed Treatise of Arus | 魔器 | 水1 | -10 | base | cursed_treatise |
| 43 | 43 | 神仆石像 | Idol of the Familiar | 魔器 | 水1气1火1土1 | 0 | base | per_familiar_crystal |
| 44 | 44 | 噬魂匕首 | Necrotic Kriss | 魔器 | 水1气2 | 6 | base | necrotic_kriss |
| 45 | 45 | 席迪特的魔灯 | Lantern of Xidit | 魔器 | 火3土3 | 24 | base | score_per_energy |
| 46 | 46 | 乌姆的封印箱 | Sealed Chest of Urm | 魔器 | 水2土1 | 10 | base | sealed_chest |
| 47 | 47 | 四季秘镜 | Mirror of the Seasons | 魔器 | 晶3 | 8 | base | mirror_of_seasons |
| 48 | 48 | 拉格诺的吊饰 | Pendant of Ragnor | 魔器 | 水1气1火1 | 0 | base | per_magic_item_energy |
| 49 | 49 | 暗影席德 | Sid Nightshare | 使魔 | 土1 | 6 | base | sid_nightshare |
| 50 | 50 | 诅咒之魂 | Damned Soul of Onys | 使魔 | 水1 | -5 | base | cursed_relic |
| 51 | 101 | 阿尔戈斯之心 | Heart of Argos | 魔器 | 土2 | 7 | ext1 | heart_of_argos |
| 52 | 102 | 丰饶羊角 | Horn of Plenty | 魔器 | 水1土1 | 4 | ext1 | horn_of_plenty |
| 53 | 103 | 妖精石碑 | Fairy Monolith | 魔器 | 土2 | 6 | ext1 | fairy_monolith |
| 54 | 104 | 赛琳娜的法典 | Selenia's Codex | 魔器 | 水1气1 | 6 | ext1 | selenias_codex |
| 55 | 105 | 伊斯塔的卷轴 | Scroll of Ishtar | 魔器 | 火2 | 7 | ext1 | scroll_of_ishtar |
| 56 | 106 | 麦瑟迪的魔灯 | Mesodae's Lantern | 魔器 | 水3气3 | 24 | ext1 | mesodaes_lantern |
| 57 | 107 | 女神雕像 | Statue of Eolis | 魔器 | 水1火1土1 | 6 | ext1 | statue_of_eolis |
| 58 | 108 | 神仆罗网 | Familiar Catcher | 魔器 | 气1火1 | 7 | ext1 | familiar_catcher |
| 59 | 109 | 伊欧的转化魔盘 | Io's Transmuter | 魔器 | 水1土1 | 6 | ext1 | transmute_on_crystal_die |
| 60 | 110 | 重生王座 | Throne of Renewal | 魔器 | 水1火2 | 10 | ext1 | throne_of_renewal |
| 61 | 111 | 复活药剂 | Potion of Resurrection | 魔器 | 火1土1 | 0 | ext1 | potion_of_resurrection |
| 62 | 112 | 远古珍宝 | Jewel of the Ancients | 魔器 | 火2 | 10 | ext1 | jewel_of_the_ancients |
| 63 | 113 | 泽拉神盾 | Shield of Zira | 魔器 | 气1 | 5 | ext1 | shield_of_zira |
| 64 | 114 | 禅定魔骰 | Steadfast Die | 魔器 | 气1土1 | 10 | ext1 | steadfast_die |
| 65 | 115 | 时光护符 | Amulet of Time | 魔器 | 水2 | 9 | ext1 | amulet_of_time |
| 66 | 116 | 邪术望远镜 | Arcane Telescope | 魔器 | 0 | 8 | ext1 | arcane_telescope |
| 67 | 117 | 阿尔戈斯的猎鹰 | Argos Hawk | 使魔 | 气1土1 | 4 | ext1 | argos_hawk |
| 68 | 118 | 篡夺者乌鸦 | Raven the Usurper | 使魔 | 火1 | 2 | ext1 | raven_the_usurper |
| 69 | 119 | 阿尔戈斯的守望者 | Warden of Argos | 使魔 | 气1 | 6 | ext1 | warden_of_argos |
| 70 | 120 | 暗影大鼠 | Ratty Nightshade | 使魔 | 晶2 | 8 | ext1 | ratty_nightshade |
| 71 | 201 | 龙魂 | Dragonsoul | 魔器 | 0 | 8 | ext2 | dragonsoul |
| 72 | 202 | 熔岩核 | Magma Core | 魔器 | 火1 | 0 | ext2 | magma_core |
| 73 | 203 | 天命不凡 | Twist of Fate | 魔器 | 0 | 0 | ext2 | draft_twist |
| 74 | 204 | 远古药剂 | Potion of the Ancients | 魔器 | 水1气1火1土1 | 0 | ext2 | potion_of_the_ancients |
| 75 | 205 | 艾赛尔的喷泉 | Ethiel's Fountain | 魔器 | 土2 | 7 | ext2 | ethiels_fountain |
| 76 | 206 | 科洛夫的表盘 | Dial of Colof | 魔器 | 水1火1土1 | 12 | ext2 | dial_of_colof |
| 77 | 207 | 永恒圣杯 | Chalice of Eternity | 魔器 | 水1气1火1土1 | 10 | ext2 | chalice_of_eternity |
| 78 | 208 | 凛冬权杖 | Staff of Winter | 魔器 | 水2 | 6 | ext2 | staff_of_winter |
| 79 | 209 | 古墓护符 | Sepulchral Amulet | 魔器 | 火2 | 8 | ext2 | sepulchral_amulet |
| 80 | 210 | 艾欧里斯复制器 | Eolis's Replicator | 魔器 | 水1 | 7 | ext2 | eolis_replicator |
| 81 | 211 | 伊斯特的竖琴 | Estorian Harp | 魔器 | 气1 | 8 | ext2 | estorian_harp |
| 82 | 212 | 时光魔环 | Chrono-Ring | 魔器 | 水1土1晶2 | 12 | ext2 | chrono_ring |
| 83 | 213 | 阿瑞斯的模仿 | Arus's Mimicry | 魔器 | 水1气1土1 | 10 | ext2 | arus_mimicry |
| 84 | 214 | 食肉铁青树 | Carnivora Strombosea | 魔器 | 气1火1土1 | 12 | ext2 | carnivora_strombosea |
| 85 | 215 | 乌姆的灵魂牢笼 | Urmian Psychic Cage | 魔器 | 晶2 | 10 | ext2 | urmian_psychic_cage |
| 86 | 216 | 拉格菲尔德的仆从 | Servant of Ragfield | 使魔 | 气1火1 | 10 | ext2 | servant_of_ragfield |
| 87 | 217 | 阿尔戈斯的魔藤 | Argosian Tangleweed | 使魔 | 气1土1 | 14 | ext2 | argosian_tangleweed |
| 88 | 218 | 伊欧的爪牙 | Io's Minion | 使魔 | 气1 | -5 | ext2 | ios_minion |
| 89 | 219 | 猫头鹰的神谕 | Otus the Oracle | 使魔 | 水1气1 | 10 | ext2 | otus_the_oracle |
| 90 | 220 | 暗影诡计 | Crafty Nightshade | 使魔 | 火1 | 4 | ext2 | crafty_nightshade |
| 91 | 221 | 放逐者伊古拉魔 | Iguramel the Banisher | 使魔 | 晶3 | 7 | promo | iguramel |
| 92 | 303 | 水晶泰坦 | Crystal Titan | 使魔 | 火1 | 9 | promo | crystal_titan |
| 93 | 302 | 拉格菲尔德法球 | Ragfield's Orb | 魔器 | 水1气1火1土1 | -5 | promo | ragfields_orb |
| 94 | 301 | 叛逃者斯毕德威 | Speedwall the Escapist | 使魔 | 0 | 7 | promo | speedwall |
| 222 | 222 | 复制魔法牌 | Replica | 魔器 | 0 | 7 | base | replica |

## 徽章

| badgeType | 名称 | 效果 | 参数 |
|---:|---|---|---|
| 1 | 交换徽章 | 2 个能量换成任意 2 个能量 | `fromElements:[2]`, `toElements:[2]`, 可选 `paidSources` |
| 2 | 晶化徽章 | 本行动轮获得晶化权，每枚晶化 +1 | 可选 `element` |
| 3 | 召唤徽章 | 召唤等级 +1 | 无 |
| 4 | 抽牌徽章 | 本次抽牌骰改为摸 2 选 1 | `dieId`（必须是自己本行动轮选中的骰子） |
