// ==UserScript==
// @name         PokeCatch 便签
// @namespace    muse.pokecatch.trainer
// @version      1.0.63
// @updateURL    https://raw.githubusercontent.com/TAC650/bianqian/main/pokecatch-trainer.user.js
// @downloadURL  https://raw.githubusercontent.com/TAC650/bianqian/main/pokecatch-trainer.user.js
// @description  PokeCatch (pokecatch-online.app) 局内便签面板:战斗/资源/图鉴/设置四页小工具
// @match        https://pokecatch-online.app/*
// @match        https://pokecatch-online.pages.dev/*
// @run-at       document-start
// @grant        none
// ==/UserScript==
/*
  v1.0.6 变更(2026-11-27,针对用户最新反馈“图鉴只有关都、一键解锁全部地区没用”):
  - 图鉴两按钮重新启用:白屏真因已查明是“两个存档冲突窗+已在另一标签页打开死循环”,不是仿造 dex 条目搞崩存档,
    v1.0.5 禁用按钮的前提已收回;解锁前照常自动备份,出问题可退回。
  - 图鉴诊断扩到全地区:按关都/城都/丰缘/神奥/合众分段计数,并取样 152/157/252/387/494/649 的真实条目,
    之前只取样关都编号,看不出其它地区的情况。
  - 百分百捕获改成“智能捕获”:进战斗、要扔球前再开,10 秒后自动关,随机数只在扔球窗口内归零,
    不再全程归零把野怪全顶成 100 级闪神兽。老“常开”模式已去掉。
  - 实话:此前实测 dex 表已满 151/151 但图鉴页只认 85/151,说明补条目未必能让图鉴页计数涨;
    先点诊断看各地区实际条目数,再决定要不要点解锁,别指望一次点亮全图鉴。

  v1.0.2 变更(基于实测失败的定位):
  - v1.0.1 实测 +10,000 金币未生效:游戏拿着内存里的旧余额高频自动落盘,写回后不到1秒就被覆盖。
  - 本版改用「守卫改值」:改值后拦截游戏对该存档键的每次写入,把修改以增量/绝对值重新叠加进去,
    游戏再怎么落盘都覆盖不掉;随即刷新,游戏读到的就是改后的存档。金币按增量叠加(不吃掉期间的战斗收益)。
  - v1.0.9(读游戏源码包 app.e2eb68ec8c.js 定案):捕获判定在函数 pt 内,是其中唯一的直接随机调用(4次摇晃,每次<概率^0.25)——钩子改为只对调用栈顶为 pt 的随机数返回0,伤害/遇敌不受影响;另守卫常驻金果增益 buffs.capture={key:golden-razz-berry}(×1.5)。无限生命旧实现要求 maxHp 字段而真存档没有、从未触发,改为落盘把所有宝可梦 hp 钉 99999。体力开关删除。
  - v1.0.10:用 acorn 语法树解析 bundle 定案遇敌生成函数为 As(8444字),其内部恰有6处直接随机调用(道具表权重/梦幻几率/闪光/幻影面具/夜晚入睡/道馆类别),物种与等级走辅助函数不在其中——闪率开关改为只对调用栈顶为 As 的随机数返回0,野怪必闪且遇敌分布不变(用户实测 v1.0.9 的 pt 捕获拦截有效)。v1.0.11:用户实测 As 全归零会连带把 MEW_CHANCE(源码定值 3e-4)判定也放行、每只遇敌变时拉比——改为返回 0.0005,卡在 0.0003 与闪率(图鉴全齐×2+星星果×2=1/512≈0.00195;仅图鉴 1/1024≈0.00098)之间,只放行闪光。v1.0.12:用户要求闪率不要 100%(只只闪会全屏通报)——改回可调百分比:钩子对 As 调用先按设定概率掷一次门,命中才返回 0.0005,实际出闪率≈设定值(默认 10%)。
  - v1.0.13:用户实测 v1.0.9 的 hp 钉 99999 仍没用——读源码上限公式定案:curHp=min(存档hp, 现算上限 ot),ot=种族HP×等级系数×Da()×(hpMult||1),单钉 hp 必然被钳回正常上限;改为同时钉 hpMult=999(宝可梦自带字段,游戏战斗系统自己也给单位设这个值)并 hp=999999,血池约×999;落盘值须刷新页面才载入内存生效。v1.0.14:用户指出 Lv.100 与无限生命把对手也开了——属实:旧版按形状全存档递归匹配,adv.battle.enemies 对手快照也被钉了 hpMult/hp、点 Lv.100 也会扫到对手;改为只认主存档 mons+寄养 pension 名单,并按指纹(hpMult=999 且 hp=999999)清理已误钉的敌方快照。v1.0.15:开关状态持久化到 localStorage(__pctToggles),刷新自动恢复——此前用户为无限生命刷新页面后闪率/捕获被清零、误以为失效(15:12 验证时闪率开关确为 OFF;恢复后实测野外 8 遇敌 8 异色,机制无恙)。另实测:异色捕获本地无全屏弹窗,曝光面是云端世界墙(WALL,45秒轮询,走 Supabase 云连接;本地/掉线时墙为空、自己的事件也发不出去)。v1.0.16:用户报 Lv.100 按钮没用——根因同最早的金币 bug:actLevelUp 只写一次存档文件,游戏运行中内存是旧等级,下一次自动存档(数秒内)就把文件盖回;13:13 那次生效是恰好中间刷新过。改锁定式:guard.level 开后 patchLevelOnData 在每次落盘把主存档 mons+寄养的 level 钉 100(与 HP 同口径、只限自己),按钮文案随状态切换,状态进 __pctToggles 持久化。v1.0.17(用户拍板):不要一创建就自动升 100,升级由用户自己决定——撤销 Lv.100 锁定,改回手动一键升:guardedApply 的 byKey 值补丁只钉住点击时那批等级路径,新抓的宝可梦是新路径、不受影响;同时守卫改为脚本初始化即安装(赶在游戏捕获原始 setItem 引用之前),堵住此前疑似绕过导致钉不住的竞态。实测定位(15:51-15:56):当前丰缘队伍确实住在主存档 mons 数组尾部(mons.158-168,精简 6 字段格式),游戏每到新地区从头开队、旧地区宝可梦保留在同一数组前面;SAVE_KEY 仍为 gachamon-save-v1(bundle CONFIG 实证),pokecatch-save 系列与 -mine/-top 后缀键为云同步影子键。v1.0.18:16:09 受控实验定案——点旧按钮后守卫写回链太慢(全量扫描+diff 数秒),期间游戏自动存档与云上传把旧等级盖回,且 bundle 实证云同步按 badges/updatedAt 比较存档新旧、旧 updatedAt 的本地修改会被云端旧档压掉;另点击后游戏出现约 3 分钟「游戏加载失败」(网络字样、自行恢复,属网络抖动非存档损坏)。用户提醒第一次成功(13:13)时敌方没被升:核对属实且现行代码同样只碰自己 mons+寄养名单、不碰 adv.battle.enemies(且敌方快照每场战斗重新生成)。改快速通道:点按钮只读主存档新鲜原文→改等级(仅自己名单)→updatedAt 拨快 120 秒→守卫值补丁兜底→150ms 内写回并刷新,复刻第一次成功的「改完即全新加载」条件。v1.0.19:全套回归(2026-11-27 16:31-16:52)查出总根源——patchBuffsOnData 自 v1.0.9 起被调用却从未定义,守卫钩子每次落盘在 stringify 前抛错被 try/catch 吞掉,byKey 增量、HP 钉定、增益钉定全被静默丢弃;只有走 writeBack 直写的功能(金币、Lv.100 快速通道、图鉴)活着,这就是「改好一个坏一个」。本版补回 buff 钉定(金果 golden-razz-berry capture×1.5、星星果 starf-berry shiny×2,until 滚动 8h、剩余<1h 才续),钩子改逐补丁隔离 try/catch。回归实测:闪率 50% 野外 10 遇 7 闪、捕获 10/10;无限生命因钩子 bug 未生效(742/742),本版修;图鉴只剩 173/649(中午曾全解锁,疑被云端旧档覆盖),待重新解锁;道具 +999 点后无可见效果(精灵球不进背包列表),未证实。新增生蛋闪率:源码定案蛋异色由 hatch 时 ao(egg) 决定(蛋有 shiny 字段直接用,否则 an("egg",k) 固定种子 roll 比 eggRate),故守卫在闪率开启时给每颗未定性蛋按面板百分比 roll 一次,中写 shiny=true、未中留 __pct 标记防重 roll。v1.0.20:用户报「闪光又没用了」——18:06-18:13 实测闪率机制无恙(100% 野外 6/6 全闪、共 10 只,钩子计数 104 万+),真问题是闪率行的开关被排版挤坏:该行 label 不在 flex 直属层、label 默认 inline 使 width:38px 失效,开关缩成一条缝,鼠标点不中且看着像关着(用户把百分比填了 100 但开关根本没打开)。修:.sw 加 display:inline-block+vertical-align:middle,三开关同尺寸;页脚/设置页/启动日志的版本号统一走 VERSION 常量(v1.0.19 时页脚漏改、与日志不一致,一并根治)。v1.0.21(2026-11-28 游戏更新适配):新 bundle app.d950db2210.js——SAVE_KEY 不变、MEW_CHANCE 仍 3e-4、果子 id 与 hpMult 公式不变;但①捕获扔球函数 pt 改名 wt(摇晃判定仍是 Math.random<prob^0.25 四连,钩子改认 wt 并兼容 pt);②野外异色改制:不再走 Math.random,改由 d.fixedRoll("wild", nextWild()) < shinyRate×buffMult 固定种子决定(与蛋/化石同制),旧 As 定点调制失效——改在主世界包住 window.Game.fixedRoll:seed==="wild" 时按面板百分比直接返回 0 判闪,其余种子(egg/fossil/geode)原样透传;面板状态行新增「野外闪率种子钩子:已接上/未接上」(data-pct-fr)。蛋异色 ao() 逻辑未变(先读 egg.shiny),存档侧盖章继续有效。v1.0.21 实测无效(2026-11-28 00:35-00:45):面板/钩子/开关都正常、状态行「种子钩子:未接上」、野外 6 遇 0 闪——深挖 bundle 定案:模块命名空间是包内闭包对象(变量 mr),从未挂到 window,window.Game 根本不存在;且 __seal 后 Yi() 把模块函数属性逐个改成不可配置的锁定 getter,setter 只 warn 不赋值——运行期包 fixedRoll 双重无路。v1.0.22 改加载前拦截:注入钩子守住 Node.prototype.appendChild/insertBefore,boot.js 插入 app.*.js 脚本时先扣下,fetch 其源码(CDN 带 Access-Control-Allow-Origin:*、页面无 CSP),把全包唯一的 X.fixedRoll("wild",Y) 调用改写为 ((window.__pctGate&&window.__pctGate())?0:X.fixedRoll("wild",Y)),再以 blob URL 放行;__pctGate 由面板 postMessage 的百分比驱动(用钩子保存的原始 Math.random 掷点,关/0% 时恒 false、原判定原样保留)。化石/晶洞的 fixedRoll 调用不碰。状态行改报「野外闪率补丁:已打上/未打上/准备中」(data-pct-patch,改写命中数恰为 1 才算打上,拉取失败则放行原脚本并报未打上)。本地已验:改写在真 bundle 上命中 1 处、改后整包语法解析通过;实机待用户装后验。v1.0.23(2026-11-28 09:06 用户报百分百捕获没用了):游戏又更新(bundle app.ed6f25e306.js)——捕获扔球函数三度改名 wt→mt(函数 mt,摇晃循环 for(;Ya<4&&Math.random()<Xa;)Ya++ 结构不变),且包尾模块把 Math.random 换成自家包装(ke() 供随机),栈上多一层、认帧名+固定深度的旧钩子双重失效。修法:捕获也改走加载前结构补丁——全包唯一的 for(;X<4&&Math.random()<Y;) 改写为 for(;X<4&&((window.__pctCap&&window.__pctCap())?0:Math.random())<Y;),__pctCap 直读面板捕获开关;状态行分列「捕获补丁」(data-pct-patchcap);栈钩子保留作兜底(扫描 2-5 层帧名 pt/wt/mt)。离线验:当前 bundle 上闪率、捕获两模式各命中 1 处。v1.0.23 神兽捕获已由用户自测通过(2026-11-28 13:54「已经能百分百捕捉神兽了」)。v1.0.24(2026-11-28,用户问孵蛋时间能减少么):源码定案——蛋 hatchAt=laidAt+HATCH_MIN*6e4(HATCH_MIN=240,即 4 小时),可孵判定 lo() 就是 now>=hatchAt,界面倒计时直读存档字段;存档加载时游戏只把 hatchAt 往下钳到 laidAt+240 分钟(改小不回弹),时钟防作弊只处理 laidAt 在未来的情况、只改 hatchAt 不触发。做法两件:①资源页「全部蛋立即孵化」按钮——Lv.100 同款快速通道把现有蛋 hatchAt 改到 now、写回刷新;②「新蛋孵化缩短」开关+分钟数(默认 5)——加载前补丁新增第三处改写:全包 2 处下蛋点 hatchAt:X+CFG.HATCH_MIN*6e4 改为 hatchAt:X+((window.__pctHatch&&window.__pctHatch())||CFG.HATCH_MIN*6e4),__pctHatch 由面板 postMessage 的 hatchMin 驱动(关时返回 null 走原值);状态行加「孵蛋补丁」(data-pct-patchhatch,命中恰 2 处算打上);开关状态进 __pctToggles 持久化。v1.0.24 立即孵化实测无效(2026-11-28 14:05 诊断):面板 v1.0.24、三补丁全「已打上」,培育屋 4 颗蛋全在孵化器(孵化器即 pension.eggs 本身,目标数组没错);点执行后刷新,4 颗蛋倒计时只按真实时间减少、未变可孵。定案:按钮只有一次性直写、没有守卫兜底——刷新载入时云端旧档可抢先(sn/Ln),且诊断期间存在第二个活着的游戏实例(用户在另一标签白银山抓了异色狃拉、与诊断标签共用 localStorage 每 3 秒落盘)会把修改盖回;bundle 里 hatchAt 赋值只有加载钳制与时钟异常平移两处,不存在按 laidAt 重算。v1.0.25 修:按钮点下后武装 guard.hatchNowUntil(10 分钟),守卫每次落盘把所有蛋 hatchAt 压到当前时刻(新增 patchHatchNowOnData 并纳入钩子门控),与 Lv.100 的防覆盖同理;诊断用的多余游戏窗口已由助手关闭。v1.0.25 立即孵化已由用户实测通过(2026-11-28 14:30「快速孵蛋可以了」;中间小插曲:助手每次交付文件同名,用户一度装到下载夹里的 v1.0.24 旧副本,改发带版本号文件名后解决——今后交付一律用带版本号的文件名)。v1.0.26(用户问「能增加孵蛋闪率么」):蛋闪率从野外闪率里独立出来——资源页新增「蛋闪率」开关+百分比(默认 50%),patchEggsOnData 改读 state.eggPct 且不再要求野外闪率开启,守卫门控纳入 eggShiny;__pct 标记语义改为「上次掷骰用的百分比」,把概率调高后,旧蛋(此前低概率没中的)会在落盘时按新概率补掷一次,已带 shiny 的蛋不碰;战斗页野外闪率说明里关于蛋的旧文案已同步改掉。蛋闪率的实机验证仍欠:开 100% 后盖章现有蛋→立即孵化→看是否出闪。v1.0.27(用户问「无限生命改的 hp 几万能交换么」后拍板加):战斗页新增「交换前清理血量」按钮——查证:trade_create 把 mon 对象原样发服务器挂单、客户端不清洗,hpMult/hp 会跟过去;对方游戏血量公式认 hpMult(服务器是否转发/清洗看不到),且挂单公开可见、游戏有 admin_ban/admin_take_mons,风险明确。清理逻辑 cleanHpOnData:只清带 hpMult 的宝可梦(玩家存档里出现 hpMult 即是被钉的),hpMult 与 hp 一并删(hp==null 游戏按满血读),handler 先关无限生命开关防守卫重钉,再快速通道写回刷新。v1.0.27 清理实测无效(2026-11-28 16:12 诊断):点清理刷新后设置页搜 hpMult 仍 88 处=999 一个未少(84 mons+1 pension+3 under.slots;另发现 under.slots[].mons 也有钉副本),急冻鸟卡片 797/797 前后未变(那只本身没被钉、对照无效,计数才是证据)。定案:同 v1.0.24 的病——一次性直写无守卫兜底,刷新载入的云端/内存旧档盖回;且诊断期间宝可梦 543→551 只、新抓的 mons.541-543 也带 999,证明另有活着的游戏实例(用户主玩标签,内存里无限生命开着)在每 3 秒落盘重钉全队。v1.0.28 修:武装 guard.cleanHpUntil(10 分钟)+patchCleanHpOnData 进钩子链(无限生命关着时每次落盘自动清),cleanHpOnData 补扫 under.slots,按钮文案加「只留一个标签、在你玩的标签里点」。v1.0.29(用户要求:无限生命改成打不掉血/无敌,不要血池×999):源码定案——全游戏主战斗引擎只有一个伤害落点 Xt(p,b):p.hp=Math.max(0,curHp(p)-b)(全包 Math.max(0,X.curHp(Y)-Z) 仅 1 处;普通攻击/多目标/反击/状态毒伤/混乱自伤全走它),敌方单位由工厂 ka() 统一带 foe=true、己方没有。改走加载前补丁第四处:.hp=Math.max(0,X.curHp(Y)-Z) 改为伤害项先过 ((__pctInv&&__pctInv()&&!Y.foe)?0:Z);状态行加「无敌补丁」(data-pct-patchinv,命中恰 1)。原「无限生命」开关(tgHp)改语义为无敌:状态走 postMessage 的 inv 字段,guard.hp 钉血永久停用(保持 false),旧 __pctToggles 的 hp:true 恢复时迁移为无敌;已钉的 88 处印记仍用清理按钮清。团战/世界Boss 是另一套伤害行(@1156275 Dt.hp=...,且服务器记账),不在覆盖内。v1.0.29 已由用户在 iPhone Safari(Userscripts App)实测可用(2026-11-29 09:24「可以了」;注意下载到手机的文件名会丢 .user.js 后缀,须在文件 App 里改名补上 Userscripts 才认)。v1.0.30(用户要求):最小化改成向右收掉——点标题栏「—」整块面板隐藏,屏幕右边缘留竖排小标签「◀ 修改器」(高度跟随面板当前 top),点标签恢复;旧的只折叠 pctBody 的行为废弃。v1.0.31(用户要求):①去「修改器」名——@name 改「PokeCatch 便签」、面板标题改「便签」、页脚与小标签同步,截图里看不出是修改器;②新增截图隐藏:标题栏加「隐」按钮,点后将面板与小标签全隐藏,只在屏幕右上角留 38×38、透明度 .03 的热区 #pctGhost,点热区恢复;③修拖动:标题栏 CSS 加 touch-action:none——触屏上没有它时拖动被浏览器当滚动手势吞掉(pointercancel),这就是「可移动没了」的原因(桌面鼠标不受影响)。v1.0.32(用户报团体战不能百分百捕捉):游戏又更新(bundle app.adfde98d5a)——扔球摇晃循环改制,不再调 Math.random(),改调 pt():有 wk 的遇敌走种子随机 Pa(wk,"wildcatch"),其余走游戏自家随机 da;旧捕获补丁模式(Math.random 版)命中 0、全场捕获其实都已失效,只是野外多为重复自动收服/高概率看不出来,团战 boss 概率低(RAID.CATCH)才暴露。团战捕获走的是同一个扔球函数(保底大师球是 pityReady 时传 {prob:1} 的 A 参数),修法:捕获补丁模式改为 for(;X<4&&FN()<Y;) 的通用形(掐住 FN() 调用本身,种子/普通随机都覆盖),旧 Math.random 形作 fallback(nCap===0 时才试)。v1.0.33:接入自动更新——脚本托管到 GitHub 仓库 TAC650/bianqian(公开仓,raw 直链),头部加 @updateURL/@downloadURL,油猴按其更新设置自动检查并装新版(设置在面板 localStorage、不随脚本更新丢失);今后发新版须同步推送该仓库。iOS 的 Userscripts App 不支持 @updateURL 自动更新,手机仍手动换文件。v1.0.34(2026-11-29,用户发来第三方「自动升阶刷级口味 v1.5.9」包要求把升阶口味做进来):新增第五页签「进阶」——升阶+刷口味,移植自该包的核心机制但换了路子:①加载前补丁新增第五处改写:把 bundle 里唯一的 X.App={refresh: 前面加上 globalThis.PC=X,把游戏模块命名空间暴露出来(状态行加「模块补丁」,命中恰 1 才算打上);②进阶功能全部调游戏原生接口(Underground.rankUp 升阶、Game.useItem 吃自己的糖补级、Game.feedTaste 喂口味、Game.useMystery 彩虹方块解锁/重抽),不直接改存档字段、落盘走游戏自己的 save,因此不需要守卫;面板经 postMessage 发命令、页面模块回传日志。升阶口径与原包一致:Lv.100+同属性同阶宝石(需当前阶+1 颗)才升,升后阶+1、等级回 5、经验清零,最高 5 阶;自动补级默认关(开了才吃糖)、连续升阶默认关。口味:五种口味(辣攻/酸防/干特攻/苦特防/甜速)、每只上限默认 30 颗、可选 20 种目标性格(达到就停)、未解锁先用彩虹方块开、下降项撞车用彩虹方块重抽(默认最多 3 次)。没搬的:对方的强制离线(拦截云同步——用户要在线交换/云存档,搬了反而坏事)、自动刷级(操纵冒险状态机长跑的机器人,与手动 Lv.100 重叠且脆)、树果(只服务于刷级)、非法精灵检测红框(与升阶口味无关)、对方的隐藏自检(?pc-self-check=1 会白送宝石/神奇糖果并强升一只——查证属实,不搬)、精灵选择弹窗(先用队伍/全部两档范围顶着)。离线验:五处补丁在当前 bundle(app.adfde98d5a 样本)各命中 1/1/2/1/1、改后整包解析通过;进阶模块用假原生接口跑了 5 个场景 21 项断言全过(升阶/连续补级/口味解锁+性格/撞车跳过/预览不改数据)。实机待验:模块补丁状态行、升阶一只、刷口味一只。v1.0.35(2026-11-29,用户实机报「刷口味开始变了,但是属性没涨」):查 bundle 定案——调用没错(与原包同一条链:Game.feedTaste(uid,属性键),喂后只改 mon.taste 并走游戏自己的 save,原包也没有额外的重算/刷新步骤),是机制+我们显示两头的问题:①口味不加固定点数,只养「口味点数」(每颗 +1、满 25 点),属性=floor((floor(2*种族值*等级/100)+5)*阶倍率*口味倍率)(Game.statsOf),口味倍率=1+eff(点数)−(下降项 0.2),eff 是递减曲线(1 点 +1.26%、5 点 +5.92%、25 点封顶 +20%);低等级/低种族值时单颗涨幅 <1 点被取整吃掉,数字不动(Lv40 伊布喂 1 颗攻击 49→49、喂 3 颗才 49→50;Lv100 喷火龙喂 5 颗 173→183);且喂一种会按二次曲线衰减另一种已养成的口味、加成总额封顶 20%,此消彼长。②我们的完成日志只打口味点数、没打真实属性,刷完也没像升阶那样调 App.refresh,游戏界面停在旧数字。修(只动口味,升阶/金币/Lv.100 等口径未碰):喂前/喂后用游戏原生 Game.statsOf 读真实属性,日志打「真实攻击 A → B(+d)」和加成百分比;涨幅被取整吃掉时明说机制;衰减了别的口味时打提示;每只刷完调 App.refresh 刷新游戏界面;进阶页文案改成真实口径(删「加属性点」说法)。离线验:模拟测试升级为 bundle 真语义(TASTES.feed/eff/mult/draw 与 statsOf 逐行复刻),8 场景 40 项断言全过(含解锁+性格、低等级取整、衰减、真实涨幅);五处补丁命中数不变(闪率1/捕获1/孵蛋2/无敌1/模块1)。实机待验:刷口味看日志真实属性行与游戏界面数字。v1.0.36(2026-11-30,用户实机报「全队升 Lv.100 把电脑里当前地区的也全升了」,并要求每个可改数值标出上限在哪、超了会不会封号):①升 Lv.100 改为只升出战队伍——根因:btnLv 旧代码 pin 遍历整个 data.mons,而 mons 是全地区收藏共用的一个数组(每到新地区从头开队、旧地区精灵留在同一数组里,电脑里的也在里面),外加寄养 pension 也一并钉,范围天然超标,byKey 守卫补丁也照着这份全量名单生成、重放同样放大。修:新增 levelUpTeamOnData(纯函数,可测),只认存档 team 数组的 uid 名单(bundle 实证:游戏自己用 i.team.includes(mon.uid) 认队伍,精灵工厂 ss() 生成的每只都带 uid),补丁只从队伍名单生成;读不到 team 名单直接取消,绝不退回全升;寄养不再升。②数值上限盘点+标注+超线确认——硬上限(bundle 写死):等级 100(CONFIG.MAX_LEVEL:100,精灵生成 ss() 里 level 先过 Math.min(MAX_LEVEL,...) 钳制)、口味点数 25/项(CONFIG.TASTES.MAX:25,feed 里 Math.min(s.MAX,...) 封顶、合法性校验 _e 也按 MAX 判)、阶 5(Underground 配置 RANK_MAX:5,rankOf 满阶报 Rang maximum)、新蛋孵化 240 分钟(CONFIG.HATCH_MIN:240)、概率 100%(闪率/蛋闪率输入与代码双向钳 1-100)。无硬上限:金币 money(bundle 全文无 money 封顶,收入直接相加)、单种道具数量(Game.addItem 即 ro:i.items[v]=Jn(v)+Te,无钳制)——给经验线并在面板明说性质:金币总量 100 亿(用户自改到过、没出事的观察值,仅观察不保证;云端 save_put/save_push 的服务器校验在 bundle 里看不到,不能说超了一定没事)、单种道具 9999(正常玩家长期积累千级量级的保守线,无代码依据、经验值)。代币是服务器记账、本地存档无字段,不存在本地上限。执行前警告 warnOverSoft:金币按改后总量、道具按现有+新增算,超经验线先写日志警告再弹 confirm,用户取消就不执行——不静默放行、也不硬拦;高级数值表手动改值同规(level>100 按硬上限警告确认,money/items 字段超线走同一警告)。面板各数字输入旁已加小字:硬上限写「游戏上限 X」,无硬上限写「无游戏上限;经验线 X」。离线验:新增 tools/test-v1036.cjs(假存档断言只升 team 名单:同地区电脑里/旧地区/寄养全不动,守卫按 byKey 路径重放到旧档副本后仍只有队伍变;overSoft/warnOverSoft 边界与取消路径);原 test-adv/test-bundle-patch 复跑全过。实机待验:点升 100 后查电脑里同地区一只非队伍精灵等级没变;金币把总量填超 100 亿应先弹确认。v1.0.37(2026-11-30,用户拍板):删掉资源页「代币」条目整块——代币是服务器记账、本地存档无字段、本地改不了,入口留着点了一定没用;连带删除专用函数 findTokenField/actAddToken 与 btnToken 按钮绑定,不留死按钮。设置页高级数值表按存档真字段通用生成、与此无关,未动;其余功能与上限口径一律未动。离线验:node --check 通过,test-v1036/test-adv/test-bundle-patch 三套复跑全过,五处补丁命中数不变(闪率1/捕获1/孵蛋2/无敌1/模块1)。v1.0.38(2026-11-30,用户报训练家卡「已捕获 158 只异色 · 见过 653 只」太嚣张、并指一键全图鉴 649/649 也太扎眼,要改回实际):先查 bundle 定源——训练家卡正面(TrainerCard 渲染)那行是 {shinySpecies} chromatiques capturés · {seenShiny} vus:①「已捕获异色」=shinySpecies,是卡数据构建 ve() 里 new Set(ownedMons().filter(shiny).map(id)).size,游戏按真实自有精灵(ownedMons=主收藏 mons+寄养 pension.mons+地下 under.slots 的 mons)现算的种数,没有存档计数器字段可改——它本来就是实际数(补丁让他真抓/真孵到了那么多异色种),要降只能放生异色,本版不做;②「见过」=seenShiny 表键数,正是 v1.0.6 起一键解锁给 1-649 全种写了 seenShiny=true 造出来的;游戏物种数据 POKEDEX 恰 649 种(id 1-649,两份 bundle 样本实测),653 多出的键是形态 id(FORMS 表 35101 等,游戏自己会往 seen 里记形态键)。图鉴侧定源:图鉴页计数与卡上圆环都数 dex 表键数;地区「图鉴完成」加成判定 Dt=regionDexIds.every(id=>dex[id] 存在),shinyRate=SHINY_RATE*(本地区全齐?2:1)——只看 dex 条目存在性,不看 seen/seenShiny、不看 caught 次数,所以清 seenShiny 不掉加成,清 dex 才掉。存档载入净化(U/H 路径)对 seenShiny 只增不删:按自有异色回填 本种+进化链源头(EVOLUTIONS 反推,多边兽线 233/474 被 family 标记截断),故按同一口径重算的值刷新不回弹。本版在图鉴页新增两个独立按钮:「训练家卡数字改回实际」只重算 seenShiny(自有异色种+链源头),不动 dex/seen;「图鉴改回实际」把 dex/seen/seenShiny 一并只留自有种(自有种缺 dex 条目按 Yn 原生格式补一条),mons 本身一律不动。代价明示在按钮旁与日志:图鉴改回实际后,没集齐的地区失去图鉴完成 ×2 加成(有闪率补丁影响不大),卡上图鉴计数随 dex 联动下降——两按钮建议顺序:只嫌卡上见过数点第一个即可;两个都嫌先点图鉴那个(它已含 seenShiny 清理),卡按钮再点只会报已是实际值。两按钮都走 guardedApply 守卫落盘+刷新,进化链表优先经进阶模块从页面 PC.EVOLUTIONS 现取,取不到用内嵌的 bundle 实测表(319 条)兜底。离线验:新增 tools/test-v1038.cjs(假存档断言口径/链回填/形态键清理/mons 不动/地区完成变化/守卫重放+游戏净化回填模拟不回弹),原三套复跑全过。实机待验:点按钮后刷新看训练家卡与图鉴页数字、图鉴完成标记变化。v1.0.39(2026-12-01,主号 aatac650 被封 user_banned 后救档):设置页新增「导入备份文件」——选导出的 pokecatch-backup.json(包装格式取 .local、平铺 dump 也认),只取其中 gachamon-save-v1 一把钥匙写回,不碰当前账号的登录/token/云同步键;导入前先 ensureBackup 备份当前档,写入前弹确认框显示训练家/宝可梦数/金币,updatedAt 拨快 120 秒让本地档在启动比较中压过目标号云档、随后同步上去。此前定案:面板原本没有文件导入、游戏自身设置→账号也没有导入/导出,跨号搬档只能走这一条。v1.0.40(2026-12-01,用户实机报 v1.0.39 导入点了确认还是没用):同 v1.0.24/27 的病——一次性直写无守卫兜底,刷新载入时游戏内存里的旧档落盘/云端旧档把导入盖回。修:导入武装 10 分钟守卫(patchImportOnData,标记 __pctImport 持久化、跨刷新存活):窗口内每次落盘若写进来的训练家不是导入档的,整份替换成导入档;写进来的已是导入档训练家(游戏已读进去)则自动解除,不回滚正常游玩;updatedAt 拨快改 2 小时,写回后 150ms 刷新(原 600ms)。v1.0.41(2026-12-01,用户实机报 v1.0.40 守卫导入仍被盖回):查今晨新 bundle(app.c6e894e455)云同步判定定案两处病:①新旧比较先看 lastTick(概况函数 q 的 at=lastTick||updatedAt;指纹 Ra 又把 lastTick/updatedAt 排除),v1.0.40 只拨 updatedAt、没拨 lastTick,导入档 lastTick 停在 11-30,压不过目标号今晨刚玩过的云档;②patchImportOnData 一见落盘训练家与导入档一致就解除守卫——游戏刚载入导入档的回声落盘先于云端判定到达,守卫提前下岗,云端随后把旧档推回内存再落盘无人拦截。修:导入时 lastTick 一并拨到当前时刻(updatedAt 仍 +2 小时);守卫窗口内命中导入档也不解除、只按 10 分钟到期,期间旧档落盘继续整份替换。离线验:新增 tools/test-import.cjs(回声落盘后守卫仍在、随后的旧档落盘仍被替换、到期不干预),原四套复跑全过。v1.0.42(2026-12-01,用户发来面板日志截图定案):日志明写「导入失败:ensureBackup is not defined」——ensureBackup 定义在面板 boot 闭包内(与 backedUp/log 同作用域),外层的 importBackupFile 看不见它,导入在确认框之后、写存档之前就抛 ReferenceError 被 catch 吞成一行日志。**这才是 v1.0.39 起每次导入「点了确认没用」的真因:存档根本没写出去过**;v1.0.40 的「无守卫被盖回」与 v1.0.41 的两条云判定定因都判错了方向(那两处硬化本身成立、保留,但不是本次病因)。教训:用户说没用先要面板日志原文,别先猜机制。修:导入改调同作用域的 autoBackup() 把当前档快照进自动备份槽;test-import 新增断言:importBackupFile 函数体内含 autoBackup()、不含 ensureBackup()。v1.0.43(2026-12-02,用户在安卓手机实测报「全部蛋立即孵化」改了还是没用):录屏实证——孵蛋补丁「已打上」、缩短分钟数已从 240 改小,但点「全部蛋立即孵化」执行→自动刷新→蛋还是旧倒计时。定案两处病,都是导入线 v1.0.40/41 已经趟过的坑、孵蛋线漏了:①btnHatchNow 写回存档时只拨 updatedAt(+120 秒)、没拨 lastTick,而游戏云同步比新旧先看 lastTick(概况函数 q 的 at=lastTick||updatedAt,v1.0.41 查实),本地档 lastTick 停在旧值,开机比较时云档赢,蛋的 hatchAt 修改被云档盖回;②guard.hatchNowUntil 只存内存变量,按钮自己触发的那次刷新一过守卫就归零,刷新后游戏落盘再没人把 hatchAt 压回当前时刻——导入守卫 v1.0.40 起就用 localStorage 标记 __pctImport 跨刷新存活,孵蛋守卫漏了这一层。修:btnHatchNow 写回时 data.lastTick 一并拨到当前时刻(updatedAt 的 +120000 保持不动);武装守卫时同时把到期时间戳存进 localStorage 的 __pctHatchNow(try/catch 包住),脚本初始化在恢复 __pctImport 标记的代码旁照同样式恢复 __pctHatchNow(未到期则续上 guard.hatchNowUntil、已过期则 removeItem 清掉);按钮日志删掉「若刷新后还在倒计时,是云端旧档抢先载入:守卫已钉住落盘,再刷新一次必生效」那句站不住的旧说法,改为守卫已存下来跨刷新钉住落盘 10 分钟的实话。其余功能一律未动(速度倍率未做)。离线验:新增 tools/test-hatch.cjs 断言 btnHatchNow 函数源码含 lastTick 赋值与 __pctHatchNow 写入、初始化恢复段含 __pctHatchNow 读取,原五套测试复跑全过。实机待验:安卓上点执行、刷新后蛋变可孵。
  v1.0.44(2026-12-03,用户 12-02 问「速度能×10×20么」/「会封么」):查 bundle(app.f382fb907a 样本)定案——战斗动画没有独立的速度字段,全走战斗模块唯一的 const ie=()=>je.speed()(je=a.Adventure,63 处 ie() 调用全是战斗动画时长 380/ie()、420/ie() 与等待 G(t)=V(t/ie()));游戏更新日志(v0.5.07,2026-11-18)说战斗速度已是 ×1/×3(×2→×3),但本 bundle 里 CONFIG 仍是 SPEEDS:[1,4]、SPEED_PACE:{4:2.5}、旧档 speed=2→4,代码里没有 ×3 的落点,故 ×3 的按钮/换算不在 bundle 内,本版不猜它的换算、只按 ie() 的绝对倍率做。做法走加载前补丁第六处:用结构式改写战斗模块唯一的 const <名>=()=><冒险>.speed(),G=t=>V(t/<名>())(当前包 ie/je、旧样本 se/Ne,各命中恰 1,变量名换了也能打上),改成 <名>()=__pctSpeedMult()>0?__pctSpeedMult():<冒险>.speed(),倍率只存在便签自己的设置里(__pctToggles 的 speedMult,0=关/10/20),存档 adv.speed 一字不动、云端看不到非法值;冒险循环 Do()/离线收益/逃跑倒计时走的是另一条 no()/Adventure.speed(),不受影响。面板战斗页加 ×1/×10/×20 三个按钮(×1=关、回游戏原速),点后立即生效(下一段动画起),默认关,装上不改任何行为;团战/传奇区/精英/世界Boss 是服务器计时的场合,面板明说先切回 ×1,自动识别做不到(战斗状态在 bundle 闭包里,页面钩子看不到)。状态行加「战斗加速补丁」(命中恰 1 算打上)。离线验:新增 tools/test-speed.cjs,六处补丁在当前 bundle 上命中 1/1/2/1/1/1、改后整包 acorn 解析通过,ie() 语义桩测(关=原速 3、×10=10、×20=20)。实机待验:野外战斗点 ×10 看动画是否快起来、团战前切回 ×1。
  v1.0.45(2026-12-03,游戏更新 app.6cf4932077.js 适配):其余五处补丁(闪率1/捕获1/孵蛋2/无敌1/模块1)原样命中,只坏了战斗加速——新包里速度取值函数与等待函数双双改名(ie/je/G/V→ce/De/X/Y),旧模式把等待函数名 G=t=>V 写死、命中 0,v1.0.44「变量名换了也能打上」的说法只对了取值函数名、不对等待函数名。修:速度模式改成全捕获组 const <名>=()=><冒险>.speed(),<等>=t=><等2>(t/<名>())(新旧两包各命中恰 1),改写其余部分不变;test-bundle-patch/test-speed 同步改,落点断言改按本包自己的变量名推导,不再写死 ie/je。离线验:六处补丁在新包上命中 1/1/2/1/1/1、改后整包解析通过,原五套测试复跑全过。实机待验同 v1.0.44。
  v1.0.46(2026-12-03,用户拍板两项安全化改造):①闪率硬顶 30%——起因:用户的朋友用便签在新号把闪率拉满 100%、刚玩即被封(满闪+新号=统计上不可能,是已知最快触发封号的组合)。野外闪率与蛋闪率改为全程钳死 ≤30:面板输入框 max=30 且回填钳后值、__pctToggles 恢复时钳(clampPct30)、sendRandomState 发送时钳、页面门控收到 shinyPct 再钳一层、patchEggsOnData 读取处按 SHINY_CAP 钳;存量 >30 的设置(蛋闪旧默认 50)恢复时自动压回 30,蛋闪默认值改 30;30 以下照常可调。②下线「出战队伍直升 Lv.100」:删战斗页按钮、快速通道 handler、levelUpTeamOnData 与无调用的旧 actLevelUp;改为战斗经验倍率(关/×8/×10/×20,state.xpMult 进 __pctToggles 持久化,恢复只认 8/10/20)。做法走加载前补丁第七处:查 bundle(app.6cf4932077)定案——.gainXp( 全包仅 2 处:主战斗引擎 Zn 的 rs=p.gainXp(mt,$t)(野外/训练师/道馆/联盟全队按出战/伙伴/增益分配,离线模拟共用同一函数;金币走 p.earn 独立路径)与地下通道结算 s.gainXp(Ps,gs)(按层预结算的 res.xp)。只改 Zn 那处:用「gainXp 调用 + 紧跟 push({type:"xp",uid:同名.uid,amount:同名?0:Math.round(同名)」的结构式(变量名全捕获组+反向引用,新旧两包各命中恰 1)把实发经验与事件 amount 同步乘 ((window.__pctXp&&window.__pctXp())||1);地下通道那处不碰,吃糖/神奇糖果/伙伴糖走 gainXp 定义(Us)内部的其他调用点、不在命名空间调用面上,也不受影响;团战无 gainXp 调用点(服务器记账)。升级/进化/章节上限全走游戏原生 gainXp 流程,不直接改 level 字段,存档不留非法值;倍率只存便签设置,关=×1 原样。状态行加「经验补丁」(data-pct-patchxp,命中恰 1)。离线验:test-bundle-patch 七处命中 1/1/2/1/1/1/1(新旧两包)、改后整包解析通过;test-v1036/v1038/hatch/import 仍按惯例验 v1.0.43 冻结文件,未动。实机待验:面板选 ×10 打一场野外看经验涨幅与升级是否跟上、闪率填 100 应被压回 30。
  v1.0.47(2026-12-03,用户要求):恢复「直升100」——v1.0.46 下线的出战队伍直升 Lv.100 应用户要求加回,放在战斗页经验倍率行行末(×20 之后)作一次性按钮,实现原样恢复 v1.0.45 的快速通道:levelUpTeamOnData 只认存档 team 的 uid 名单(v1.0.36 口径,电脑里/其他地区/寄养不碰,读不到名单直接取消、绝不退回全升),updatedAt 拨快 120 秒、守卫 byKey 兜底、150ms 内写回刷新,面板日志行同 v1.0.45。按钮与经验倍率互不影响:点它不改 state.xpMult 的持久化设置,倍率按钮照常独立工作。闪率硬顶 30 与七处加载前补丁一字未动。离线验:test-bundle-patch 的直升下线断言改为新规格(按钮在经验行 ×20 之后、levelUpTeamOnData 定义与 btnLv handler 在位、队伍口径),其余测试复跑全过。实机待验:点「直升100」后出战队伍满级、电脑里非队伍精灵等级不变。
  v1.0.48(2026-12-03,用户要求「加个早上与晚上功能,像有些晚上才出现的神兽」):时段强制——跟随系统/强制白天/强制夜晚。查 bundle(app.6cf4932077)定案:时段是纯本地时钟判定,a.DAYTIME 模块里唯一的咽喉 K()——游戏自带覆盖 h 最优先,其次剧情章节强制白天,最后按本地小时算(≥20 或 <8 夜晚、≥10 白天、8-10 清晨);遇敌生成全走它(物种权重 weight()、场景 phase().key、昼夜性 diurnal() 都只认 K() 这一个判定);时段不进存档,覆盖变量 h 只是模块闭包里的内存值、刷新即失,游戏甚至自带 DAYTIME.force(key) 覆盖 API(本包内零调用,优先级口径与本补丁一致)。做法走加载前补丁第八处:结构式改写 K 的定义(变量名全捕获组+反向引用,新旧两包各命中恰 1),门控 window.__pctPhase 返回 "day"/"night" 时先于一切取对应时段下标,未设或其他值时原三段逻辑逐字保留、行为与原版一致;天气是独立的 WEATHER 模块(其强制见本条后半);强制值只存便签设置(__pctToggles 的 phaseMode),不写存档任何字段。面板战斗页加「时段」行三按钮(跟随系统/强制白天/强制夜晚),点后遇敌立即按新时段出表,界面顶部时段名/图标走游戏自己的 30 秒轮询、最迟 30 秒跟上;洞窟/室内场景游戏按室内处理、与时段无关。状态行加「时段补丁」(data-pct-patchphase,命中恰 1)。天气同日追加(用户竞品对齐,并纠正口径:天气不止晴雨):查 WEATHER 模块定案——当前天气的唯一咽喉是导出的 current(函数 E),遇敌条件集、encounterMult、damageMult、hours 全走它;天气本体由「地点气候表 × 每小时时段槽(SLOT_MS=36e5)的 FNV 哈希」确定性生成(纯客户端、非服务器、非真随机),其上叠剧情章节天气与漫游神兽天气两层,最上是模块自带覆盖变量 h 与 force API(零调用,口径 h="clear"→无天气、其余键直用),地点自带 weather 字段与室内判定排在覆盖层之前。天气枚举以 CONFIG.WEATHER.TYPES 为准共 10 种:rain/storm/sun/sand/snow/ash/fog/blizzard/breeze/gale,外加无天气(null,界面显示晴空)——面板「天气」一行给全:跟随系统/晴天(clear)/大晴天(sun)/小雨(rain)/暴雨(storm)/雪天(snow)/暴风雪(blizzard)/沙暴(sand)/火山灰(ash)/雾(fog)/微风(breeze)/大风(gale);代码里雨系只有 rain 与 storm 两档,没有独立的「大雨」键,不编造;bundle 里也没有中文天气名(原文为法语),按钮中文名按枚举键对应译出。补丁第九处掐 E 的覆盖层位置加门控 __pctWx(任意枚举键直通、"clear"→无天气、未设→原逻辑逐字不变),地点写死天气与室内仍优先(与游戏自带覆盖同优先级);未来时段预报(forecast/changes/hours 的未来槽)仍按系统生成,只有当前天气被强制。季节同日追加:游戏确有季节系统、但仅合众(Unova)地区启用——DAYTIME.season() 按 UTC 日期每 3 天轮一季(春→夏→秋→冬),季节键进遇敌条件集、且决定四季鹿/萌芽鹿的季节形态;咽喉是 season 导出函数(自带覆盖 be 与 forceSeason,零调用),补丁第十处加门控 __pctSeason(spring/summer/autumn/winter),面板「季节」一行:跟随系统/春/夏/秋/冬;非合众地区游戏本身不读季节、强制无效果;季节结束日显示(seasonUntil)仍按系统周期。状态行加「天气补丁」「季节补丁」(data-pct-patchwx/data-pct-patchseason,各命中恰 1)。时段/天气/季节三件套都不写存档。离线验:test-bundle-patch 十处命中 1/1/2/1/1/1/1/1/1/1(新旧两包)、改后整包解析通过、K 语义桩测 7 分支全对(未设走时钟/剧情/游戏覆盖原样、强制夜晚压过剧情白天、强制白天压过游戏覆盖、非法值回落)、天气 E 桩测 9 分支全对(强制雨/暴/雪直通、晴天→无天气、未设走剧情层与游戏覆盖、地点写死与室内优先)、季节桩测 5 分支全对(四季直通、未设走日期轮换与游戏覆盖、非法值回落)。实机待验:天气切暴雨/雪天看当前天气与遇敌倍率变化、季节到合众章节试四季;时段:大白天点强制夜晚,看顶部时段变夜晚、夜晚限定物种进遇敌;切回跟随系统恢复本地时钟。
  v1.0.49(2026-12-03,竞品对齐:指定遇怪 + 存档体检;蛋闪预知与生成精灵经评估后用户拍板不做):①指定遇怪——查 bundle 定案:普通野外遇敌全包只有一个池抽点(普通分支末端「调整池→抽一只」那行,Ft 的 6 个分支里只有普通分支过它;漫游神兽/活动/传说专区/异象/梦幻 MEW 全是别的构造路径、不经此点)。加载前补丁第十一处用结构式(变量名全捕获组,新旧两包各命中恰 1)把抽出的 {id,level} 包一层门控 window.__pctForceApply:面板经 __pctCmd{kind:"forceWild"} 一次性下达(不走 __pctRandom 状态重发,防被重武装),下一场普通野外遇敌生成时把 id 换成指定物种(等级沿用池里抽到的,要指定等级才连等级一起换),随即自动解除;漫游/活动/剧情/异象不消费、指定保持待命。池外物种也能指定(游戏自己的幻兽/漫游/异象也有合法的本地点出池外种记录,makeMon 接受任意图鉴 id),但编号必须是图鉴里有的(1-649),不存在的 id 下游读图鉴数据会出事,面板校验拦下。捕获记录与自然捕获同构(id/caughtAt/uid/shiny 判定全是原生产物),唯一的怪异是物种与出没地点组合;异色捕获会进云端世界墙广播,指定+闪率同开时注意。面板战斗页加「指定遇怪」行(编号输入 + 指定下一只/取消),状态行加「指定遇怪补丁」(data-pct-patchforce,命中恰 1);生效时钩子打 data-pct-forced 标记,面板轮询到就打日志并清待命态。②存档体检——设置页新增「存档体检」按钮,纯函数 auditSaveOnData 只读扫描当前主存档、零写入(不走守卫、不写 localStorage):12 项本地标记逐项给 🟢/🟡/🔴——hpMult 残留、statMult 残留、越界数值(等级>100/口味点数>25 或结构非法/rank>5/蛋 hatchAt 超 laidAt+240 分钟)、蛋 shiny 预写字段、孵化出身缺链(egg=true 无 ek)、孵化异色种子复算(按游戏 Oo 哈希逐行复刻 + fixedRoll 种子公式逐只验,服务器开蛋带 es/esig 的不一致只提示不判死)、闪光统计不可能(自有异色数 vs 对战/孵化/号龄的经验线)、金币/道具经验线(100 亿/9999,明说不是游戏硬顶)、图鉴虚增(按 v1.0.38 的自有种/真实 seenShiny 口径比 dex/seen/seenShiny 键数,放生也会留登记、只作可疑)、计数器自洽(wildN、pension.laid vs 已孵化数、uid 重复、uid 时间戳前缀与 caughtAt 耦合)、外来档绑定态(本地云记录用户 vs 当前登录用户比对)、便签残留字段(__pct* 深扫);另有四项服务器侧数据(登记身份与历史指纹、esig 验签、世界墙/交易服务器记录、账号封禁状态)本地查不到,明示「不可见/无法本地查」不省略;末尾给总结论。离线验:test-bundle-patch 十一处命中 1/1/2/1/1/1/1/1/1/1/1(新旧两包)且改后整包解析通过;新增 tools/test-v1049.cjs——复刻的 Oo 与游戏真 Oo 在 500+ 样本串上逐位一致、门控一次性消费/等级覆盖/未武装原样/漫游与 MEW 分支文本在改写后逐字不变、体检在干净夹具存档上全绿、在埋了 10 类标记的脏夹具上逐项命中预期等级、且体检前后存档 JSON 逐字不变(零写入实证);原七套测试复跑全过(test-speed 随版本改指 v1.0.49)。实机待验:指定一只池外物种看下一场野外遇敌是否如约出现且只消费一次;存档体检在真实存档上点一次看输出与实际相符。
  v1.0.50(2026-12-03,用户问「克雷色利亚三天能不能强制解锁」后拍板):月相强制——跟随系统/满月/新月/上弦/下弦。查 bundle(app.6cf4932077)定案:克雷色利亚的满月岛专区要 moon:"full"(外加神奥联盟打完的 cond),达克莱伊的新月岛要 moon:"new"(外加先拥有克雷色利亚的 cond);月相是纯客户端日期推算——含 RIDDLES 的世界模块导出的 moon 函数(本包 Ze、旧包 ea)是唯一出处:巴黎时区日期天数对 8 取模,第 0/1 天满月、第 4/5 天新月、其余按与新月首日比较分下弦/上弦;专区开门判定 Ge 直接调它(Ze()===W.moon)、月相提示文案 P 也走它,不是服务器下发、不进存档。今天(12-03)正处新月,自然满月要等 3 天(12-06 起、窗口 2 天)——就是用户说的三天。做法走加载前补丁第十二处:结构式改写月相函数定义(变量名全捕获组+反向引用,新旧两包各命中恰 1),原 const 取日序数那行逐字保留、只在 return 前插门控 window.__pctMoon:返回 "full"/"new"/"wax"/"wane" 时直通,未设或其他值时原四分支公式逐字走。强制值只存便签设置(__pctToggles 的 moonMode,恢复时只认四相白名单),不写存档任何字段;专区本身的其他开启条件(联盟/拥有前置)不碰、照旧。面板战斗页在「季节」行后加「月相」行五按钮(跟随系统/满月/新月/上弦/下弦),状态行加「月相补丁」(data-pct-patchmoon,命中恰 1)。离线验:test-bundle-patch 十二处命中 1/1/2/1/1/1/1/1/1/1/1/1(新旧两包)、改后整包解析通过、月相语义桩测 9 分支全对(强制满月在新月日直通、强制新月在满月日直通、未设走原公式 idx 0/1 满月 4/5 新月 2 下弦 7 上弦、非法值回落)。实机待验:点强制满月看满月岛专区是否开门能进、顶栏月相图标是否跟上;切回跟随系统恢复自然月相。
  v1.0.51(2026-12-05,用户三只蛋闪单首龙换不出去后拍板做):蛋闪预知——起因定案:蛋闪盖章孵出的闪与服务器 egg_open 开蛋记录对不上、缺 ek 出身链,游戏规则原文「出身对不上的闪光能留在存档里、但不能交换」,永久锁死,救不回;正路是只孵服务器自己掷出闪的蛋。查 research-v1049 §2 定案:蛋的闪否在下蛋时即由固定种子公式定死(roll=Oo(种子前缀|egg|k|0),rate=基础 1/512、闪光亲本 sp==2 时 1/16、sp 其他真值 0.1、闪光果 bx ×2),服务器开蛋用同一组输入复算+签名,本地公式对服务器路径是高置信预测、对本地路径是精确值。做法:资源页在蛋闪率行后加「蛋闪预知(只读)」——纯函数 predictEggsOnData 复用体检的 pctOo/pctFixedRoll(不另写种子函数),逐颗分类展示:未开蛋给预测闪/不闪+概率口径(1/512、1/16、1/8 等)、预测闪高亮;已有 so 的显示服务器已定结果(so+shiny 并存按游戏 Pn 语义以 so 为准并注明);带 shiny 字段的盖章蛋单独标注「不走服务器开蛋,孵出闪不能交换」;pension.wait 里没 k 的标注不可预测。物种以 #编号 呈现(面板无图鉴名表,名在游戏模块内,与指定遇怪/图鉴诊断的编号口径一致)。纯只读红线:不走守卫、不写任何存储、不发命令,既有蛋闪盖章等行为一律未动。离线验:新增 tools/test-v1051.cjs(先在 v1.0.50 上跑红证探针)——期望值由 bundle 真 Oo+§2.2 公式独立实现,13 颗夹具蛋(六种 k/sp/bx 组合+so 已定+盖章+so/shiny 并存+legacy 无 k)逐颗一致、wait 两颗分类对、跑前后存档 JSON 逐字相同、预知段无写路径字样;原八套复跑全过,十二处补丁命中数不变。实机待验:拿一颗预测闪的蛋实际孵出,看是否真闪且出身链(ek/签名)齐全、满 24 小时后能交换。
  v1.0.52(2026-12-07,用户要求「把所有的属性宝石加到资源里面」):资源页新增「属性宝石」区——查 bundle(app.6b99d81123 样本)定案:属性宝石不在背包 items 里,存主存档 under.gems 扁平字典,键 "类型:阶"(Underground 模块 gemType=split(':')[0]、gemTier=+split(':')[1]);类型 18 种按 a.TYPES 键序,阶 4 档(Ea 名表 commune/peu commune/rare/légendaire,GEM_PRICE=[100,170,340,1000] 佐证),共 72 种;游戏无持有量硬上限(赠礼入账的单次 ≤500 是赠礼校验、非持有上限)。under 默认形状出自 Underground 访问器 K() 与赠礼入账路径双处实证:缺失/非对象时游戏自建 {day:null,sent:0,used:{},slots:[]},gems 按需懒建 {}。做法:纯函数 addGemsOnData 只动 under.gems(缺失时照游戏形状补齐最小结构,under 已有字段一律不碰),返回 per-key 叶补丁;落盘走 btnLv 快速通道同款(读新鲜原文→改→guard.byKey 注册叶补丁→写回→150ms 刷新,updatedAt 拨快 120 秒)——不用 guardedApply 的 diff:under/gems 缺失时 diff 会生成整对象补丁,守卫重放会把游戏期间的 under 进展整表回滚,叶补丁只落宝石计数不回滚。面板按属性一行、每行 4 个阶按钮(普通/少见/稀有/传说),数量取「添加数量(物品)」输入框;另有「全部一键添加」给 72 种各加同量;执行前按现有+新增走 warnOverSoft(经验线 9999 与道具共用,面板明示宝石存 under.gems、无游戏硬上限)。十二处补丁与其余功能一律未动。离线验:新增 tools/test-v1052.cjs(先在 v1.0.51 上跑红证探针)——夹具三情形(under 缺失/under 有 gems 缺失/gems 部分已有)计数与逐字不变断言、守卫重放不回滚模拟、handler 超线顺序结构断言;原九套复跑全过,十二处补丁命中数不变。实机待验:点一颗宝石看地下城里数量涨、点全部一键添加看 72 种齐涨。
  v1.0.53(2026-12-07,用户要求「开无敌要免疫麻痹烧伤中毒这种伤害」):无敌扩展免疫异常状态——查 bundle(app.05fe34b6d4 样本,research-status-immunity.md)定案:异常状态全游戏只有一个施加点 a.STATUS.inflict(内部名 Fe),burn/paralysis/poison/sleep/freeze 写 unit.status、confusion 写 unit.confused,全包 .status=/.confused= 赋值枚举实证无第二写入点(天气/场地只有伤害没有挂状态入口);敌方单位由工厂统一带 foe=true、己方没有,与无敌补丁同口径。做法走加载前补丁第十三处:结构式改写 inflict 函数头(变量名全捕获组+命名空间名泛化,新旧两包各命中恰 1),在函数头后插 if(window.__pctInv&&window.__pctInv()&&!单位.foe)return;——门控复用无敌开关与 postMessage 的 inv 字段,不新增开关:开无敌即免疫,关无敌即恢复原样。状态结算伤害不用重复补:烧伤/中毒回合末 DoT 与混乱自伤全走现行无敌已掐的唯一伤害落点 Is,己方本来就是 0;本版只堵「挂上」本身,连带非伤害效果(麻痹速度 ×0.25、麻痹/睡眠/冰冻/混乱的行动跳过、烧伤攻 ×0.75 等 STATUS_FX 属性惩罚)因挂不上自然全免;开无敌前已挂上的状态不在处理范围(会自然到期/被 clear)。我方给敌方挂状态、野怪预挂睡眠(目标 foe)均不受影响。状态行加「状态免疫补丁」(data-pct-patchstatus,命中恰 1),无敌行小字注明含免疫异常状态。团战/世界Boss 是另一套引擎:其状态写入若存在也必经 Fe(全包唯一写入点),补丁天然覆盖,但那套引擎单位是否带 foe 标记未验证——若我方单位没带 foe 免疫照常生效,若敌方单位也没带 foe 会被误拦挂不上状态,列为实机待验、不说死。离线验:test-bundle-patch 扩到十三处(先在 v1.0.52 成品上跑红 6 项:成品接线 4+钩子对账 2),新旧两包 status 命中恰 1、改后整包解析通过、从改写结果抽真 Fe 函数实跑语义桩测 9 分支全对(inv 开+己方 burn/confusion/sleep 都不写、inv 开+敌方照常挂、inv 关与无门控照常挂);原十套复跑全过。实机待验:开无敌打一场看对方状态招式挂不上、团战里 foe 标记行为。
  v1.0.54(2026-12-07,用户要求「各种宝可方块也加进去」):资源页道具列表补齐 6 种宝可方块——查 bundle 道具名表原文定案:宝可方块共 6 种,都是普通 items 字典道具(taste-spicy 辣/Pokébloc Rouge、taste-sour 酸/Jaune、taste-dry 干/Bleu、taste-bitter 苦/Vert、taste-sweet 甜/Rose、mystery-candy 彩虹方块/Arc-en-ciel,进阶页刷口味用的就是它),现行 KNOWN_ITEMS 里一种都没有。做法仅把 6 条按此顺序追加进 KNOWN_ITEMS 末尾(总数 35→41):资源页行渲染、[data-add] 通用绑定、actAddItem→guardedApply 守卫落盘、warnOverSoft 超线警告全走现成路径,一行流程代码未动;十三处补丁与其余功能一律未动。离线验:新增 tools/test-v1054.cjs(先在 v1.0.53 上跑红 28 项:6 id 缺失/渲染行缺失/版本断言)——KNOWN_ITEMS 原 35 条逐字不变、新 6 条 id 与顺序/中文名对、6 个 id 在 bundle 名表原文逐字存在、套成品同款 itemRows 模板渲染 6 行齐;原十套复跑全过,十三处补丁命中数不变。实机待验:资源页点辣味方块 + 添加,看背包里数量涨。
  v1.0.56(2026-12-08,游戏更新 app.451f56eae2.js 适配):其余十二处补丁原样命中,只坏了战斗加速——新包里等待函数的形式参数名由 t 改成 s(de=()=>We.speed(),M=s=>K(s/de())),旧模式把等待函数参数名 t 写死、命中 0。修:速度模式把等待函数参数也改成捕获组 const <名>=()=><冒险>.speed(),<等>=<参>=><等2>(<参>/<名>())(新旧两包各命中恰 1),改写其余部分不变;test-bundle-patch/test-speed 同步改,落点断言改按本包自己的变量名与参数名推导,不再写死 t;两套测试的成品钉点由 v1.0.50 提到 v1.0.56(补丁块变了,镜像对账须跟新版)。离线验:十三处补丁在新包上命中 1/1/2/1/1/1/1/1/1/1/1/1/1、改后整包解析通过,原十二套测试复跑全过。实机待验同 v1.0.44。
  v1.0.55(2026-12-07,用户要求「做成和宝石一样的一键添加」):资源页道具列表下方新增「全部方块一键添加」按钮(款式对齐 v1.0.52 宝石的「全部一键添加」)——点一次按「添加数量(物品)」给 6 种方块各加同量:handler 先按单加同口径对 6 种逐种核算超线(现有+新增超经验线 9999 先 warnOverSoft 警告+确认,取消则整批不加),再 ensureBackup 后只调一次 guardedApply,改值函数 actAddCubes 在同一次应用里对 6 种各走一次 actAddItem(静音)、合并 touched、只出一行汇总日志——一次 diff/写回/刷新,不是模拟点 6 次单加。KNOWN_ITEMS、逐种添加、actAddItem/guardedApply 本体、宝石区、十三处补丁一律未动。离线验:新增 tools/test-v1055.cjs(先在 v1.0.54 上跑红:版本与 CUBES 段缺失)——CUBE_IDS 与 KNOWN_ITEMS 末尾 6 条逐字同序、object/array 两种背包夹具各 +N 且其余逐字不变、diffLeaves 叶补丁守卫重放不回滚、超线 confirm 拒绝时整批不应用;原十一套复跑全过,十三处补丁命中数不变。实机待验:资源页点「全部方块一键添加」,看 6 种方块数量齐涨。
  v1.0.57(2026-12-11,用户删档重开、要求面板数据一起清):设置页「恢复首次改值前的自动备份」行后新增「清除面板数据」按钮——此前设置页只有恢复、没有清除入口,开关状态与自动备份删不掉。清除范围精确到面板自己写入的 4 把 localStorage 键(grep 源码 setItem 字面量定案:__pctToggles 开关状态/__pcTrainer_autoBackup 自动备份/__pctImport 导入守卫标记/__pctHatchNow 立即孵化守卫标记,其余 __pct* 全是 window 全局与 postMessage 字段不落存储),游戏的键(gachamon-save-v1、pokecatch-*、sb-*-auth-token)一律不碰;点击先 confirm 点明不可恢复,取消零删除;确认后删 4 键、内存守卫标记一并解除(防刷新前落盘写回;源码无 beforeunload 回写开关,已查)、150ms 刷新面板以默认状态重启。十三处补丁与其余功能一律未动。离线验:新增 tools/test-v1057.cjs(先在 v1.0.56 上跑红:版本与 PANELDATA 段缺失)——PANEL_KEYS 与独立 grep 对账、夹具确认清除后 4 把面板键全删且游戏键逐字不变、取消零删除零刷新;原十三套复跑全过,十三处补丁命中数不变。实机待验:设置页点「清除」,确认后刷新看开关回默认、日志不再报恢复上次开关。

  v1.0.58(2026-12-15,用户拍板三项,明确玩单机用;干净云端号边界不变):①闪率硬顶取消——v1.0.46 的 30% 硬顶改回可设 1-100%(野外+蛋闪率同规):SHINY_CAP 30→100、clampPct30 改名 clampPct 全调用点同步、两输入框 max=100、页面门控收到 shinyPct 钳 100、patchEggsOnData 按 SHINY_CAP 钳不变、默认值不变(野外 10/蛋 30),存量 >30 的设置恢复时不再被压。面板两处文案改警告口径:拉满 100% 只适合单机/游客档,云端在线号拉满必封(朋友新号拉满刚玩就被封的先例)、异色进世界墙广播;蛋闪率文案同步注明盖章蛋缺出身链不能交换。②一键至尊宝石——查 bundle 定案:至尊宝石就是游戏 v0.6.2(2026-12-09)把蛋白石(Opales)改名的 Gemmes suprêmes,存 under.gems 键 "类型:4"(Underground 名表第 5 档 suprême、lt() 把至尊超级 tierIndex 5 映射到阶 4、GEM_PRICE 扩到 5 档),只存在 9 种属性(超能力/格斗/龙/飞行/水/地面/火/岩石/妖精=8 只至尊超级的属性并集,更新日志原文 9 types 对上);其他属性的 :4 键载入时会被 rankBack 净化随机转换成这 9 种之一,故按钮只给 9 种各加「添加数量(物品)」的量,不写 18 种。中文界面仍叫蛋白石(bundle 全文无「至尊」字样,翻译滞后),按钮按用户说法叫至尊。做法:宝石段加 SUPREME_TYPES/SUPREME_KEYS,addGemsOnData 合法键集扩到含至尊键(非 9 种的 :4 仍拒绝),走现成 addGemsFlow(叶补丁守卫+warnOverSoft 9999+150ms 刷新);72 种全部一键不含至尊。③一键超级石+一键异色超级石——查 bundle 定案存储:save.mega={g:{},s:{},…},g=普通、s=异色,键为石子 key(MEGA_GEMS 共 42 种,清单逐字抄 bundle),值 [ready,used];载入净化链每次载入跑 labOnce/releasedBack/oneEach/rankBack,其中 oneEach 把每种每侧 ready+used>1 的多余 ready 删掉(普通侧多余且异色未找到时转一颗异色),故语义为补齐:缺的写 [1,0],已有(含已用掉 [0,1])一律不动,刷数量会被削回。纯函数 fillMegaStonesOnData 返回 per-key 叶补丁,mega 其他字段(seen/n/q/wait/au/r0)一律不碰;落盘走 addGemsFlow 同款快速通道,全已有时零写入零刷新只报日志。面板文案明示单机向、云端号别点。十三处补丁一律未动。离线验:新增 tools/test-v1058.cjs(先在 v1.0.57 上跑红 23 项)——钳制 100 可达/101 压回/存量 80 不压、至尊 9 键写对且非至尊 :4 被拒、42 石 key 与 bundle MEGA_GEMS 逐字对账、空档补齐/已有不动/两侧不串/叶补丁重放不回滚;test-bundle-patch 的硬顶 30 旧断言按新拍板改新规格(断言过期非回归);全套十四套复跑全过,十三处补丁命中数不变。实机待验:单机档闪率拉 100 看只只闪、点一键至尊宝石看地下城至尊阶数量、点两超级石按钮看收藏超级石盒 42+42 齐。

  v1.0.59(2026-12-15,用户指出卡洛斯图鉴遗漏):游戏 v0.6.0 新增第六地区卡洛斯后,便签多处仍写死 1-649,本版全部扩到卡洛斯段。查 bundle 定案:POKEDEX 共 721 种、id 1-721 连续(650 哈力栗…721 波尔凯尼恩),STORY.REGIONS 里 kalos 的 dex=[650,721](卡洛斯 72 种);EVOLUTIONS 字面表反推 354 条,与内嵌表(319 条)逐条对账差的恰好是 35 条卡洛斯链(含 700←133 仙子伊布),无旧值冲突;形态 id 仍为 base×100+序号,规则未变。改动:REGIONS 加 [650,721,'kalos']、REGION_CN 加卡洛斯(regionOf/地区图鉴完成判定/解锁 regs 标记自动跟随);内嵌进化链补 35 条(319→354,页面 PC.EVOLUTIONS 现取优先机制不变);指定遇怪校验与输入框上限 649→721、文案 1-721;一键解锁全部地区改 actUnlockDex(721)、文案 1-721;图鉴诊断取样加 650/721、两处分段表加卡洛斯段;改回实际日志分母 649→721。连带修正:体检「图鉴虚增」此前因内嵌链缺卡洛斯,对卡洛斯异色的链登记误报虚增,补链后自动修正。十三处补丁一律未动。离线验:新增 tools/test-v1059.cjs(先在 v1.0.58 上跑红 17 项,含体检误报实证)——bundle 对账(721 条/dex 段/354 链)、写死点退役、regionOf 卡洛斯段、内嵌链与 bundle 反推逐条一致、卡洛斯异色链回填、卡洛斯集齐判完成、体检不误报;test-bundle-patch/test-speed 成品钉点随版提到 v1.0.59、编号校验旧断言按新规格改 721(断言过期非回归),test-v1058 改指冻结的 v1.0.58 成品;全套十五套复跑全过,十三处补丁命中数不变。实机待验:指定遇怪填 650 看下一场出哈力栗、一键全图鉴后图鉴页卡洛斯段齐、改回实际日志分母 721。


  v1.0.60(2026-12-15,用户报游客模式战斗加速好像没用,截图定案):十三处补丁全「已打上」、版本无误,但战斗加速 ×1/×10/×20 三按钮没有任何选中态样式(setSpeedMult 只改 state+打日志,按钮外观不变),截图上看不出当前哪一档,用户无从确认开没开——标签与状态对不上的老毛病。盘点六组多选一模式按钮(战斗加速/经验倍率/时段/天气/季节/月相)全部缺选中态,本版统一补:CSS 加 #pct button.on(配色逐字沿用页签 .on 的 #2563eb,不引入新色板,规则排在 button:hover 之后防悬停盖掉),新增 MODE_BTNS 表(六组按钮 id↔档位值与既有 setter 绑定逐字对齐)+ markModeBtns() 按 state 当前值给每组恰一个按钮加 .on;六个 setter 切换后各调一次,__pctToggles 恢复段之后无条件调一次(无存量设置时默认档 ×1/关/跟随系统也亮)。只改显示层:state 语义、postMessage、十三处补丁、存档写路径一律不动。离线验:新增 tools/test-v1060.cjs(先在 v1.0.59 上跑红 13 项)——六组映射与面板按钮 id 对账、假 DOM 行为(默认档亮/切换跟随/每组恰一个 .on/切回复位)、六 setter 均调 markModeBtns 且保留 saveToggles/sendRandomState、恢复后有调用;test-bundle-patch/test-speed 成品钉点随版提到 v1.0.60;全套十六套复跑全过,十三处补丁命中数不变。实机待验:点战斗加速 ×10 看按钮变蓝、刷新页面高亮仍在 ×10、时段/天气等其余五组同理。

  v1.0.61(2026-12-15,用户点战斗加速 ×20 实测没效果,查 bundle 定案):主补丁没坏——被掐的 M=()=>Ze.speed() 在冒险作用域 73 处调用、等待 B(s)=W(s/M()) 49 处,战斗播放全走 M/B;Adventure.speed() 的 SPEEDS=[1,4]、SPEED_PACE={4:2.5},游戏 UI「×3」实际倍率 2.5,×20 理论快 8 倍;钩子 speedMult 收发逐字核过无误。吃掉效果的是三处游戏自带硬顶(新旧两包各命中恰 1):①步进限速 Dn——Adventure.step 是令牌桶(容量 30、回充 kr=1.25*2.5/325≈0.00962/ms,持续约 9.6 步/秒,与面板倍率无关),每只怪约 4 步,持续节奏钉在约 417ms/只下限;②捕获序列速度钳 Math.min(4,speed)——CaptureFX 等待合计 4210ms,游戏 ×3 约 1684ms、×20 被钳到 4 也要约 1052ms,只快 1.6 倍,野外循环总周期只快约 1.9 倍;③捕获变体 sqrt 钳 Math.min(2,sqrt(speed)) 除数封顶 2。另查 BattleFX/CaptureFX 内反克隆时间炸弹只对非官方域名触发,pokecatch-online.app 哈希命中白名单直接返回,与本问题无关、不碰。本版速度补丁追加三处子改写(结构式全捕获组):Dn 回充乘因子(倍率>0?倍率/2.5:1,2.5 出处 SPEED_PACE 最高档实际倍率;×20 时限速约 77 步/秒)、捕获钳 4 改 Math.max(4,倍率)、sqrt 钳 2 改 Math.max(2,sqrt(倍率));倍率关(0)时三处与原版逐字等价。档位仍 ×1/×10/×20(病在硬顶不在档位),面板文案补明硬顶一并放开,团战切回 ×1 警告保留。离线验:新增 tools/test-v1061.cjs(先在 v1.0.60 上跑红 16 项)——钩子补丁块实跑两包三处子改写各命中恰 1、原硬顶文本退役、数值语义(×20 因子 8/捕获钳 20/sqrt(20),关时 1/2.5/sqrt(2.5) 原版等价);test-bundle-patch patchAll 同步三处子改写并对账计数,成品钉点随版提到 v1.0.61;test-speed 钉点随版;test-v1060 改指冻结的 v1.0.60 成品;全套十七套复跑全过,十三处主计数不变。实机待验:游客档点 ×20 打野外/训练师战看动画与捕获序列明显变快。
  v1.0.62(2026-12-15,用户拍板「直接加速加个*50*100」):战斗加速加 ×50/×100 两档——v1.0.61 三处硬顶子改写公式(步进限速因子=倍率/2.5、捕获钳=Math.max(4,倍率)、sqrt 钳=Math.max(2,sqrt(倍率)))对任意倍率成立、钩子 speedMult 透传无钳制,本版只加档位接线:面板战斗加速行加 btnSpeed50/btnSpeed100 两按钮绑定 setSpeedMult(50/100),__pctToggles 恢复校验由只认 10/20 扩到认 10/20/50/100,MODE_BTNS 战斗加速组加两档选中态高亮跟随;面板标题改「战斗加速 ×10 / ×20 / ×50 / ×100」,跳帧提醒改高倍率口径(×50/×100 动画基本跳过、只剩结果),团战/传奇区/精英/世界Boss 切回 ×1 警告加重,setSpeedMult 日志对 ≥50 档追加同款提醒。离线验:新增 tools/test-v1062.cjs(先在 v1.0.61 上跑红 10 项)——两按钮与绑定在位、恢复认 50/100、MODE_BTNS 五档假 DOM 高亮跟随、数值语义(×100 时 Dn 因子 40/捕获钳 100/sqrt 钳 10,×50 时 20/50/sqrt(50));test-bundle-patch/test-speed 钉点随版提到 v1.0.62(写死三档/只认 10/20 的旧断言按新规格更新,断言过期非回归),test-v1061 改指冻结的 v1.0.61 成品;全套十八套复跑全过,十三处主计数不变。实机待验:游客档点 ×50/×100 打野外看动画基本跳过、只剩结果,刷新后高亮仍在对应档。

  v1.0.63(2026-12-15,用户反馈「页面做好看点,现在很挤,排列整齐一点」):面板排版美化,只改样式不改功能——改前无头浏览器截图五页签定案挤因:行式布局里标题+长说明与右侧控件列抢宽度,控件列被挤压,模式按钮逐字竖排(「跟随系统」竖成一列)、「执行/预知」逐字换行、输入框+%+开关上下堆叠、标题栏按钮换行。修法:行距放宽(行 padding 5→11、页内边距统一),标题列 flex 保底、说明小字成块行高 1.65 与标题分层,控件列不换行右对齐成线、按钮 white-space:nowrap 统一高度,输入框统一 68px 右对齐;六组模式按钮(战斗加速/经验倍率/时段/天气/季节/月相)及超级石/升阶/刷口味动作行改整行排布(class=grp,按钮等宽 flex:1 自动换行成网格,天气 12 档两行排齐);状态行 #hookStat 成块带底色,日志区行高 1.7 高度 108;资源页物品/宝石密集行行高收紧一致、宝石阶按钮等宽、行内 id 小字保持行内;面板宽 356 且 max-width:calc(100vw - 16px) 窄屏不溢出;开关略放大(40×22,.sw display:inline-block 关键样式保留),页签/模式按钮 .on 配色统一 #2563eb 不变。全部元素 id、按钮绑定、state、postMessage、十三处补丁、存档写路径、文案内容一字不动(探针逐个对账 v1.0.62 的 107 个 id 与 54 个绑定全保留)。离线验:新增 tools/test-v1063.cjs(先在 v1.0.62 上跑红 19 项);无头 Chromium 截图五页签(桌面+窄屏)逐页目检无逐字竖排/堆叠/溢出;test-bundle-patch/test-speed 钉点随版提到 v1.0.63,test-v1062 改指冻结 v1.0.62 成品;全套十九套复跑全过,十三处补丁命中数不变。实机待验:五页签逐页看排版、手机窄屏不溢出、拖动/最小化/隐藏照常。
  说明(重要):
  - 本脚本只改你自己电脑浏览器里的本地存档(localStorage / IndexedDB),不联网、不上传。
  - "百分百捕获"为实验功能:临时改写 Math.random,会连带影响遇敌等随机判定,不用时请关闭。
  - 用修改后的存档去同步云存档/排行榜/交换/团体战,可能被服务端拒绝或封号,风险自担。建议只玩本地。
*/
(function () {
  'use strict';
  if (window.__pcTrainer) { window.__pcTrainer.show(); return; }

  var KNOWN_ITEMS = [
    ['poke-ball','精灵球'],['great-ball','超级球'],['ultra-ball','高级球'],['master-ball','大师球'],
    ['heal-ball','治愈球'],['net-ball','捕网球'],['dive-ball','潜水球'],['luxury-ball','豪华球'],
    ['oran-berry','橙橙果'],['berry-oran','橙橙果(旧id)'],['pinap-berry','凰梨果'],['lansat-berry','兰萨果'],
    ['nanab-berry','蕉香果'],['razz-berry','蔓莓果'],['sitrus-berry','文柚果'],
    ['exp-candy-s','经验糖果S'],['exp-candy-m','经验糖果M'],['exp-candy-l','经验糖果L'],['exp-candy-xl','经验糖果XL'],
    ['rare-candy','神奇糖果'],['point-card','对战点数卡'],
    ['root-fossil','根状化石'],['claw-fossil','爪子化石'],['helix-fossil','甲壳化石'],['dome-fossil','圆顶化石'],
    ['fire-stone','火之石'],['thunder-stone','雷之石'],['water-stone','水之石'],['leaf-stone','叶之石'],
    ['moon-stone','月之石'],['sun-stone','日之石'],['dragon-scale','龙之鳞片'],['link-cable','连接线'],
    ['auroraticket','极光船票'],['aurora-ticket','极光船票(带横杠)'],
    ['taste-spicy','辣味方块'],['taste-sour','酸味方块'],['taste-dry','干味方块'],
    ['taste-bitter','苦味方块'],['taste-sweet','甜味方块'],['mystery-candy','彩虹方块']
  ];
  var ITEM_IDS = KNOWN_ITEMS.map(function(x){return x[0];});

  var VERSION = '1.0.63';
  var state = { sources: [], flat: [], toggles: { hp:false, stamina:false, capture:false, shiny:false, hatch:false, eggShiny:false, inv:false }, shinyPct: 10, hatchMin: 5, eggPct: 30, wxMode: '', seasonMode: '', phaseMode: '', speedMult: 0, xpMult: 0, origRandom: Math.random, moonMode: '' };
  // 闪率钳:野外/蛋闪率任何入口(输入框、__pctToggles 恢复、落盘读取)都过这道钳,钳 1-100
  // (v1.0.46 曾把上限压到 30 防云端号拉满被封;v1.0.58 用户拍板玩单机,放开到 100,警告留在面板文案)
  var SHINY_CAP = 100;
  function clampPct(v, dflt){ var n = parseInt(v, 10); if (!(n > 0)) n = dflt; return Math.min(SHINY_CAP, Math.max(1, n)); }

  // v1.0.4:随机数钩子必须运行在游戏页面本体里(油猴脚本在隔离环境里改 Math.random 游戏看不见)。
  // 做法:往页面注入一段主世界脚本,面板用 postMessage 把开关状态发给它。
  function injectPageHook(){
    try {
      var code = '(function(){'
      + 'if (window.__pctHook) return; window.__pctHook = true;'
      + 'var orig = Math.random; var cap = false; var shiny = 0; var hatchMin = 0; var inv = false; var speedMult = 0; var xpMult = 0; var phaseMode = ""; var wxMode = ""; var seasonMode = ""; var moonMode = ""; var calls = 0; var forceWild = null;'
      + 'var sampleUntil = 0; var sampleCounts = {}; var sampleTotal = 0;'
      + 'function publishSample(){'
      + '  var keys = Object.keys(sampleCounts).sort(function(a,b){ return sampleCounts[b]-sampleCounts[a]; });'
      + '  var txt = keys.map(function(k){ return k + " = " + sampleCounts[k]; }).join("\\n");'
      + '  var el = document.getElementById("pctSampleOut");'
      + '  if (!el) { el = document.createElement("pre"); el.id = "pctSampleOut"; el.style.display = "none"; document.documentElement.appendChild(el); }'
      + '  el.textContent = txt;'
      + '}'
      + 'try { document.documentElement.setAttribute("data-pct-hook", "1"); } catch(e){}'
      + 'window.addEventListener("message", function(e){'
      + '  var d = e.data; if (!d) return;'
      + '  if (d.__pctRandom){ cap = !!d.__pctRandom.capture; shiny = Math.min(100, +d.__pctRandom.shinyPct || 0); hatchMin = +d.__pctRandom.hatchMin || 0; inv = !!d.__pctRandom.inv; speedMult = +d.__pctRandom.speedMult || 0; xpMult = +d.__pctRandom.xpMult || 0; phaseMode = d.__pctRandom.phase || ""; wxMode = d.__pctRandom.wx || ""; seasonMode = d.__pctRandom.season || ""; moonMode = d.__pctRandom.moon || ""; }'
      + '  if (d.__pctSample){ sampleUntil = Date.now() + (d.__pctSample.ms || 8000); sampleCounts = {}; sampleTotal = 0; }'
      + '  if (d.__pctCmd && d.__pctCmd.kind === "forceWild"){ var _fid = parseInt(d.__pctCmd.id, 10); if (_fid > 0) { var _flv = parseInt(d.__pctCmd.level, 10); forceWild = { id: _fid, level: (_flv >= 1 && _flv <= 100) ? _flv : 0 }; } else if (_fid === 0) { forceWild = null; } }'
      + '});'
      + 'window.__pctGate = function(){ try { return shiny > 0 && (orig() * 100 < shiny); } catch(e){ return false; } };'
      + 'window.__pctCap = function(){ return cap; };'
      + 'window.__pctHatch = function(){ try { return hatchMin > 0 ? hatchMin * 60000 : null; } catch(e){ return null; } };'
      + 'window.__pctInv = function(){ return inv; };'
      + 'window.__pctSpeedMult = function(){ return speedMult; };'
      + 'window.__pctXp = function(){ return xpMult; };'
      + 'window.__pctPhase = function(){ return phaseMode; };'
      + 'window.__pctWx = function(){ return wxMode; };'
      + 'window.__pctSeason = function(){ return seasonMode; };'
      + 'window.__pctMoon = function(){ return moonMode; };'
      + 'window.__pctForceApply = function(r){ try { var f = forceWild; forceWild = null; if (f && r) { r.id = f.id; if (f.level) r.level = f.level; try { document.documentElement.setAttribute("data-pct-forced", f.id + "@" + Date.now()); } catch(e){} } } catch(e){} return r; };'
      + 'var patchUrl = null; var patchBlob = null; var patchState = "wait";'
      + 'function setPatchAttr(v){ try { document.documentElement.setAttribute("data-pct-patch", v); } catch(e){} }'
      + 'function startPatch(url){'
      + '  if (patchUrl === url || patchState === "ok") return; patchUrl = url;'
      + '  fetch(url).then(function(r){ return r.text(); }).then(function(txt){'
      + '    var nShiny = 0; var nCap = 0; var nHatch = 0; var nInv = 0; var nPC = 0; var nSpeed = 0; var nSpeedDn = 0; var nSpeedCap = 0; var nSpeedSqrt = 0; var nXp = 0; var nPhase = 0; var nWx = 0; var nSeason = 0; var nForce = 0; var nMoon = 0; var nStatus = 0;'
      + '    var out = txt.replace(/([\\w$]+)\\.fixedRoll\\("wild",([\\w$]+)\\)/g, function(m, o, a){ nShiny++; return "((window.__pctGate&&window.__pctGate())?0:" + o + ".fixedRoll(\\"wild\\"," + a + "))"; });'
      + '    out = out.replace(/for\\(;([\\w$]+)<4&&([\\w$]+)\\(\\)<([\\w$]+);\\)/g, function(m, v, fn, p){ nCap++; return "for(;" + v + "<4&&((window.__pctCap&&window.__pctCap())?0:" + fn + "())<" + p + ";)"; });'
      + '    if (nCap === 0) out = out.replace(/for\\(;([\\w$]+)<4&&Math\\.random\\(\\)<([\\w$]+);\\)/g, function(m, v, p){ nCap++; return "for(;" + v + "<4&&((window.__pctCap&&window.__pctCap())?0:Math.random())<" + p + ";)"; });'
      + '    out = out.replace(/hatchAt:([\\w$]+)\\+([\\w$]+)\\.HATCH_MIN\\*6e4/g, function(m, t, cfg){ nHatch++; return "hatchAt:" + t + "+((window.__pctHatch&&window.__pctHatch())||" + cfg + ".HATCH_MIN*6e4)"; });'
      + '    out = out.replace(/(\\.hp=Math\\.max\\(0,)([\\w$]+)\\.curHp\\(([\\w$]+)\\)-([\\w$]+)\\)/g, function(m, pre, o, u, dmg){ nInv++; return pre + o + ".curHp(" + u + ")-((window.__pctInv&&window.__pctInv()&&!" + u + ".foe)?0:" + dmg + "))"; });'
      + '    out = out.replace(/function ([\\w$]+)\\(([\\w$]+),([\\w$]+)\\)\\{if\\(\\3==="confusion"\\)\\{\\2\\.confused=2\\+Math\\.floor\\(([\\w$]+)\\.Game\\.random\\(\\)\\*4\\);return\\}\\2\\.status=\\3/g, function(m, fn, u, st, ns){ nStatus++; return "function " + fn + "(" + u + "," + st + "){if(window.__pctInv&&window.__pctInv()&&!" + u + ".foe)return;if(" + st + "===\\"confusion\\"){" + u + ".confused=2+Math.floor(" + ns + ".Game.random()*4);return}" + u + ".status=" + st; });'
      + '    out = out.replace(/([\\w$]+)\\.App=\\{refresh:/g, function(m, ns){ nPC++; return "globalThis.PC=" + ns + "," + ns + ".App={refresh:"; });'
      + '    out = out.replace(/const ([\\w$]+)=\\(\\)=>([\\w$]+)\\.speed\\(\\),([\\w$]+)=([\\w$]+)=>([\\w$]+)\\(\\4\\/\\1\\(\\)\\)/g, function(m, fn, adv, wf, wp, vf){ nSpeed++; return "const " + fn + "=()=>{var _m=(window.__pctSpeedMult&&window.__pctSpeedMult())||0;return _m>0?_m:" + adv + ".speed();}," + wf + "=" + wp + "=>" + vf + "(" + wp + "/" + fn + "())"; });'
      + '    out = out.replace(/([\\w$]+)=Math\\.min\\(([\\w$]+),\\1\\+\\(([\\w$]+)==null\\?0:\\(([\\w$]+)-\\3\\)\\*([\\w$]+)\\)\\)/g, function(m, bk, cap, last, now, rate){ nSpeedDn++; return bk + "=Math.min(" + cap + "," + bk + "+(" + last + "==null?0:(" + now + "-" + last + ")*" + rate + "*((window.__pctSpeedMult&&window.__pctSpeedMult())>0?window.__pctSpeedMult()/2.5:1)))"; });'
      + '    out = out.replace(/Math\\.max\\(1,Math\\.min\\(4,([\\w$]+)\\.speed\\|\\|\\(\\1\\.fast\\?2:1\\)\\)\\)/g, function(m, g){ nSpeedCap++; return "Math.max(1,Math.min(Math.max(4,(window.__pctSpeedMult&&window.__pctSpeedMult())||0)," + g + ".speed||(" + g + ".fast?2:1)))"; });'
      + '    out = out.replace(/Math\\.min\\(2,Math\\.sqrt\\(Math\\.max\\(1,([\\w$]+)\\.speed\\|\\|1\\)\\)\\)/g, function(m, g){ nSpeedSqrt++; return "Math.min(Math.max(2,Math.sqrt((window.__pctSpeedMult&&window.__pctSpeedMult())||0)),Math.sqrt(Math.max(1," + g + ".speed||1)))"; });'
      + '    out = out.replace(/([\\w$]+)\\.gainXp\\(([\\w$]+),([\\w$]+)\\);([\\w$]+)\\.push\\(\\{type:\\"xp\\",uid:\\2\\.uid,amount:([\\w$]+)\\?0:Math\\.round\\(\\3\\)/g, function(m, ns, mon, amt, arr, capf){ nXp++; return ns + ".gainXp(" + mon + "," + amt + "*((window.__pctXp&&window.__pctXp())||1));" + arr + ".push({type:\\"xp\\",uid:" + mon + ".uid,amount:" + capf + "?0:Math.round(" + amt + "*((window.__pctXp&&window.__pctXp())||1))"; });'
      + '    out = out.replace(/([\\w$]+)=\\(\\)=>([\\w$]+)\\?([\\w$]+)\\.findIndex\\(([\\w$]+)=>\\4\\.key===\\2\\):([\\w$]+)\\(\\)\\?1:([\\w$]+)\\(\\)/g, function(m, fn, ov, arr, prm, story, clock){ nPhase++; return fn + "=()=>{var _ph=(window.__pctPhase&&window.__pctPhase());return _ph===\\"day\\"||_ph===\\"night\\"?" + arr + ".findIndex(" + prm + "=>" + prm + ".key===_ph):" + ov + "?" + arr + ".findIndex(" + prm + "=>" + prm + ".key===" + ov + "):" + story + "()?1:" + clock + "()}"; });'
      + '    out = out.replace(/function ([\\w$]+)\\(([\\w$]+)\\)\\{return \\2&&\\2\\.weather!==void 0\\?\\2\\.weather:!\\2\\|\\|([\\w$]+)\\.DAYTIME\\.indoorNode\\(\\2\\)\\?null:([\\w$]+)\\?\\4==="clear"\\?null:\\4:/g, function(m, fn, prm, ns, ov){ nWx++; return "function " + fn + "(" + prm + "){const _wx=(window.__pctWx&&window.__pctWx());return " + prm + "&&" + prm + ".weather!==void 0?" + prm + ".weather:!" + prm + "||" + ns + ".DAYTIME.indoorNode(" + prm + ")?null:_wx===\\"clear\\"?null:_wx?_wx:" + ov + "?" + ov + "===\\"clear\\"?null:" + ov + ":"; });'
      + '    out = out.replace(/season:([\\w$]+)=>([\\w$]+)\\?([\\w$]+)\\.find\\(([\\w$]+)=>\\4\\.key===\\2\\):\\3\\[Math\\.floor\\(([\\w$]+)\\(\\1\\)\\/3\\)%4\\]/g, function(m, prm, ov, arr, fp, dayFn){ nSeason++; return "season:" + prm + "=>{const _sn=(window.__pctSeason&&window.__pctSeason());return _sn===\\"spring\\"||_sn===\\"summer\\"||_sn===\\"autumn\\"||_sn===\\"winter\\"?" + arr + ".find(" + fp + "=>" + fp + ".key===_sn):" + ov + "?" + arr + ".find(" + fp + "=>" + fp + ".key===" + ov + "):" + arr + "[Math.floor(" + dayFn + "(" + prm + ")/3)%4]}"; });'
      + '    out = out.replace(/=([\\w$]+)\\(([\\w$]+)\\(([\\w$]+)\\(([\\w$]+),([\\w$]+)\\.chapter\\),\\5\\.chapter\\),([\\w$]+)\\)/g, function(m, pick, adj, pool, area, ch, roll){ nForce++; return "=(window.__pctForceApply||function(r){return r})(" + pick + "(" + adj + "(" + pool + "(" + area + "," + ch + ".chapter)," + ch + ".chapter)," + roll + "))"; });'
      + '    out = out.replace(/([\\w$]+)=\\(([\\w$]+)=([\\w$]+)\\(\\)\\.now\\(\\)\\)=>\\{const ([\\w$]+)=([\\w$]+)\\(\\2\\);return ([\\w$]+)\\.includes\\(\\4\\)\\?"full\\":([\\w$]+)\\.includes\\(\\4\\)\\?"new\\":\\4<\\7\\[0\\]\\?"wane\\":\\"wax\\"\\}/g, function(m, fn, prm, ns, loc, laFn, fArr, nArr){ nMoon++; return fn + "=(" + prm + "=" + ns + "().now())=>{const " + loc + "=" + laFn + "(" + prm + ");var _mn=(window.__pctMoon&&window.__pctMoon());return _mn===\\"full\\"||_mn===\\"new\\"||_mn===\\"wax\\"||_mn===\\"wane\\"?_mn:" + fArr + ".includes(" + loc + ")?\\"full\\":" + nArr + ".includes(" + loc + ")?\\"new\\":" + loc + "<" + nArr + "[0]?\\"wane\\":\\"wax\\"}"; });'
      + '    setPatchAttr(nShiny === 1 ? "1" : "0");'
      + '    try { document.documentElement.setAttribute("data-pct-patchcap", nCap === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchhatch", nHatch === 2 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchinv", nInv === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchpc", nPC === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchspeed", nSpeed === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchxp", nXp === 1 ? "1" : "0"); } catch(e){}'
            + '    try { document.documentElement.setAttribute("data-pct-patchphase", nPhase === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchwx", nWx === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchseason", nSeason === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchforce", nForce === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchmoon", nMoon === 1 ? "1" : "0"); } catch(e){}'
      + '    try { document.documentElement.setAttribute("data-pct-patchstatus", nStatus === 1 ? "1" : "0"); } catch(e){}'
      + '    patchBlob = URL.createObjectURL(new Blob([out], { type: "text/javascript" })); patchState = "ok";'
      + '  }).catch(function(){ patchState = "fail"; setPatchAttr("0"); try { document.documentElement.setAttribute("data-pct-patchcap", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchhatch", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchinv", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchpc", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchspeed", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchxp", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchphase", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchwx", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchseason", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchforce", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchmoon", "0"); } catch(e){} try { document.documentElement.setAttribute("data-pct-patchstatus", "0"); } catch(e){} });'
      + '}'
      + 'function isBundleScript(node){ return !!(node && node.tagName === "SCRIPT" && node.src && /\\/app\\.[a-z0-9]+\\.js(\\?|#|$)/i.test(node.src) && !node.__pctDone); }'
      + 'try {'
      + '  var mo = new MutationObserver(function(muts){'
      + '    for (var i = 0; i < muts.length; i++) { var ns = muts[i].addedNodes; for (var j = 0; j < ns.length; j++) { var nd = ns[j]; if (nd && nd.tagName === "LINK" && /\\/app\\.[a-z0-9]+\\.js/i.test(nd.href || "")) startPatch(nd.href); } }'
      + '  });'
      + '  mo.observe(document.documentElement, { childList: true, subtree: true });'
      + '  setTimeout(function(){ try { mo.disconnect(); } catch(e){} }, 90000);'
      + '} catch(e){}'
      + 'var origAppend = Node.prototype.appendChild;'
      + 'var origInsert = Node.prototype.insertBefore;'
      + 'function holdScript(node, parent, insertFn, ref){'
      + '  node.__pctDone = true;'
      + '  startPatch(node.src);'
      + '  var tries = 0;'
      + '  var iv = setInterval(function(){'
      + '    tries++;'
      + '    if (patchState === "ok" && patchBlob) { clearInterval(iv); try { node.src = patchBlob; } catch(e){} insertFn.call(parent, node, ref); }'
      + '    else if (patchState === "fail" || tries > 120) { clearInterval(iv); insertFn.call(parent, node, ref); }'
      + '  }, 100);'
      + '  return node;'
      + '}'
      + 'Node.prototype.appendChild = function(node){ if (isBundleScript(node)) return holdScript(node, this, origAppend, undefined); return origAppend.call(this, node); };'
      + 'Node.prototype.insertBefore = function(node, ref){ if (isBundleScript(node)) return holdScript(node, this, origInsert, ref); return origInsert.call(this, node, ref); };'
      + 'Math.random = function(){'
      + '  calls++;'
      + '  if (calls % 20 === 0) { try { document.documentElement.setAttribute("data-pct-randcalls", String(calls)); } catch(e){} }'
      + '  if (sampleTotal < 1200 && Date.now() < sampleUntil && calls % 137 === 0) {'
      + '    sampleTotal++;'
      + '    try { var lines = (new Error().stack || "").split("\\n"); function nm(i){ var L = lines[i] || ""; var mm = L.match(/at\\s+([^\\s(]+)/); return mm ? mm[1] : "?"; } var key = nm(2) + " <- " + nm(3); sampleCounts[key] = (sampleCounts[key] || 0) + 1; if (sampleTotal % 40 === 0) publishSample(); } catch(e){}'
      + '  }'
      + '  if (cap) {'
      + '    try { var st = (new Error().stack || "").split("\\n");'
      + '      for (var li = 2; li <= 5 && li < st.length; li++) { var mm2 = (st[li] || "").match(/at\\s+([^\\s(]+)/); var short = mm2 ? mm2[1].split(".").pop() : ""; if (short === "wt" || short === "pt" || short === "mt") return 0; }'
      + '    } catch(e){}'
      + '  }'
      + '  return orig();'
      + '};'
      + '})();';
      var el = document.createElement('script');
      el.textContent = code;
      (document.documentElement || document.head || document.body).appendChild(el);
      el.remove();
    } catch(e){}
  }
  function hookStatusText(){
    var el = document.documentElement;
    var inj = el.getAttribute && el.getAttribute('data-pct-hook') === '1';
    var calls = el.getAttribute && el.getAttribute('data-pct-randcalls');
    if (!inj) return '页面钩子:未注入(注入失败)';
    var p = el.getAttribute && el.getAttribute('data-pct-patch');
    var pc = el.getAttribute && el.getAttribute('data-pct-patchcap');
    var ph = el.getAttribute && el.getAttribute('data-pct-patchhatch');
    var pi = el.getAttribute && el.getAttribute('data-pct-patchinv');
    var pp = el.getAttribute && el.getAttribute('data-pct-patchpc');
    var ps = el.getAttribute && el.getAttribute('data-pct-patchspeed');
    var px = el.getAttribute && el.getAttribute('data-pct-patchxp');
    var pz = el.getAttribute && el.getAttribute('data-pct-patchphase');
    var pz2 = el.getAttribute && el.getAttribute('data-pct-patchwx');
    var pz3 = el.getAttribute && el.getAttribute('data-pct-patchseason');
    var pf2 = el.getAttribute && el.getAttribute('data-pct-patchforce');
    var pm3 = el.getAttribute && el.getAttribute('data-pct-patchmoon');
    var pm4 = el.getAttribute && el.getAttribute('data-pct-patchstatus');
    return '页面钩子:已注入 · 游戏已调用随机数 ' + (calls || '0') + '+ 次 · 野外闪率补丁:' + (p === '1' ? '已打上' : (p === '0' ? '未打上' : '准备中')) + ' · 捕获补丁:' + (pc === '1' ? '已打上' : (pc === '0' ? '未打上' : '准备中')) + ' · 孵蛋补丁:' + (ph === '1' ? '已打上' : (ph === '0' ? '未打上' : '准备中')) + ' · 无敌补丁:' + (pi === '1' ? '已打上' : (pi === '0' ? '未打上' : '准备中')) + ' · 模块补丁:' + (pp === '1' ? '已打上' : (pp === '0' ? '未打上' : '准备中')) + ' · 战斗加速补丁:' + (ps === '1' ? '已打上' : (ps === '0' ? '未打上' : '准备中')) + ' · 经验补丁:' + (px === '1' ? '已打上' : (px === '0' ? '未打上' : '准备中')) + ' · 时段补丁:' + (pz === '1' ? '已打上' : (pz === '0' ? '未打上' : '准备中')) + ' · 天气补丁:' + (pz2 === '1' ? '已打上' : (pz2 === '0' ? '未打上' : '准备中')) + ' · 季节补丁:' + (pz3 === '1' ? '已打上' : (pz3 === '0' ? '未打上' : '准备中')) + ' · 指定遇怪补丁:' + (pf2 === '1' ? '已打上' : (pf2 === '0' ? '未打上' : '准备中')) + ' · 月相补丁:' + (pm3 === '1' ? '已打上' : (pm3 === '0' ? '未打上' : '准备中')) + ' · 状态免疫补丁:' + (pm4 === '1' ? '已打上' : (pm4 === '0' ? '未打上' : '准备中'));
  }
  function saveToggles(){ try { localStorage.setItem('__pctToggles', JSON.stringify({ hp: state.toggles.hp, inv: state.toggles.inv, capture: state.toggles.capture, shiny: state.toggles.shiny, shinyPct: state.shinyPct, hatch: state.toggles.hatch, hatchMin: state.hatchMin, eggShiny: state.toggles.eggShiny, eggPct: state.eggPct, wxMode: state.wxMode, seasonMode: state.seasonMode, moonMode: state.moonMode, phaseMode: state.phaseMode, speedMult: state.speedMult, xpMult: state.xpMult })); } catch(e){} }
  function loadToggles(){ try { var t = JSON.parse(localStorage.getItem('__pctToggles') || 'null'); return (t && typeof t === 'object') ? t : null; } catch(e){ return null; } }
  function sendRandomState(){
    try { window.postMessage({ __pctRandom: { capture: state.toggles.capture, shinyPct: state.toggles.shiny ? clampPct(state.shinyPct, 10) : 0, hatchMin: state.toggles.hatch ? state.hatchMin : 0, inv: !!state.toggles.inv, wx: state.wxMode, season: state.seasonMode, moon: state.moonMode, phase: state.phaseMode, speedMult: state.speedMult, xpMult: state.xpMult } }, '*'); } catch(e){}
  }
  // v1.0.34:进阶模块注入页面本体(升阶/口味调游戏原生接口,模块本体见 pctAdvMain)
/* pctAdvMain —— 页面本体里运行的「进阶」模块(v1.0.34 新增)。
 * 由面板经 postMessage 发 __pctCmd 命令驱动,结果以 __pctEvt 事件回传。
 * 机制:bundle 加载前补丁把游戏模块命名空间暴露为 globalThis.PC,
 * 本模块只调用游戏原生接口(Game.useItem / Underground.rankUp / Game.feedTaste / Game.useMystery),
 * 不直接改存档字段、不拦截网络、不强制离线;落盘由游戏自己的 save 完成。
 * 本函数会被原样 toString() 注入页面,必须自包含(不引用外部变量)。 */
function pctAdvMain(){
  if (window.__pctAdv) return; window.__pctAdv = true;
  var RANK_MAX = 5, MAX_LVL = 100;
  var CANDS = ['exp-candy-big', 'exp-candy-xl', 'exp-candy-m', 'exp-candy-s'];
  var CANDS_CN = { 'exp-candy-s': '小经验糖', 'exp-candy-m': '中经验糖', 'exp-candy-xl': '大经验糖', 'exp-candy-big': '特大经验糖', 'rare-candy': '神奇糖果' };
  var TASTE_STAT_CN = { atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };
  var TASTE_FLAVOR_CN = { atk: '辣', def: '酸', spa: '干', spd: '苦', spe: '甜' };
  var NAT_CN = { Rigide: '固执', Solo: '怕寂寞', Mauvais: '调皮', Brave: '勇敢', 'Assuré': '大胆', Malin: '淘气', 'Lâche': '乐天', Relax: '悠闲', Modeste: '内敛', Doux: '慢吞吞', Foufou: '马虎', Discret: '冷静', Calme: '温和', Gentil: '温顺', Prudent: '慎重', Malpoli: '自大', Timide: '胆小', 'Pressé': '急躁', Jovial: '爽朗', 'Naïf': '天真' };
  var STAT_ORDER = ['atk', 'def', 'spa', 'spd', 'spe'];
  var stopFlag = false, running = false;

  function evt(type, text, extra){
    var m = { type: type, text: text || '' };
    if (extra) for (var k in extra) m[k] = extra[k];
    try { window.postMessage({ __pctEvt: m }, '*'); } catch(e){}
  }
  function log(t){ evt('log', t); }
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function mods(){
    var PC = window.PC || null;
    if (!PC || !PC.Game || !PC.Underground) return null;
    return { PC: PC, G: PC.Game, U: PC.Underground, T: PC.TASTES || null, DEX: PC.Game.DEX || PC.DEX || null };
  }
  function nameOf(M, mon){
    var d = M.DEX && M.DEX[mon.id];
    return ((d && d.name) || ('#' + mon.id)) + (mon.shiny ? ' ✨' : '');
  }
  function ownedMons(G){ return ((G.S && G.S.mons) || []).filter(function(m){ return m && m.uid; }); }
  function teamMons(G){
    var list = [];
    try { list = G.teamMons() || []; } catch(e){ list = []; }
    return list.map(function(m){ return typeof m === 'string' ? G.getMon(m) : m; }).filter(Boolean);
  }
  function listFor(G, scope){ return scope === 'team' ? teamMons(G) : ownedMons(G); }
  function rankInfo(U, mon){ try { return U.rankOf(mon); } catch(e){ return null; } }
  function refreshApp(M){ try { M.PC.App && M.PC.App.refresh && M.PC.App.refresh(); } catch(e){} }
  function saveGame(G){ try { G.save && G.save(); } catch(e){} }

  /* ---------- 升阶:扫描 ---------- */
  function rankScan(M, scope){
    var list = listFor(M.G, scope);
    var res = { total: list.length, ready: 0, needLevel: 0, maxed: 0, gemsShort: 0, gemsTotal: 0 };
    for (var i = 0; i < list.length; i++){
      var mon = list[i];
      var rank = M.G.rankOf(mon) || 0;
      if (rank >= RANK_MAX){ res.maxed++; continue; }
      var info = rankInfo(M.U, mon);
      if (!info) continue;
      if (mon.level >= MAX_LVL && !info.why){
        res.ready++;
        if ((info.have || 0) < (info.need || 1)) res.gemsShort++;
      } else if (mon.level < MAX_LVL) res.needLevel++;
    }
    var gems = (M.G.S && M.G.S.under && M.G.S.under.gems) || {};
    for (var k in gems) res.gemsTotal += gems[k] || 0;
    return res;
  }

  /* ---------- 升阶:补级(吃自己的糖,走游戏原生 useItem) ---------- */
  function chooseCandy(G, cur, mode){
    if (mode && mode !== 'auto'){
      return G.itemCount(mode) > 0 ? mode : null;
    }
    var rc = G.itemCount('rare-candy');
    if (rc > 0 && cur.level >= 90) return 'rare-candy';
    for (var i = 0; i < CANDS.length; i++) if (G.itemCount(CANDS[i]) > 0) return CANDS[i];
    return rc > 0 ? 'rare-candy' : null;
  }
  async function levelTo100(M, mon, candyMode, stats){
    var guard = 0;
    while (!stopFlag && guard++ < 600){
      var cur = M.G.getMon(mon.uid) || mon;
      if (cur.level >= MAX_LVL) return true;
      if (typeof M.G.capped === 'function' && M.G.capped(cur)){
        log(nameOf(M, cur) + ' 受地区等级上限限制,升不到 100(当前 ' + cur.level + '),跳过');
        return false;
      }
      var item = chooseCandy(M.G, cur, candyMode);
      if (!item){ log('糖果用完了,停止补级'); return false; }
      var res = M.G.useItem(cur.uid, item);
      if (!res){ log(nameOf(M, cur) + ' 吃 ' + (CANDS_CN[item] || item) + ' 失败,可能是等级上限'); return false; }
      stats.candies++;
      await sleep(140);
    }
    var fin = M.G.getMon(mon.uid) || mon;
    return fin.level >= MAX_LVL;
  }

  /* ---------- 升阶:主流程 ---------- */
  async function rankRun(opts){
    var M = mods();
    if (!M){ log('游戏模块还没接上:看战斗页状态行「模块补丁」是不是「已打上」,没打上先刷新页面'); evt('done', 'rank'); return; }
    if (running){ log('已有进阶任务在跑,先点停止'); return; }
    var scope = opts.scope === 'team' ? 'team' : 'all';
    var list = listFor(M.G, scope);
    if (!list.length){ log(scope === 'team' ? '当前队伍是空的' : '还没有精灵:先进游戏再开始'); evt('done', 'rank'); return; }
    running = true; stopFlag = false;
    var stats = { ranks: 0, mons: 0, candies: 0, gems: 0 };
    var limit = Math.max(1, opts.limit || 200);
    var gap = Math.min(2500, Math.max(200, opts.gap || 900));
    log('开始升阶(' + (scope === 'team' ? '当前队伍' : '全部精灵') + ' ' + list.length + ' 只' + (opts.autoLevel ? ',自动补级到 100' : ',未满级跳过') + (opts.continuous ? ',连续升到满阶' : '') + ')');
    var handled = 0;
    try {
      for (var i = 0; i < list.length; i++){
        if (stopFlag) break;
        if (handled >= limit){ log('达到本次处理上限 ' + limit + ' 只,停止'); break; }
        var mon0 = list[i];
        var done0 = false;
        while (!stopFlag){
          var cur = M.G.getMon(mon0.uid) || mon0;
          var rank = M.G.rankOf(cur) || 0;
          if (rank >= RANK_MAX) break;
          if (cur.level < MAX_LVL){
            if (!opts.autoLevel) break;
            if (!done0){ log(nameOf(M, cur) + ' Lv.' + cur.level + ',开始补级…'); }
            var okLv = await levelTo100(M, cur, opts.candyMode || 'auto', stats);
            if (!okLv) break;
            cur = M.G.getMon(mon0.uid) || cur;
          }
          var info = rankInfo(M.U, cur);
          if (!info || info.why){
            if (!done0) log(nameOf(M, cur) + ' 无法升阶:' + (info && info.why ? info.why : '读取失败') + ((info && info.need) ? '(需 ' + info.need + ' 颗,现有 ' + (info.have || 0) + ')' : ''));
            break;
          }
          if ((info.have || 0) < (info.need || 1)){
            if (!done0) log(nameOf(M, cur) + ' 宝石不够:需 ' + (info.need || 1) + ' 颗 ' + (M.U.gemName ? M.U.gemName(info.key) : info.key) + ',现有 ' + (info.have || 0) + ' 颗,跳过');
            break;
          }
          var r = M.U.rankUp(cur.uid, info.key);
          if (!r){ log(nameOf(M, cur) + ' 升阶失败'); break; }
          done0 = true;
          stats.ranks++;
          stats.gems += r.spent || info.need || 0;
          log(nameOf(M, cur) + ' 升到 ' + r.rank + ' 阶(消耗 ' + (r.spent || info.need || 0) + ' 颗 ' + (M.U.gemName ? M.U.gemName(info.key) : info.key) + '),等级回到 5');
          refreshApp(M);
          if (!opts.continuous) break;
          if (r.rank >= RANK_MAX){ log(nameOf(M, cur) + ' 已满阶'); break; }
          await sleep(gap);
        }
        if (done0){ handled++; stats.mons++; await sleep(gap); }
      }
    } catch(e){ log('升阶异常:' + ((e && e.message) || e)); }
    saveGame(M.G);
    running = false;
    log((stopFlag ? '已停止升阶' : '升阶完成') + ':处理 ' + stats.mons + ' 只 · 升 ' + stats.ranks + ' 阶 · 用糖 ' + stats.candies + ' 颗 · 用宝石 ' + stats.gems + ' 颗');
    evt('done', 'rank');
  }

  /* ---------- 口味 ---------- */
  function monNature(M, mon){
    if (!M.T || !mon || !mon.taste) return '未定';
    var n = M.T.natureOf(mon.taste);
    return n && n.name ? (NAT_CN[n.name] || n.name) : '未定';
  }
  function natureKeyOf(M, mon){
    if (!M.T || !mon || !mon.taste) return '';
    var n = M.T.natureOf(mon.taste);
    return n && n.up && n.dn ? n.up + '|' + n.dn : '';
  }
  function tastePoints(mon, stat){ return (mon && mon.taste && mon.taste.up && mon.taste.up[stat]) || 0; }
  function mysteryStock(G){ try { return G.itemCount('mystery-candy') || 0; } catch(e){ return 0; } }
  /* v1.0.35:口味不是加固定点数——游戏属性 = 基础值 × 口味加成倍率后取整(Game.statsOf 即 bundle 的 Ue:
   * floor((floor(2*种族值*等级/100)+5) * 阶倍率 * TASTES.mult),mult = 1 + eff(口味点数) −(下降项 0.2),
   * eff 是递减曲线:1 点 +1.26%、5 点 +5.92%、25 点封顶 +20%)。低等级/低种族值时单颗涨幅 <1 点,取整后数字不动,
   * 用户会以为没生效。故日志必须打游戏原生的真实属性前后值,并在涨幅为 0 时把机制说清。 */
  function realStats(M, mon){ try { return (M.G && typeof M.G.statsOf === 'function') ? M.G.statsOf(mon) : null; } catch(e){ return null; } }
  function pctText(M, mon, stat){
    if (!M.T || !mon || !mon.taste) return '0%';
    var mult = null;
    try { if (typeof M.T.mult === 'function') mult = M.T.mult(mon.taste, stat); } catch(e){}
    if (mult == null){
      var b = 0;
      try { b = typeof M.T.eff === 'function' ? M.T.eff(tastePoints(mon, stat)) : 0; } catch(e){}
      if (mon.taste.h === stat) b -= 0.2;
      mult = 1 + b;
    }
    var p = (mult - 1) * 100;
    return (p > 0 ? '+' : '') + p.toFixed(1) + '%';
  }
  function statDeltaText(st0, st1, stat){
    if (!st0 || !st1 || st0[stat] == null || st1[stat] == null) return '';
    var d = st1[stat] - st0[stat];
    return ' · 真实' + TASTE_STAT_CN[stat] + ' ' + st0[stat] + ' → ' + st1[stat] + '(' + (d > 0 ? '+' : '') + d + ')';
  }

  async function tasteRun(opts){
    var M = mods();
    if (!M){ log('游戏模块还没接上:看战斗页状态行「模块补丁」是不是「已打上」,没打上先刷新页面'); evt('done', 'taste'); return; }
    if (!M.T){ log('没有口味模块(游戏版本可能变了)'); evt('done', 'taste'); return; }
    if (running){ log('已有进阶任务在跑,先点停止'); return; }
    var nat = null;
    if (opts.nature){
      var parts = String(opts.nature).split('|');
      if (parts[0] && parts[1] && parts[0] !== parts[1]) nat = { key: opts.nature, up: parts[0], dn: parts[1] };
    }
    var stat = nat ? nat.up : opts.stat;
    if (!stat || TASTE_STAT_CN[stat] === undefined){ log('先选「口味」,或在「目标性格」里挑一个'); evt('done', 'taste'); return; }
    var open = true;
    try { open = typeof M.G.tastesOpen === 'function' ? !!M.G.tastesOpen() : true; } catch(e){}
    if (!open){ log('口味系统还没解锁:冒险推进到合众地区后才开启(彩虹方块在合众商店卖)'); evt('done', 'taste'); return; }
    var scope = opts.scope === 'all' ? 'all' : 'team';
    var targets = listFor(M.G, scope);
    if (!targets.length){ log(scope === 'team' ? '当前队伍是空的' : '还没有精灵:先进游戏再开始'); evt('done', 'taste'); return; }
    running = true; stopFlag = false;
    var cap = Math.max(1, Math.min(200, opts.cap || 30));
    var maxReroll = Math.max(0, Math.min(9, opts.reroll == null ? 3 : opts.reroll));
    var canMystery = typeof M.G.useMystery === 'function';
    var total = 0, unlocked = 0, rerollUsed = 0, skipped = 0, hit = 0;
    log(nat
      ? '开始刷性格:' + TASTE_STAT_CN[nat.up] + '↑/' + TASTE_STAT_CN[nat.dn] + '↓,目标 ' + targets.length + ' 只,每只最多喂 ' + cap + ' 颗' + (opts.hitStop === false ? '' : ',达到就停')
      : '开始刷口味:' + TASTE_STAT_CN[stat] + '(' + TASTE_FLAVOR_CN[stat] + '味),目标 ' + targets.length + ' 只,每只上限 ' + cap + ' 颗');
    try {
      for (var i = 0; i < targets.length; i++){
        if (stopFlag) break;
        var cur = M.G.getMon(targets[i].uid) || targets[i];
        // 1) 未解锁口味:用彩虹方块开
        if (!cur.taste){
          if (opts.unlock === false){ skipped++; log(nameOf(M, cur) + ' 口味还没解锁(没开「自动解锁口味」),跳过'); continue; }
          if (!canMystery){ skipped++; log('这个版本没有 useMystery 接口,无法自动解锁口味'); continue; }
          if (mysteryStock(M.G) <= 0){ skipped++; log(nameOf(M, cur) + ' 口味未解锁,彩虹方块不够(现有 0 颗)'); continue; }
          var opened = 0;
          while (!cur.taste && !stopFlag && mysteryStock(M.G) > 0 && opened < 9){
            var ro = M.G.useMystery(cur.uid);
            if (!ro || !ro.taste) break;
            opened++;
            cur = M.G.getMon(cur.uid) || cur;
          }
          if (!cur.taste){ skipped++; log(nameOf(M, cur) + ' 解锁失败(游戏拒绝喂彩虹方块)'); continue; }
          unlocked++;
          log(nameOf(M, cur) + ' 解锁口味:当前性格 ' + monNature(M, cur) + '(彩虹方块 ' + opened + ' 颗)');
          saveGame(M.G);
        }
        // 2) 下降项不对:用彩虹方块重抽
        var wantH = nat ? nat.dn : stat;
        var needEqual = !!nat;
        var hBad = function(){ return !!cur.taste && (needEqual ? cur.taste.h !== wantH : cur.taste.h === wantH); };
        var rerolls = 0;
        while (hBad() && rerolls < maxReroll && !stopFlag && mysteryStock(M.G) > 0){
          var before = cur.taste.h;
          var rr = M.G.useMystery(cur.uid);
          if (!rr || !rr.taste) break;
          rerolls++; rerollUsed++;
          cur = M.G.getMon(cur.uid) || cur;
          log(nameOf(M, cur) + ' 下降项 ' + TASTE_STAT_CN[before] + ' → ' + TASTE_STAT_CN[cur.taste.h] + '(重抽 1 颗)');
        }
        if (hBad()){
          skipped++;
          log(nameOf(M, cur) + (nat ? ' 下降项还是' + TASTE_STAT_CN[cur.taste.h] + ',凑不出目标性格,重抽次数用完,跳过' : ' 下降项仍是' + TASTE_STAT_CN[stat] + ',重抽次数用完,跳过'));
          continue;
        }
        if (nat && opts.hitStop !== false && natureKeyOf(M, cur) === nat.key){
          hit++;
          log(nameOf(M, cur) + ' 已经是目标性格了,不用喂');
          continue;
        }
        // 3) 喂口味
        var lastNat = monNature(M, cur);
        var st0 = realStats(M, cur);
        var lv0 = tastePoints(cur, stat);
        var ups0 = {};
        for (var si = 0; si < STAT_ORDER.length; si++) ups0[STAT_ORDER[si]] = tastePoints(cur, STAT_ORDER[si]);
        var n = 0, why = '';
        while (!stopFlag && n < cap){
          var rf = M.G.feedTaste(cur.uid, stat);
          if (rf && rf.no){ why = rf.no; break; }
          if (!rf || !rf.t){ why = 'stop'; break; }
          n++; total++;
          cur = M.G.getMon(cur.uid) || cur;
          var curNat = monNature(M, cur);
          if (curNat !== lastNat){ log(nameOf(M, cur) + ' 性格:' + lastNat + ' → ' + curNat + '(' + TASTE_STAT_CN[stat] + '口味 ' + Math.round(tastePoints(cur, stat)) + ' 点,加成 ' + pctText(M, cur, stat) + ')'); lastNat = curNat; }
          if (nat && opts.hitStop !== false && natureKeyOf(M, cur) === nat.key){
            log(nameOf(M, cur) + ' 达成目标性格(喂了 ' + n + ' 颗)' + statDeltaText(st0, realStats(M, cur), stat));
            break;
          }
          await sleep(120);
        }
        saveGame(M.G);
        refreshApp(M);
        var st1 = realStats(M, cur);
        var dTxt = statDeltaText(st0, st1, stat);
        for (var sj = 0; sj < STAT_ORDER.length; sj++){
          var os2 = STAT_ORDER[sj];
          if (os2 !== stat && ups0[os2] > 0 && tastePoints(cur, os2) < ups0[os2] - 1e-9){
            log(nameOf(M, cur) + ' 注意:喂' + TASTE_STAT_CN[stat] + '会衰减已养成的' + TASTE_STAT_CN[os2] + '口味(' + Math.round(ups0[os2]) + ' 点 → ' + Math.round(tastePoints(cur, os2)) + ' 点),口味加成总额有上限、此消彼长');
          }
        }
        if (n > 0 && st0 && st1 && st1[stat] === st0[stat]){
          log(nameOf(M, cur) + ' 喂了 ' + n + ' 颗但' + TASTE_STAT_CN[stat] + '数字没涨:口味是百分比加成(当前 ' + pctText(M, cur, stat) + '),乘上基础值后取整显示,这只基础偏低、单颗涨幅不到 1 点;继续喂高点数就会动(满 25 点 +20%)');
        }
        if (nat){
          if (natureKeyOf(M, cur) === nat.key) hit++;
          else if (n === 0){
            var REASON = { none: '口味数据异常,喂不进去', hate: '下降项与目标性格冲突', max: TASTE_STAT_CN[stat] + '口味已经满了', bad: '口味参数不对', stop: '游戏拒绝继续喂' };
            log(nameOf(M, cur) + ' 刷不了:' + (REASON[why] || why || '没有变化'));
          } else { skipped++; log(nameOf(M, cur) + ' 没凑成目标性格,当前 ' + monNature(M, cur) + '(喂了 ' + n + ' 颗' + dTxt + ')'); }
        } else if (n === 0){
          var REASON2 = { none: '口味数据异常,喂不进去', hate: '它的下降口味正好是' + TASTE_STAT_CN[stat] + ',刷不了', max: TASTE_STAT_CN[stat] + '口味已经满了', bad: '口味参数不对', stop: '游戏拒绝继续喂' };
          log(nameOf(M, cur) + ' 刷不了:' + (REASON2[why] || why || '没有变化'));
        } else {
          log(nameOf(M, cur) + ' 刷口味完成:+ ' + n + ' 颗 · ' + TASTE_STAT_CN[stat] + '口味 ' + Math.round(lv0) + ' → ' + Math.round(tastePoints(cur, stat)) + ' 点(加成 ' + pctText(M, cur, stat) + ')' + dTxt + ' · 性格 ' + monNature(M, cur));
        }
      }
    } catch(e){ log('刷口味异常:' + ((e && e.message) || e)); }
    running = false;
    log((stopFlag ? '已停止刷口味' : '刷口味完成') + ',共喂 ' + total + ' 颗' + (nat ? ',达成 ' + hit + ' 只' : '') + (unlocked ? ',解锁 ' + unlocked + ' 只' : '') + (rerollUsed ? ',重抽 ' + rerollUsed + ' 颗' : '') + (skipped ? ',跳过 ' + skipped + ' 只' : ''));
    evt('done', 'taste');
  }

  function ping(){
    var M = mods();
    var out = { ready: !!M, hasTastes: !!(M && M.T), mystery: 0 };
    if (M) out.mystery = mysteryStock(M.G);
    try { document.documentElement.setAttribute('data-pct-adv', M ? '1' : '0'); } catch(e){}
    evt('stat', '', out);
  }

  window.addEventListener('message', function(e){
    var d = e.data; if (!d || !d.__pctCmd) return;
    var c = d.__pctCmd;
    if (c.kind === 'stop'){ stopFlag = true; log('收到停止指令…'); return; }
    if (c.kind === 'ping'){ ping(); return; }
    if (c.kind === 'evoFrom'){
      var inv = null;
      try {
        var EV = window.PC && window.PC.EVOLUTIONS;
        if (EV) { inv = {}; for (var fk in EV) { var lst = EV[fk] || []; for (var ei = 0; ei < lst.length; ei++) { var to = lst[ei] && lst[ei].to; if (to != null && !(to in inv)) inv[to] = +fk; } } }
      } catch(e){}
      evt('evoFrom', '', { map: inv });
      return;
    }
    if (c.kind === 'rankPreview'){
      var M = mods();
      if (!M){ evt('stat', '游戏模块未接上(模块补丁没打上或游戏还没加载完)'); return; }
      var s = rankScan(M, c.scope === 'team' ? 'team' : 'all');
      evt('stat', '升阶预览(' + (c.scope === 'team' ? '当前队伍' : '全部精灵') + '):共 ' + s.total + ' 只 · 满级可升 ' + s.ready + ' 只(其中宝石不够 ' + s.gemsShort + ' 只) · 未满级 ' + s.needLevel + ' 只 · 已满阶 ' + s.maxed + ' 只 · 宝石总数 ' + s.gemsTotal, { mystery: mysteryStock(M.G) });
      return;
    }
    if (c.kind === 'rankRun'){ rankRun(c); return; }
    if (c.kind === 'tasteRun'){ tasteRun(c); return; }
  });
  try { document.documentElement.setAttribute('data-pct-adv', '0'); } catch(e){}
}
/*__PCT_ADV_END__*/
  function injectAdvModule(){ try { var el = document.createElement('script'); el.textContent = '(' + pctAdvMain.toString() + ')();'; (document.documentElement || document.head || document.body).appendChild(el); el.remove(); } catch(e){} }
  injectAdvModule();
  injectPageHook();

  // ---------- 工具 ----------
  function isObj(v){ return v && typeof v==='object'; }
  function getPath(obj, path){ var o=obj; for(var i=0;i<path.length;i++){ if(o==null) return undefined; o=o[path[i]]; } return o; }
  function setPath(obj, path, val){
    var o=obj;
    for(var i=0;i<path.length-1;i++){ if(o[path[i]]==null){ o[path[i]] = (typeof path[i+1]==='number')?[]:{}; } o=o[path[i]]; }
    o[path[path.length-1]]=val; return true;
  }
  function clone(v){ try{ return JSON.parse(JSON.stringify(v)); }catch(e){ return v; } }
  function walk(node, path, srcIdx, out){
    if (Array.isArray(node)) { for (var i=0;i<node.length;i++) walk(node[i], path.concat(i), srcIdx, out); }
    else if (isObj(node)) { var keys=Object.keys(node); for (var j=0;j<keys.length;j++) walk(node[keys[j]], path.concat(keys[j]), srcIdx, out); }
    else if (typeof node==='number' && isFinite(node)) { out.push({ sourceIdx: srcIdx, path: path.slice(), key: String(path[path.length-1]||''), value: node }); }
  }
  function diffLeaves(before, after, path, out){
    if (isObj(before) && isObj(after)) {
      var seen={}; Object.keys(before).forEach(function(k){seen[k]=1;}); Object.keys(after).forEach(function(k){seen[k]=1;});
      Object.keys(seen).forEach(function(k){ diffLeaves(before[k], after[k], path.concat(Array.isArray(after)?parseInt(k,10):k), out); });
    } else if (JSON.stringify(before)!==JSON.stringify(after)) {
      out.push({ path: path.slice(), value: clone(after) });
    }
  }

  // ---------- 存档扫描 ----------
  function scanSyncStorage(store, kind){
    var found = [];
    for (var i=0;i<store.length;i++){
      var k = store.key(i); if(!k || k==='__pcTrainer_autoBackup' || k==='__pctToggles') continue;
      var raw = store.getItem(k); var data=null, isJson=false;
      try { var p = JSON.parse(raw); if (isObj(p)) { data=p; isJson=true; } } catch(e){}
      if (isJson) found.push({ kind:kind, key:k, raw:raw, data:data, isJson:true });
    }
    return found;
  }
  function scanIDB(){
    return new Promise(function(resolve){
      if (!indexedDB.databases) { resolve([]); return; }
      indexedDB.databases().then(function(dbs){
        var all = [], pending = dbs.length;
        if (!pending) { resolve([]); return; }
        dbs.forEach(function(info){
          try {
            var req = indexedDB.open(info.name);
            req.onsuccess = function(){
              var db = req.result; var stores = Array.prototype.slice.call(db.objectStoreNames);
              var sPending = stores.length; if(!sPending){ db.close(); if(--pending===0) resolve(all); return; }
              stores.forEach(function(sn){
                try {
                  var tx = db.transaction(sn,'readonly'); var os = tx.objectStore(sn);
                  var gk = os.getAllKeys(), gv = os.getAll();
                  var keys=null, vals=null;
                  gk.onsuccess=function(){ keys=gk.result; if(vals) done(); };
                  gv.onsuccess=function(){ vals=gv.result; if(keys) done(); };
                  gk.onerror=gv.onerror=function(){ if(--sPending===0){ db.close(); if(--pending===0) resolve(all); } };
                  function done(){
                    for (var i=0;i<vals.length;i++){
                      if (isObj(vals[i])) all.push({ kind:'idb', key: info.name+'/'+sn+'/'+String(keys[i]), db: info.name, store: sn, idbKey: keys[i], data: clone(vals[i]), isJson:true });
                    }
                    if(--sPending===0){ db.close(); if(--pending===0) resolve(all); }
                  }
                } catch(e){ if(--sPending===0){ db.close(); if(--pending===0) resolve(all); } }
              });
            };
            req.onerror = function(){ if(--pending===0) resolve(all); };
          } catch(e){ if(--pending===0) resolve(all); }
        });
      }).catch(function(){ resolve([]); });
    });
  }
  function rescan(){
    return scanIDB().then(function(idbSources){
      state.sources = scanSyncStorage(localStorage,'local')
        .concat(scanSyncStorage(sessionStorage,'session'))
        .concat(idbSources);
      state.flat = [];
      state.sources.forEach(function(s, idx){ walk(s.data, [], idx, state.flat); });
      return state.sources.length;
    });
  }

  // ---------- 守卫:拦截游戏落盘,重新叠加修改 ----------
  var guard = { installed:false, byKey:{}, hp:false, stamina:false, buffCap:false, buffShiny:false, hatchNowUntil:0, cleanHpUntil:0, importUntil:0, importSave:null, bypass:false, origSetItem: Storage.prototype.setItem };
  function patchHpOnData(data){
    var changed = false;
    if (!isObj(data)) return false;
    // 只处理主存档,且只钉【自己的】宝可梦(mons + 寄养),绝不碰 adv.battle.enemies 等对手数据
    if (Array.isArray(data.mons) && isObj(data.dex)) {
      if (guard.hp) {
        var pin = function(mon){
          if (isObj(mon) && typeof mon.hp === 'number') {
            if (mon.hpMult !== 999) { mon.hpMult = 999; changed = true; }
            if (mon.hp !== 999999) { mon.hp = 999999; changed = true; }
          }
        };
        data.mons.forEach(pin);
        if (data.pension && Array.isArray(data.pension.mons)) data.pension.mons.forEach(function(pm){ if (isObj(pm)) pin(pm.mon); });
      }
      // 清理旧版误钉的敌方快照(指纹:hpMult=999 且 hp=999999 同时成立,只可能是旧补丁干的)
      if (data.adv && data.adv.battle && Array.isArray(data.adv.battle.enemies)) {
        data.adv.battle.enemies.forEach(function(e){
          if (isObj(e) && e.hpMult === 999 && e.hp === 999999) { delete e.hpMult; changed = true; }
        });
      }
    }
    return changed;
  }
  function cleanHpOnData(data){
    // 交换前清理:只清【带 hpMult 的】宝可梦——玩家存档里的宝可梦正常没有 hpMult,出现即是无限生命钉的(游戏只给战斗中的敌方单位临时设,不落进 mons)。
    // hpMult 与 hp 一并删:游戏读 hp==null 即满血(va() 原生分支),删后血量按正常公式显示满血,交易数据里不留几十万的异常值,也不留缺字段以外的痕迹。
    // v1.0.28:多扫一处 under.slots[].mons(2026-11-28 实测该结构里也有被钉的副本)。
    if (!isObj(data) || !Array.isArray(data.mons) || !isObj(data.dex)) return 0;
    var n = 0;
    var clean = function(mon){
      if (isObj(mon) && mon.hpMult != null) { delete mon.hpMult; delete mon.hp; n++; }
    };
    data.mons.forEach(clean);
    if (data.pension && Array.isArray(data.pension.mons)) data.pension.mons.forEach(function(pm){ if (isObj(pm)) clean(pm.mon); });
    if (isObj(data.under) && Array.isArray(data.under.slots)) data.under.slots.forEach(function(sl){ if (isObj(sl) && Array.isArray(sl.mons)) sl.mons.forEach(clean); });
    return n;
  }
  function patchCleanHpOnData(data){
    // 清理的守卫版(v1.0.28):按钮点下后 10 分钟内、且无限生命开关关着时,本标签每次落盘都自动清一遍 hpMult/hp。
    // 没有这一层时(v1.0.27 实测无效):一次性直写会被刷新时载入的云端/内存旧档盖回;若另一个游戏标签里的无限生命还开着,它每 3 秒落盘还会把全队重新钉上(实测新抓的宝可梦也被钉,就是这个来源)。
    if (!guard.cleanHpUntil || Date.now() > guard.cleanHpUntil) return false;
    if (state.toggles.hp) return false;
    return cleanHpOnData(data) > 0;
  }
  function patchBuffsOnData(data){
    // v1.0.19 补回:此函数自 v1.0.9 起被调用却从未定义,守卫钩子每次落盘都在 JSON.stringify 前抛错被吞,
    // byKey/HP/增益补丁全被静默丢弃(靠 writeBack 直写的金币与 Lv.100 快速通道不受影响——这就是"改好一个坏一个"的总根源)
    if (!isObj(data) || !Array.isArray(data.mons) || !isObj(data.dex)) return false;
    var changed = false;
    var now = Date.now();
    var topUp = function(family, berry){
      var b = isObj(data.buffs) ? data.buffs[family] : null;
      if (!b || b.key !== berry || !(b.until > now + 60*60*1000)) {
        if (!isObj(data.buffs)) data.buffs = {};
        data.buffs[family] = { key: berry, until: now + 8*60*60*1000 };
        changed = true;
      }
    };
    if (guard.buffCap) topUp('capture', 'golden-razz-berry');
    if (guard.buffShiny) topUp('shiny', 'starf-berry');
    return changed;
  }
  function patchEggsOnData(data){
    // 蛋闪率(v1.0.26 改独立控制,不再跟野外闪率共用百分比):蛋的异色在孵化时由游戏 ao(egg) 决定——蛋上有 shiny 字段就直接用,没有才走固定种子 roll(改不了)。
    // 蛋闪率开启时,守卫在落盘时给每颗还没定性的蛋按蛋闪率 roll:中了写 shiny=true;
    // 没中把 __pct 记为【本次用的百分比】(不写 shiny=false,保留游戏自带的小概率异色);
    // 之后把蛋闪率调得比 __pct 更高时,这颗蛋会按新概率再掷一次——低概率下没中的蛋,调高后有补掷机会。
    // (v1.0.19~v1.0.25 的旧标记 __pct=1 按「在 1% 掷过」处理,新概率 >1% 即补掷。)
    if (!state.toggles.eggShiny) return false;
    var pct = Math.min(SHINY_CAP, Math.max(0, state.eggPct || 0));
    if (!(pct > 0)) return false;
    if (!isObj(data) || !isObj(data.pension) || !Array.isArray(data.pension.eggs)) return false;
    var changed = false;
    data.pension.eggs.forEach(function(egg){
      if (!isObj(egg) || ('shiny' in egg)) return;
      var rolledAt = (typeof egg.__pct === 'number') ? egg.__pct : 0;
      if (rolledAt >= pct) return;
      egg.__pct = pct; changed = true;
      if (Math.random() * 100 < pct) egg.shiny = true;
    });
    return changed;
  }
  function patchHatchNowOnData(data){
    // 「全部蛋立即孵化」的防覆盖钉子:按钮点下后的 10 分钟内,本标签每次落盘都把所有蛋的 hatchAt 压到当前时刻。
    // v1.0.24 的按钮只有一次性直写:刷新时若云端旧档抢先被游戏读进内存(或另一个游戏标签在同时落盘),旧倒计时就把修改盖回——这正是 Lv.100 当年要加守卫兜底的原因,孵蛋按钮漏了这一层。
    if (!guard.hatchNowUntil || Date.now() > guard.hatchNowUntil) return false;
    if (!isObj(data) || !isObj(data.pension) || !Array.isArray(data.pension.eggs)) return false;
    var now = Date.now(), changed = false;
    data.pension.eggs.forEach(function(eg){
      if (isObj(eg) && typeof eg.hatchAt === 'number' && eg.hatchAt > now) { eg.hatchAt = now; changed = true; }
    });
    return changed;
  }
  function patchImportOnData(data){
    // 导入的防覆盖钉子。导入后 10 分钟内(标记持久化、跨刷新存活),每次落盘若写进来的不是导入档(按训练家认),整份替换成导入档。
    // v1.0.41:命中导入档也不再解除守卫——v1.0.40 在这里提前下岗:游戏刚载入导入档的回声落盘先于云端判定到达,
    // 守卫一解除,云端随后把旧档推回内存、再落盘就无人拦截。守卫只按 10 分钟到期,窗口内命中导入档的落盘原样放行(不回滚正常游玩)。
    if (!guard.importUntil || Date.now() > guard.importUntil || !guard.importSave) return false;
    if (!isObj(data) || !isObj(data.trainer)) return false;
    var imp = guard.importSave;
    if (data.trainer.name === imp.trainer.name && data.trainer.tag === imp.trainer.tag) {
      return false;
    }
    Object.keys(data).forEach(function(k){ delete data[k]; });
    var fresh = JSON.parse(JSON.stringify(imp));
    Object.keys(fresh).forEach(function(k){ data[k] = fresh[k]; });
    return true;
  }
  function installGuard(){
    if (guard.installed) return; guard.installed = true;
    // v1.0.17:守卫在脚本初始化即装(见下方 installGuard() 立即调用),赶在游戏代码捕获原始 setItem 之前,杜绝绕过
    Storage.prototype.setItem = function(k, v){
      if (!guard.bypass && this===localStorage && typeof v==='string' && (guard.byKey[k] || guard.hp || guard.stamina || guard.buffCap || guard.buffShiny || state.toggles.eggShiny || (guard.hatchNowUntil && Date.now() < guard.hatchNowUntil) || (guard.cleanHpUntil && Date.now() < guard.cleanHpUntil) || (guard.importUntil && Date.now() < guard.importUntil))) {
        try {
          var data = JSON.parse(v);
          if (isObj(data)) {
            try { patchImportOnData(data); } catch(e){}
            var patches = guard.byKey[k] || [];
            patches.forEach(function(p){
              if (p.delta!=null) { var cur=getPath(data,p.path); if (typeof cur==='number') setPath(data, p.path, cur + p.delta); }
              else setPath(data, p.path, clone(p.value));
            });
            try { patchHpOnData(data); } catch(e){}
            try { patchBuffsOnData(data); } catch(e){}
            try { patchEggsOnData(data); } catch(e){}
            try { patchHatchNowOnData(data); } catch(e){}
            try { patchCleanHpOnData(data); } catch(e){}
            v = JSON.stringify(data);
          }
        } catch(e){}
      }
      return guard.origSetItem.call(this, k, v);
    };
  }
  installGuard();
  // v1.0.40:恢复未过期的导入守卫(跨刷新存活,专防启动时云档/内存旧档把导入盖回)
  try {
    var __impRaw = localStorage.getItem('__pctImport');
    if (__impRaw) {
      var __imp = JSON.parse(__impRaw);
      if (__imp && __imp.until > Date.now() && __imp.save) { guard.importSave = __imp.save; guard.importUntil = __imp.until; }
      else localStorage.removeItem('__pctImport');
    }
  } catch(e){}
  // v1.0.43:恢复未过期的立即孵化守卫(同 __pctImport 样式跨刷新存活,防按钮自带的那次刷新把守卫冲掉)
  try {
    var __hnRaw = localStorage.getItem('__pctHatchNow');
    if (__hnRaw) {
      var __hnUntil = parseInt(__hnRaw, 10) || 0;
      if (__hnUntil > Date.now()) { guard.hatchNowUntil = __hnUntil; }
      else localStorage.removeItem('__pctHatchNow');
    }
  } catch(e){}
  function writeBack(src){
    return new Promise(function(resolve){
      try {
        if (src.kind==='local') { guard.bypass=true; try{ localStorage.setItem(src.key, JSON.stringify(src.data)); } finally { guard.bypass=false; } resolve(true); }
        else if (src.kind==='session') { sessionStorage.setItem(src.key, JSON.stringify(src.data)); resolve(true); }
        else if (src.kind==='idb') {
          var req = indexedDB.open(src.db);
          req.onsuccess = function(){
            var db = req.result;
            var tx = db.transaction(src.store,'readwrite'); var os = tx.objectStore(src.store);
            try { if (os.keyPath) os.put(src.data); else os.put(src.data, src.idbKey); } catch(e){}
            tx.oncomplete = function(){ db.close(); resolve(true); };
            tx.onerror = function(){ db.close(); resolve(false); };
          };
          req.onerror = function(){ resolve(false); };
        }
      } catch(e){ resolve(false); }
    });
  }

  // 守卫改值:扫描 -> 快照 -> fn改 -> diff出补丁 -> 装守卫 -> 写回 -> 刷新
  function guardedApply(fn, log, reload){
    return rescan().then(function(){
      var before = state.sources.map(function(s){ return clone(s.data); });
      var moneyPaths = state.sources.map(function(s, i){
        var f = findMoneyFieldIn(i); return f ? f.path.join('.') : null;
      });
      var touched = fn() || [];
      if (!touched.length) return false;
      var uniq = []; touched.forEach(function(i){ if(uniq.indexOf(i)<0) uniq.push(i); });
      uniq.forEach(function(i){
        var src = state.sources[i];
        if (src.kind!=='local') return;
        var diffs = []; diffLeaves(before[i], src.data, [], diffs);
        var patches = diffs.map(function(d){
          if (moneyPaths[i] && d.path.join('.')===moneyPaths[i]) {
            var b = getPath(before[i], d.path), a = getPath(src.data, d.path);
            if (typeof b==='number' && typeof a==='number') return { path: d.path, delta: a-b };
          }
          return { path: d.path, value: d.value };
        });
        if (patches.length) guard.byKey[src.key] = (guard.byKey[src.key]||[]).concat(patches);
      });
      installGuard();
      return Promise.all(uniq.map(function(i){ return writeBack(state.sources[i]); })).then(function(){
        log('已写回并开启守卫(游戏落盘覆盖不掉)，'+(reload?'正在刷新生效…':''));
        if (reload) setTimeout(function(){ location.reload(); }, 1000);
        return true;
      });
    });
  }

  // ---------- 特征识别 ----------
  function findMoneyFieldIn(srcIdx){
    var exact=null, loose=null;
    state.flat.forEach(function(f){
      if (f.sourceIdx!==srcIdx || f.key!=='money') return;
      var p = f.path.join('.');
      if (/stats|buffs|adv\.|earnSince|coinSince/.test(p)) return;
      if (f.path.length===1) exact = f;
      else if (!loose || f.value>loose.value) loose = f;
    });
    return exact || loose;
  }
  function findMoneyField(){
    var best=null;
    state.sources.forEach(function(s, i){ var f = findMoneyFieldIn(i); if (f && (!best || f.path.length<best.path.length)) best=f; });
    return best;
  }
  function findInventories(){
    var invs = [];
    state.sources.forEach(function(s, idx){
      (function rec(node, path){
        if (Array.isArray(node)) {
          var hit = node.filter(function(el){ return isObj(el) && ITEM_IDS.indexOf(String(el.id||el.itemId||el.key||''))>=0 && (typeof (el.count!=null?el.count:(el.qty!=null?el.qty:el.amount))==='number'); }).length;
          if (hit>=2) invs.push({ sourceIdx: idx, path: path, type:'array' });
          node.forEach(function(el,i){ rec(el, path.concat(i)); });
        } else if (isObj(node)) {
          var keys = Object.keys(node);
          var hit2 = keys.filter(function(k){ return ITEM_IDS.indexOf(k)>=0 && typeof node[k]==='number'; }).length;
          if (hit2>=2) invs.push({ sourceIdx: idx, path: path, type:'object' });
          keys.forEach(function(k){ rec(node[k], path.concat(k)); });
        }
      })(s.data, []);
    });
    return invs;
  }
  function findPokemonObjects(){
    // 只认主存档(有 mons 数组+dex 表)里【自己的】宝可梦:mons 全体 + 寄养的 pension.mons[].mon
    // 旧版全存档递归扫描会连 adv.battle.enemies(对手快照)、NPC/交易里的宝可梦一起命中,已废弃
    var list = [];
    state.sources.forEach(function(s, idx){
      if (!s.data || !Array.isArray(s.data.mons) || !isObj(s.data.dex)) return;
      s.data.mons.forEach(function(m, i){ if (isObj(m)) list.push({ sourceIdx: idx, path: ['mons', i] }); });
      if (s.data.pension && Array.isArray(s.data.pension.mons)) s.data.pension.mons.forEach(function(pm, i){ if (isObj(pm) && isObj(pm.mon)) list.push({ sourceIdx: idx, path: ['pension', 'mons', i, 'mon'] }); });
    });
    return list;
  }

  function dexDiagText(){
    var lines = [];
    state.sources.forEach(function(s, i){
      lines.push('SOURCE '+i+' ['+s.kind+'] key='+s.key);
      lines.push('  topKeys: '+Object.keys(s.data).join(', '));
    });
    var dexSrcs = findDexSources();
    lines.push('dex sources: '+(dexSrcs.length? dexSrcs.join(',') : 'none'));
    dexSrcs.forEach(function(idx){
      var dex = state.sources[idx].data.dex;
      var ids = Object.keys(dex).filter(function(k){return /^\d+$/.test(k);});
      lines.push('dex@source'+idx+': '+ids.length+' ids');
      [1,2,16,29,36,150,151,152,157,252,386,387,493,494,649,650,721].forEach(function(id){
        if (dex[id]!=null) lines.push('  dex.'+id+' = '+JSON.stringify(dex[id]));
      });
      [[1,151,'kanto'],[152,251,'johto'],[252,386,'hoenn'],[387,493,'sinnoh'],[494,649,'unova'],[650,721,'kalos']].forEach(function(r){
        var c = ids.filter(function(k){ var n=+k; return n>=r[0] && n<=r[1]; }).length;
        lines.push('  region '+r[2]+' '+r[0]+'-'+r[1]+': '+c+' 条');
      });
    });
    // v2:主存档(gachamon-save-v1)专项:各地区计数 + mons 结构 + stats/adv/road 子表
    var main = null;
    state.sources.forEach(function(s){ if (s.key === 'gachamon-save-v1') main = s.data; });
    if (main) {
      var RANGES = [[1,151,'kanto'],[152,251,'johto'],[252,386,'hoenn'],[387,493,'sinnoh'],[494,649,'unova'],[650,721,'kalos']];
      function countByRange(obj){
        if (!obj) return 'none';
        return RANGES.map(function(r){
          var n = 0;
          for (var id = r[0]; id <= r[1]; id++) if (obj[id] != null) n++;
          return r[2] + '=' + n;
        }).join(' ');
      }
      lines.push('MAIN gachamon-save-v1:');
      lines.push('  dex byRegion: ' + countByRange(main.dex));
      lines.push('  seen byRegion: ' + countByRange(main.seen));
      lines.push('  seenShiny byRegion: ' + countByRange(main.seenShiny));
      if (main.seenShiny) lines.push('  seenShiny ids: ' + Object.keys(main.seenShiny).join(','));
      if (Array.isArray(main.mons)) {
        var sp = {};
        main.mons.forEach(function(m){ if (m) { var sid = (m.species!=null? m.species : (m.dexId!=null? m.dexId : m.id)); if (sid!=null) sp[sid] = 1; } });
        lines.push('  mons total=' + main.mons.length + ' distinctSpecies=' + Object.keys(sp).length);
        lines.push('  mons[0] = ' + JSON.stringify(main.mons[0]).slice(0, 300));
      }
      ['stats','adv','road','travel'].forEach(function(k){
        var o = main[k];
        if (!isObj(o)) { lines.push('  ' + k + ': ' + typeof o); return; }
        lines.push('  ' + k + ' subKeys: ' + Object.keys(o).join(', '));
        Object.keys(o).forEach(function(sk){
          var sub = o[sk];
          if (isObj(sub)) {
            var nk = Object.keys(sub).filter(function(x){return /^\d+$/.test(x);}).length;
            if (nk >= 10) lines.push('    CANDIDATE ' + k + '.' + sk + ' numericKeys=' + nk + ' byRegion: ' + countByRange(sub));
          }
        });
      });
    }
    // 找其它"以编号为键"的表(图鉴页可能读的是另一张表)
    state.sources.forEach(function(s, idx){
      (function rec(node, path){
        if (Array.isArray(node)) { node.forEach(function(el,i){ rec(el, path.concat(i)); }); return; }
        if (isObj(node)) {
          var keys = Object.keys(node);
          var nk = keys.filter(function(k){return /^\d+$/.test(k);}).length;
          if (nk>=20 && path.join('.')!=='dex') {
            var firstKey = keys.filter(function(k){return /^\d+$/.test(k);})[0];
            lines.push('CANDIDATE source'+idx+' path='+path.join('.')+' numericKeys='+nk+' sample '+firstKey+' = '+JSON.stringify(node[firstKey]).slice(0,200));
          }
          if (path.length<4) keys.forEach(function(k){ rec(node[k], path.concat(k)); });
        }
      })(s.data, []);
    });
    return lines.join('\n');
  }

  // ---------- 动作 ----------
  function actAddMoney(amount, log){
    var f = findMoneyField();
    if (!f) { log('未找到金币字段 money，请到高级数值表搜索 money 手动改'); return []; }
    var src = state.sources[f.sourceIdx]; var cur = getPath(src.data, f.path);
    setPath(src.data, f.path, cur + amount);
    log('宝可梦币 '+cur+' → '+(cur+amount)+' (字段 '+f.path.join('.')+')');
    return [f.sourceIdx];
  }
  function actAddItem(itemId, amount, log){
    var invs = findInventories(); var touched = [];
    invs.forEach(function(inv){
      var src = state.sources[inv.sourceIdx]; var box = getPath(src.data, inv.path);
      if (inv.type==='object') { box[itemId] = (box[itemId]||0) + amount; touched.push(inv.sourceIdx); }
      else {
        var row = null;
        box.forEach(function(el){ if (String(el.id||el.itemId||el.key||'')===itemId) row = el; });
        if (row) { var ck = row.count!=null?'count':(row.qty!=null?'qty':'amount'); row[ck]=(row[ck]||0)+amount; }
        else box.push({ id:itemId, count:amount });
        touched.push(inv.sourceIdx);
      }
    });
    if (!touched.length) log('未找到背包结构，物品 '+itemId+' 未加入');
    else log('已加入 '+itemId+' ×'+amount+'（'+touched.length+' 处背包）');
    return touched;
  }
  // ---------- 数值上限(v1.0.36) ----------
  // 硬上限是游戏 bundle 写死的(等级 100=CONFIG.MAX_LEVEL、口味点数 25/项=TASTES.MAX、阶 5=RANK_MAX、孵化 240 分钟=HATCH_MIN),
  // 由游戏自己钳制,这里只标注;下面两项游戏没封顶,给的是经验线:超过执行前先警告+确认,决定权在用户。
  var LIMITS = {
    money: { soft: 10000000000, note: '金币在游戏代码里没有封顶。100 亿是经验线:是你自己改到过、没出事的观察值,不是安全承诺;云端存档校验在服务器侧,客户端看不到,超太多会不会被盯上没人能保证。' },
    item: { soft: 9999, note: '单种道具在游戏代码里没有封顶(addItem 直接相加)。9999 是按正常玩家量级(长期积累到千级)给的保守经验线,没有代码依据。' }
  };
  function overSoft(value, soft){ return typeof value === 'number' && isFinite(value) && typeof soft === 'number' && soft > 0 && value > soft; }
  function warnOverSoft(log, label, value, soft, note){
    if (!overSoft(value, soft)) return true;
    log('⚠ ' + label + ' 将达到 ' + value + ',超过经验线 ' + soft + '。' + (note || '') + ' ——继续与否由你决定');
    var ok = true;
    try { ok = confirm('⚠ ' + label + ' 将达到 ' + value + ',超过建议线 ' + soft + '\n' + (note || '') + '\n仍要继续吗?'); } catch(e){ ok = true; }
    if (!ok) log('已取消:' + label + ' 超过经验线,本次不改');
    return ok;
  }
  /*__LIMITS_END__*/
  /*__GEMS_START__*/
  // ---------- 属性宝石(v1.0.52) ----------
  // 宝石不在背包 items 里,存主存档 under.gems 扁平字典,键 "类型:阶"(bundle Underground 模块 gemType=split(':')[0]、
  // gemTier=+split(':')[1] 实证);类型 18 种按 a.TYPES 键序,阶 4 档(Ea 名表 commune/peu commune/rare/légendaire,
  // GEM_PRICE=[100,170,340,1000] 佐证)。游戏无持有量硬上限(赠礼入账的单次 ≤500 是赠礼校验、非持有上限)。
  // under 默认形状出自 Underground 访问器 K():缺失/非对象时游戏自建 {day:null,sent:0,used:{},slots:[]},
  // gems 按需懒建 {}——补齐只照此形状,只加 gems,under 已有字段(slots/shards/given 等)一律不碰。
  var GEM_TYPES = [
    ['normal','一般'],['fire','火'],['water','水'],['grass','草'],['electric','电'],['ice','冰'],
    ['fighting','格斗'],['poison','毒'],['ground','地面'],['flying','飞行'],['psychic','超能力'],['bug','虫'],
    ['rock','岩石'],['ghost','幽灵'],['dragon','龙'],['dark','恶'],['steel','钢'],['fairy','妖精']
  ];
  var GEM_TIERS = ['普通','少见','稀有','传说'];
  var GEM_ALL_KEYS = [];
  GEM_TYPES.forEach(function(t){ for (var ti = 0; ti < 4; ti++) GEM_ALL_KEYS.push(t[0] + ':' + ti); });
  // 至尊宝石(v1.0.58):游戏 v0.6.2(2026-12-09)把蛋白石(Opales)改名 Gemmes suprêmes,阶 4、键 "类型:4",
  // 只存在 9 种属性(更新日志原文 Psy/Combat/Dragon/Vol/Eau/Sol/Feu/Roche/Fée;=8 只至尊超级的属性并集,
  // Underground 的 lt() 把至尊超级 tierIndex 5 映射到阶 4)。其他属性的 :4 键载入时会被 rankBack 净化
  // 随机转换成这 9 种之一,所以只写这 9 种;中文界面仍叫蛋白石(bundle 无「至尊」字样,翻译滞后)。
  var SUPREME_TYPES = ['psychic','fighting','dragon','flying','water','ground','fire','rock','fairy'];
  var SUPREME_KEYS = SUPREME_TYPES.map(function(t){ return t + ':4'; });
  function gemZh(key){
    var p = String(key).split(':'); var zh = p[0];
    GEM_TYPES.forEach(function(x){ if (x[0] === p[0]) zh = x[1]; });
    var tier = (p[1] === '4') ? '至尊' : GEM_TIERS[parseInt(p[1], 10)];
    return zh + '·' + (tier || p[1]);
  }
  // 纯函数:给 data.under.gems 里的 keys 各加 amount,只动 gems;返回 per-key 叶补丁——守卫重放时 setPath
  // 只落宝石计数,under 其他字段与游戏期间新得的宝石不会被整表回滚(guardedApply 的 diff 做不到这点,见发布记录)。
  function addGemsOnData(data, keys, amount){
    var res = { patches: [], changes: [], createdUnder: false, createdGems: false };
    if (!isObj(data) || Array.isArray(data) || !Array.isArray(keys)) return res;
    var amt = Math.floor(+amount);
    if (!isFinite(amt) || amt <= 0) return res;
    var valid = {}; GEM_ALL_KEYS.forEach(function(k){ valid[k] = 1; }); SUPREME_KEYS.forEach(function(k){ valid[k] = 1; });
    var todo = [];
    keys.forEach(function(k){ if (valid[k] && todo.indexOf(k) < 0) todo.push(k); });
    if (!todo.length) return res;
    if (!isObj(data.under) || Array.isArray(data.under)) { data.under = { day: null, sent: 0, used: {}, slots: [] }; res.createdUnder = true; }
    if (!isObj(data.under.gems) || Array.isArray(data.under.gems)) { data.under.gems = {}; res.createdGems = true; }
    todo.forEach(function(k){
      var cur = +data.under.gems[k];
      if (!isFinite(cur) || cur < 0) cur = 0;
      var nv = cur + amt;
      data.under.gems[k] = nv;
      res.changes.push({ key: k, from: cur, to: nv });
      res.patches.push({ path: ['under', 'gems', k], value: nv });
    });
    return res;
  }
  /*__GEMS_END__*/
  /*__MEGA_START__*/
  // ---------- 超级石(v1.0.58) ----------
  // 存储定案(bundle Mega 模块实证):主存档 save.mega={g:{},s:{},…},g=普通超级石、s=异色超级石,
  // 键为石子 key(MEGA_GEMS 共 42 种,清单逐字抄 bundle),值 [ready, used](state=ready/used/null;
  // give=[ready+n,used],超级进化=[ready-1,used+1],退回反之)。载入净化链每次载入跑:
  // labOnce(喷火龙石去重)/releasedBack(used 超过自有超级数→退回 ready)/
  // oneEach(每种每侧 ready+used>1 把多余 ready 删掉,普通侧多余且异色未找到时转一颗异色)/rankBack。
  // 故语义为补齐:ready+used=0 才写 [1,0],已有(含已用掉 [0,1])一律不动——叠加刷数量会被 oneEach 削回。
  // mega 其他字段(seen/n/q/wait/au/r0 等游戏记账)一律不碰;seen 不动,新补的石子在收藏里显示 NEW 属正常。
  var MEGA_STONE_KEYS = ['venusaurite','charizardite-x','charizardite-y','blastoisinite','beedrillite','pidgeotite','alakazite','slowbronite','gengarite','kangaskhanite','pinsirite','gyaradosite','aerodactylite','ampharosite','steelixite','scizorite','heracronite','houndoominite','tyranitarite','sceptilite','blazikenite','swampertite','gardevoirite','sablenite','mawilite','aggronite','medichamite','manectite','sharpedonite','cameruptite','altarianite','banettite','absolite','glalitite','salamencite','metagrossite','lopunnite','garchompite','lucarionite','abomasite','galladite','audinite'];
  // 纯函数:把 data.mega 的一侧(g 普通/s 异色)42 种补齐到至少 1 颗,返回 per-key 叶补丁(守卫重放只落石子格)。
  function fillMegaStonesOnData(data, shiny){
    var res = { patches: [], changes: [], already: 0, createdMega: false };
    if (!isObj(data) || Array.isArray(data)) return res;
    if (!isObj(data.mega) || Array.isArray(data.mega)) { data.mega = { g: {}, s: {} }; res.createdMega = true; }
    var side = shiny ? 's' : 'g';
    if (!isObj(data.mega[side]) || Array.isArray(data.mega[side])) data.mega[side] = {};
    var box = data.mega[side];
    MEGA_STONE_KEYS.forEach(function(k){
      var e = box[k];
      var ready = 0, used = 0;
      if (Array.isArray(e)) {
        ready = Math.max(0, Math.floor(+e[0] || 0));
        used = Math.max(0, Math.floor(+e[1] || 0));
      }
      if (ready + used >= 1) { res.already++; return; }
      box[k] = [1, 0];
      res.changes.push({ key: k });
      res.patches.push({ path: ['mega', side, k], value: [1, 0] });
    });
    return res;
  }
  /*__MEGA_END__*/
  /*__CUBES_START__*/
  // ---------- 宝可方块一键添加(v1.0.55) ----------
  // 6 种方块都是普通 items 道具(v1.0.54 已进 KNOWN_ITEMS 末尾,可逐种添加);这里补宝石同款「一键全加」:
  // 点一次把 6 种合并成同一次 guardedApply 应用(一次 diff/写回/刷新),不是模拟点 6 次单加。
  var CUBE_ITEMS = [
    ['taste-spicy','辣味方块'],['taste-sour','酸味方块'],['taste-dry','干味方块'],
    ['taste-bitter','苦味方块'],['taste-sweet','甜味方块'],['mystery-candy','彩虹方块']
  ];
  var CUBE_IDS = CUBE_ITEMS.map(function(x){return x[0];});
  // 现有数量统计:与 [data-add] 单加 handler 的内联口径逐字同义(跨全部背包累加,object/array 两形都认)
  function itemCountNow(itemId){
    var cur = 0;
    try { findInventories().forEach(function(inv){ var box = getPath(state.sources[inv.sourceIdx].data, inv.path); if (!box) return; if (inv.type==='object') cur += (box[itemId]||0); else box.forEach(function(el){ if (String(el.id||el.itemId||el.key||'')===itemId) cur += (el.count!=null?el.count:(el.qty!=null?el.qty:(el.amount||0))); }); }); } catch(e){}
    return cur;
  }
  // 一次应用本体:在同一次 guardedApply 的改值函数里对 6 种各走一次 actAddItem(静音),合并 touched,只出一行汇总日志
  function actAddCubes(amount, log){
    var silent = function(){};
    var seen = {}, touched = [];
    CUBE_IDS.forEach(function(id){
      (actAddItem(id, amount, silent) || []).forEach(function(ix){ if (!seen[ix]) { seen[ix] = 1; touched.push(ix); } });
    });
    if (!touched.length) log('未找到背包结构，6 种方块未加入');
    else log('已加入全部 6 种方块（' + CUBE_ITEMS.map(function(x){ return x[1]; }).join('、') + '），每种 ×' + amount + '（' + touched.length + ' 处背包）');
    return touched;
  }
  // 超线逐种核算(与单加同口径):任一种 现有+新增 超经验线就先警告+确认,取消则整批不加
  function cubesWarnCheck(log, amt){
    for (var i = 0; i < CUBE_IDS.length; i++) {
      var id = CUBE_IDS[i];
      if (!warnOverSoft(log, '道具「' + id + '」数量', itemCountNow(id) + amt, LIMITS.item.soft, LIMITS.item.note)) return false;
    }
    return true;
  }
  /*__CUBES_END__*/
  // 只升出战队伍(v1.0.36):队伍由存档 team 数组(uid 名单)界定——bundle 实证游戏自己用 i.team.includes(mon.uid) 认队伍,
  // 精灵工厂 ss() 生成的每只都带 uid。mons 数组是全地区收藏的大杂烩(电脑里的、旧地区的都在里面),绝不能整表遍历。
  // 读不到 team 名单时返回 teamSize=0,由调用方取消,绝不退回全升。寄养 pension 不在队伍里,不升。
  function levelUpTeamOnData(data){
    var teamUids = {};
    if (isObj(data) && Array.isArray(data.team)) data.team.forEach(function(u){ if (typeof u === 'string' && u) teamUids[u] = 1; });
    var n = 0, patches = [];
    if (isObj(data) && Array.isArray(data.mons)) data.mons.forEach(function(m, i){
      if (isObj(m) && typeof m.uid === 'string' && teamUids[m.uid] && typeof m.level === 'number' && m.level !== 100) {
        m.level = 100; n++; patches.push({ path: ['mons', i, 'level'], value: 100 });
      }
    });
    return { n: n, patches: patches, teamSize: Object.keys(teamUids).length };
  }
  /*__LVTEAM_END__*/

  // 图鉴真实结构(实测):存档顶层 dex 对象,dex.<编号> = { caught:次数, firstAt:毫秒时间戳, regs:{<地区>:1}, n:1 }
  // 未捕获的编号没有条目。解锁 = 给缺失编号按同样格式新建条目。
  var REGIONS = [ [1,151,'kanto'], [152,251,'johto'], [252,386,'hoenn'], [387,493,'sinnoh'], [494,649,'unova'], [650,721,'kalos'] ];
  function regionOf(id){ for (var i=0;i<REGIONS.length;i++){ if (id>=REGIONS[i][0] && id<=REGIONS[i][1]) return REGIONS[i][2]; } return 'kanto'; }
  function findDexSources(){
    var out = [];
    state.sources.forEach(function(s, idx){
      var d = s.data && s.data.dex;
      if (isObj(d)) {
        var nk = Object.keys(d).filter(function(k){ return /^\d+$/.test(k) && isObj(d[k]) && typeof d[k].caught==='number'; }).length;
        if (nk>=5) out.push(idx);
      }
    });
    return out;
  }
  function actUnlockDex(maxId, log){
    var touched = []; var added = 0; var seenAdded = 0; var shinyAdded = 0;
    var dexSrcs = findDexSources();
    dexSrcs.forEach(function(idx){
      var data = state.sources[idx].data;
      var dex = data.dex; var now = Date.now();
      for (var id=1; id<=maxId; id++){
        if (!isObj(dex[id])) {
          var entry = { caught: 1, firstAt: now, regs: {}, n: 1 };
          entry.regs[regionOf(id)] = 1;
          dex[id] = entry; added++;
          if (touched.indexOf(idx)<0) touched.push(idx);
        }
        // 图鉴页还读 seen(已见过) 和 seenShiny(异色) 两张布尔表,一并补齐(格式与真值一致:seen[id]=true)
        if (isObj(data.seen) && data.seen[id] !== true) { data.seen[id] = true; seenAdded++; if (touched.indexOf(idx)<0) touched.push(idx); }
        if (isObj(data.seenShiny) && data.seenShiny[id] !== true) { data.seenShiny[id] = true; shinyAdded++; if (touched.indexOf(idx)<0) touched.push(idx); }
      }
    });
    log(added? ('图鉴已补齐 '+added+' 个编号(1-'+maxId+')') : (dexSrcs.length? 'dex 表本来就是齐的，没有缺失编号' : '未找到 dex 图鉴结构，解锁未生效'));
    if (seenAdded || shinyAdded) log('同时补齐 已见过(seen) '+seenAdded+' 条、异色(seenShiny) '+shinyAdded+' 条');
    log('提醒:图鉴页的地区捕获计数(如关都 94/151)另有一本账,补这三张表未必让它涨,以页面实际为准');
    return touched;
  }


  // ---------- 改回实际(v1.0.38,纯函数,可测) ----------
  // 进化链反推表(to->from):优先经进阶模块从页面 PC.EVOLUTIONS 现取(游戏运行时已过滤多边兽线),
  // 取不到用这张内嵌表兜底(自 bundle-now 的 EVOLUTIONS 字面表实测反推,354 条,含卡洛斯 35 条)。
  var EVO_FROM_FALLBACK = {2:1,3:2,5:4,6:5,8:7,9:8,11:10,12:11,14:13,15:14,17:16,18:17,20:19,22:21,24:23,25:172,26:25,28:27,30:29,31:30,33:32,34:33,35:173,36:35,38:37,39:174,40:39,42:41,44:43,45:44,47:46,49:48,51:50,53:52,55:54,57:56,59:58,61:60,62:61,64:63,65:64,67:66,68:67,70:69,71:70,73:72,75:74,76:75,78:77,80:79,82:81,85:84,87:86,89:88,91:90,93:92,94:93,97:96,99:98,101:100,103:102,105:104,106:236,107:236,110:109,112:111,113:440,117:116,119:118,121:120,122:439,124:238,125:239,126:240,130:129,134:133,135:133,136:133,139:138,141:140,143:446,148:147,149:148,153:152,154:153,156:155,157:156,159:158,160:159,162:161,164:163,166:165,168:167,169:42,171:170,176:175,178:177,180:179,181:180,182:44,183:298,184:183,185:438,186:61,188:187,189:188,192:191,195:194,196:133,197:133,199:79,202:360,205:204,208:95,210:209,212:123,217:216,219:218,221:220,224:223,226:458,229:228,230:117,232:231,233:137,237:236,242:113,247:246,248:247,253:252,254:253,256:255,257:256,259:258,260:259,262:261,264:263,266:265,267:266,268:265,269:268,271:270,272:271,274:273,275:274,277:276,279:278,281:280,282:281,284:283,286:285,288:287,289:288,291:290,292:290,294:293,295:294,297:296,301:300,305:304,306:305,308:307,310:309,315:406,317:316,319:318,321:320,323:322,326:325,329:328,330:329,332:331,334:333,340:339,342:341,344:343,346:345,348:347,350:349,354:353,356:355,358:433,362:361,364:363,365:364,367:366,368:366,372:371,373:372,375:374,376:375,388:387,389:388,391:390,392:391,394:393,395:394,397:396,398:397,400:399,402:401,404:403,405:404,407:315,409:408,411:410,413:412,414:412,416:415,419:418,421:420,423:422,424:190,426:425,428:427,429:200,430:198,432:431,435:434,437:436,444:443,445:444,448:447,450:449,452:451,454:453,457:456,460:459,461:215,462:82,463:108,464:112,465:114,466:125,467:126,468:176,469:193,470:133,471:133,472:207,473:221,475:281,476:299,477:356,478:361,496:495,497:496,499:498,500:499,502:501,503:502,505:504,507:506,508:507,510:509,512:511,514:513,516:515,518:517,520:519,521:520,523:522,525:524,526:525,528:527,530:529,533:532,534:533,536:535,537:536,541:540,542:541,544:543,545:544,547:546,549:548,552:551,553:552,555:554,558:557,560:559,563:562,565:564,567:566,569:568,571:570,573:572,575:574,576:575,578:577,579:578,581:580,583:582,584:583,586:585,589:588,591:590,593:592,596:595,598:597,600:599,601:600,603:602,604:603,606:605,608:607,609:608,611:610,612:611,614:613,617:616,620:619,623:622,625:624,628:627,630:629,634:633,635:634,637:636,651:650,652:651,654:653,655:654,657:656,658:657,660:659,662:661,663:662,665:664,666:665,668:667,670:669,671:670,673:672,675:674,678:677,680:679,681:680,683:682,685:684,687:686,689:688,691:690,693:692,695:694,697:696,699:698,700:133,705:704,706:705,709:708,711:710,713:712,715:714};
  // 多边兽线在游戏里被标 family:载入净化回填 seenShiny 时链走到 233/474 就停,不回填它们的源头
  var EVO_FAMILY_STOP = { 233: 1, 474: 1 };
  // 自有精灵口径与游戏 ownedMons() 一致:主收藏 mons + 寄养 pension.mons[].mon + 地下 under.slots[].mons
  function ownedSpeciesOf(data){
    var owned = {}, shiny = {}, normal = {}, shinySpecies = 0, total = 0;
    function eat(m){
      if (!isObj(m) || typeof m.id !== 'number') return;
      total++;
      owned[m.id] = 1;
      if (m.shiny) { if (!shiny[m.id]) { shiny[m.id] = 1; shinySpecies++; } }
      else if (!normal[m.id]) { normal[m.id] = 1; }
    }
    (Array.isArray(data.mons) ? data.mons : []).forEach(eat);
    if (isObj(data.pension) && Array.isArray(data.pension.mons)) data.pension.mons.forEach(function(pm){ if (pm) eat(pm.mon); });
    if (isObj(data.under) && Array.isArray(data.under.slots)) data.under.slots.forEach(function(sl){ if (sl && Array.isArray(sl.mons)) sl.mons.forEach(eat); });
    return { owned: owned, shiny: shiny, normal: normal, shinySpecies: shinySpecies, totalMons: total };
  }
  // seenShiny 的「实际值」:自有异色种 + 进化链源头(与游戏载入净化 U() 的回填口径逐项一致,故刷新不回弹)
  function actualSeenShinyOf(data, evoFrom){
    var info = ownedSpeciesOf(data);
    var out = {};
    Object.keys(info.shiny).forEach(function(k){ out[k] = 1; });
    Object.keys(info.shiny).forEach(function(k){
      var cur = +k, guardN = 0;
      while (guardN++ < 10) {
        var f = evoFrom ? evoFrom[cur] : null;
        if (f == null || EVO_FAMILY_STOP[cur]) break;
        out[f] = 1; cur = f;
      }
    });
    return out;
  }
  // 训练家卡:只把 seenShiny 重算为实际值;dex/seen/mons 一律不动
  function cleanCardOnData(data, evoFrom){
    if (!isObj(data) || !isObj(data.seenShiny) || !Array.isArray(data.mons)) return null;
    var before = Object.keys(data.seenShiny).length;
    var keep = actualSeenShinyOf(data, evoFrom);
    var changed = false;
    Object.keys(data.seenShiny).forEach(function(k){ if (!keep[k]) { delete data.seenShiny[k]; changed = true; } });
    Object.keys(keep).forEach(function(k){ if (data.seenShiny[k] !== true) { data.seenShiny[k] = true; changed = true; } });
    return { before: before, after: Object.keys(data.seenShiny).length, changed: changed, shinySpecies: ownedSpeciesOf(data).shinySpecies };
  }
  var REGION_CN = { kanto: '关都', johto: '城都', hoenn: '丰缘', sinnoh: '神奥', unova: '合众', kalos: '卡洛斯' };
  function regionCompleteWith(tab){
    var out = [];
    for (var i = 0; i < REGIONS.length; i++) {
      var ok = true;
      for (var id = REGIONS[i][0]; id <= REGIONS[i][1]; id++) { if (!tab[id]) { ok = false; break; } }
      if (ok) out.push(REGIONS[i][2]);
    }
    return out;
  }
  // 图鉴:dex/seen/seenShiny 只保留自有种;mons 本身不动。自有种缺 dex 条目按游戏原生捕获登记(Yn)格式补一条
  function cleanDexOnData(data, evoFrom){
    if (!isObj(data) || !isObj(data.dex) || !Array.isArray(data.mons)) return null;
    var info = ownedSpeciesOf(data);
    var dexBefore = Object.keys(data.dex).length;
    var seenBefore = isObj(data.seen) ? Object.keys(data.seen).length : 0;
    var ssBefore = isObj(data.seenShiny) ? Object.keys(data.seenShiny).length : 0;
    var completeBefore = regionCompleteWith(data.dex);
    var changed = false;
    Object.keys(data.dex).forEach(function(k){ if (!info.owned[k]) { delete data.dex[k]; changed = true; } });
    var now = Date.now();
    Object.keys(info.owned).forEach(function(k){
      if (!isObj(data.dex[k])) {
        var id = +k;
        var e = { caught: 1, firstAt: now, regs: {} };
        e.regs[regionOf(id)] = 1;
        if (info.shiny[k]) { e.shiny = 1; e.n = info.normal[k] ? 1 : 0; } else { e.n = 1; }
        data.dex[k] = e; changed = true;
      }
    });
    if (isObj(data.seen)) {
      Object.keys(data.seen).forEach(function(k){ if (!info.owned[k]) { delete data.seen[k]; changed = true; } });
      Object.keys(info.owned).forEach(function(k){ if (data.seen[k] !== true) { data.seen[k] = true; changed = true; } });
    }
    var ss = null;
    if (isObj(data.seenShiny)) { ss = cleanCardOnData(data, evoFrom); if (ss && ss.changed) changed = true; }
    var completeAfter = regionCompleteWith(data.dex);
    return {
      dexBefore: dexBefore, dexAfter: Object.keys(data.dex).length,
      seenBefore: seenBefore, seenAfter: isObj(data.seen) ? Object.keys(data.seen).length : 0,
      ssBefore: ssBefore, ssAfter: isObj(data.seenShiny) ? Object.keys(data.seenShiny).length : 0,
      changed: changed,
      regionsLost: completeBefore.filter(function(r){ return completeAfter.indexOf(r) < 0; }),
      regionsKept: completeAfter
    };
  }
  /*__DEXFIX_END__*/

  // ---------- 存档体检(v1.0.49,纯函数,可测;只读零写:不走守卫、不写 localStorage) ----------
  /*__AUDIT_START__*/
  // 游戏 fixedRoll 用的 Oo 哈希逐行复刻(bundle 写死盐;离线已与真 Oo 在 500+ 样本串上逐位对过)
  var PCT_OO_SALT = [24348, 41597, 15337, 49222];
  function pctOo(S){
    var Re = 1779033703 ^ (PCT_OO_SALT[0] << 16 | PCT_OO_SALT[1]);
    var Be = 3144134277 ^ (PCT_OO_SALT[2] << 16 | PCT_OO_SALT[3]);
    for (var Da = 0; Da < S.length; Da++){
      var wt = S.charCodeAt(Da);
      Re = Math.imul(Re ^ wt, 2654435761);
      Be = Math.imul(Be ^ wt, 1597334677);
    }
    Re = Math.imul(Re ^ (Re >>> 16), 2246822507) ^ Math.imul(Be ^ (Be >>> 13), 3266489909);
    Be = Math.imul(Be ^ (Be >>> 16), 2246822507) ^ Math.imul(Re ^ (Re >>> 13), 3266489909);
    return (4294967296 * (2097151 & Be) + (Re >>> 0)) / 9007199254740992;
  }
  function pctFixedRoll(data, seed, key, idx){
    var t = (isObj(data) && isObj(data.trainer)) ? data.trainer : {};
    var pre = (t.since == null ? '' : String(t.since)) + ':' + (t.id == null ? '' : String(t.id));
    return pctOo(pre + '|' + seed + '|' + key + '|' + (idx || 0));
  }
  // ctx: { now, cloudUserId, authUserId } —— 后两者由面板从 localStorage 读好传入,纯函数本身不碰存储
  function auditSaveOnData(data, ctx){
    ctx = ctx || {};
    var now = (typeof ctx.now === 'number' && isFinite(ctx.now)) ? ctx.now : Date.now();
    var items = [];
    function push(label, level, detail){ items.push({ label: label, level: level, detail: detail }); }
    function finish(){
      var danger = 0, warn = 0;
      items.forEach(function(it){ if (it.level === 'danger') danger++; else if (it.level === 'warn') warn++; });
      return { items: items, danger: danger, warn: warn };
    }
    if (!isObj(data) || !Array.isArray(data.mons)) { push('存档结构', 'danger', '主存档缺失或结构异常,体检中止'); return finish(); }
    // 自有精灵口径与游戏 ownedMons 一致:主收藏 + 寄养名单 + 地下槽位;蛋单列
    var owned = [], eggs = [];
    data.mons.forEach(function(m){ if (isObj(m)) owned.push(m); });
    if (isObj(data.pension)) {
      if (Array.isArray(data.pension.mons)) data.pension.mons.forEach(function(pm){ if (isObj(pm) && isObj(pm.mon)) owned.push(pm.mon); });
      if (Array.isArray(data.pension.eggs)) data.pension.eggs.forEach(function(e){ if (isObj(e)) eggs.push(e); });
    }
    if (isObj(data.under) && Array.isArray(data.under.slots)) data.under.slots.forEach(function(sl){ if (sl && Array.isArray(sl.mons)) sl.mons.forEach(function(m){ if (isObj(m)) owned.push(m); }); });
    function uidTag(m){ return String((m && m.uid) || '?').slice(0, 10); }
    var stats = isObj(data.stats) ? data.stats : {};
    // 1) hpMult 残留:游戏只给敌方战斗快照写 hpMult,自有名单出现即旧血池钉痕
    var hpHit = owned.filter(function(m){ return 'hpMult' in m; });
    push('hpMult 残留', hpHit.length ? 'danger' : 'ok', hpHit.length
      ? hpHit.length + ' 只自有精灵带 hpMult(游戏只给敌方快照写这个字段,自有名单出现=旧血池钉定痕迹;例:' + hpHit.slice(0, 3).map(uidTag).join(',') + ')。用战斗页「交换前清理血量」清'
      : '自有精灵无一带 hpMult');
    // 2) statMult 残留:载入净化会删它,文件里还在=未经游戏加载的外部写入
    var smHit = owned.filter(function(m){ return 'statMult' in m; });
    push('statMult 残留', smHit.length ? 'danger' : 'ok', smHit.length
      ? smHit.length + ' 只自有精灵带 statMult(游戏载入时会删掉它,文件里还在说明是绕过加载的外部写入;例:' + smHit.slice(0, 3).map(uidTag).join(',') + ')'
      : '自有精灵无一带 statMult');
    // 3) 越界数值:游戏自己的钳制/净化到不了的值
    var oob = [];
    owned.forEach(function(m){
      if (typeof m.level === 'number' && m.level > 100) oob.push('等级 ' + m.level + '(' + uidTag(m) + ')');
      if (typeof m.rank === 'number' && m.rank > 5) oob.push('阶 ' + m.rank + '>5(' + uidTag(m) + ')');
      if ('taste' in m) {
        if (!isObj(m.taste)) oob.push('taste 结构非法(' + uidTag(m) + ')');
        else {
          var mx = -1;
          (function rec(o){ if (typeof o === 'number') { if (o > mx) mx = o; } else if (isObj(o)) Object.keys(o).forEach(function(k){ rec(o[k]); }); })(m.taste);
          if (mx > 25) oob.push('口味点数 ' + mx + '>25(' + uidTag(m) + ')');
        }
      }
    });
    eggs.forEach(function(e){ if (typeof e.hatchAt === 'number' && typeof e.laidAt === 'number' && e.hatchAt > e.laidAt + 240 * 60000 + 1000) oob.push('蛋孵化时刻超 240 分钟上限(' + uidTag(e) + ')'); });
    push('越界数值', oob.length ? 'danger' : 'ok', oob.length
      ? oob.slice(0, 4).join(';') + (oob.length > 4 ? ' 等共 ' + oob.length + ' 处' : '') + '——都超出游戏硬顶(等级 100/口味 25/阶 5/孵化 240 分钟),游戏自己的钳制到不了,只可能是外部写入'
      : '等级/阶/口味点数/蛋孵化时刻都在游戏硬顶内');
    // 4) 蛋 shiny 预写字段:原版造蛋从不预写,外部盖章才有(便签自己的蛋闪率功能也会写)
    var esHit = eggs.filter(function(e){ return 'shiny' in e; });
    push('蛋 shiny 字段', esHit.length ? 'warn' : 'ok', esHit.length
      ? esHit.length + ' 颗蛋带 shiny 预写字段:原版造蛋从不预写,是外部盖章(便签的蛋闪率功能也写这个);这类蛋孵出的精灵会缺 ek 出身标记(见下一项)'
      : '蛋上无 shiny 预写字段');
    // 5) 孵化出身缺链:自然孵化必写 ek,egg=true 却没 ek 的是被盖章/生成的
    var noek = owned.filter(function(m){ return m.egg && !Number.isInteger(m.ek); });
    push('孵化出身缺链', noek.length ? 'warn' : 'ok', noek.length
      ? noek.length + ' 只标了孵化出身(egg)却没有种子序号(ek):自然孵化必写 ek,缺了的是被盖章蛋孵出或外部生成(例:' + noek.slice(0, 3).map(uidTag).join(',') + ')'
      : '孵化出身的精灵都带 ek 种子序号');
    // 6) 孵化异色复算:带 ek 的按种子公式逐只重算,本地孵化的应当全对得上
    var checked = 0, mism = [], mismSrv = [];
    owned.forEach(function(m){
      if (!Number.isInteger(m.ek)) return;
      checked++;
      var rate = (m.esp ? Math.max(+m.esp === 2 ? 1 / 16 : 0.1, 1 / 512) : 1 / 512) * (m.ebx ? 2 : 1);
      var pred = pctFixedRoll(data, 'egg', m.ek, 0) < rate;
      if (pred !== !!m.shiny) { if ('es' in m || 'esig' in m) mismSrv.push(m); else mism.push(m); }
    });
    push('孵化异色复算', mism.length ? 'danger' : (mismSrv.length ? 'warn' : 'ok'), checked
      ? '已按游戏种子公式复算 ' + checked + ' 只带 ek 的孵化精灵:' + (mism.length ? mism.length + ' 只对不上(出身被动过;例:' + mism.slice(0, 3).map(uidTag).join(',') + ')' : '本地孵化的全对得上') + (mismSrv.length ? ';另有 ' + mismSrv.length + ' 只服务器开蛋的与本地公式不一致(esig 验不了签,仅提示不判死)' : '')
      : '没有带 ek 的孵化精灵可复算');
    // 7) 闪光统计:自有异色数 vs 对战/孵化/号龄(经验线,不是游戏硬顶)
    var battles = +stats.battles || 0, hatched = +stats.hatched || 0;
    var shinyOwned = owned.filter(function(m){ return !!m.shiny; }).length;
    var trials = battles + hatched;
    var ageDays = (isObj(data.trainer) && typeof data.trainer.since === 'number') ? Math.max(0, (now - data.trainer.since) / 86400000) : null;
    var lvl7 = 'ok', d7 = '自有异色 ' + shinyOwned + ' 只 / 对战 ' + battles + ' 场 / 孵化 ' + hatched + ' 只' + (ageDays != null ? ' / 号龄 ' + ageDays.toFixed(1) + ' 天' : '') + ',量级与真人运气不冲突';
    if (shinyOwned >= 10 && trials === 0) { lvl7 = 'danger'; d7 = '一场没打、一颗没孵,却有 ' + shinyOwned + ' 只异色——统计上不可能'; }
    else if (shinyOwned >= 10 && trials > 0 && shinyOwned / trials > 0.25) { lvl7 = 'danger'; d7 = '自有异色 ' + shinyOwned + ' 只,对战+孵化共 ' + trials + ' 次——四分之一以上全是异色,真人统计上不可能(满闪+新号就是栽在这组比值上)'; }
    else if (shinyOwned >= 10 && ageDays != null && ageDays < 1) { lvl7 = 'danger'; d7 = '号龄不到 1 天已有 ' + shinyOwned + ' 只异色,统计上不可能'; }
    else if (shinyOwned > battles / 100 + hatched / 20 + 15) { lvl7 = 'warn'; d7 = '自有异色 ' + shinyOwned + ' 只,相对对战 ' + battles + ' / 孵化 ' + hatched + ' 偏多(按自然率留了很大富余仍超),留意别再涨太快'; }
    push('闪光统计', lvl7, d7);
    // 8) 金币/道具量级:游戏无硬顶,以下只是经验线
    var w8 = [];
    if (typeof data.money === 'number' && data.money > 10000000000) w8.push('金币 ' + data.money + ' 超经验线 100 亿');
    if (isObj(data.items)) Object.keys(data.items).forEach(function(k){ if (typeof data.items[k] === 'number' && data.items[k] > 9999) w8.push('道具 ' + k + ' ×' + data.items[k] + ' 超经验线 9999'); });
    push('金币/道具量级', w8.length ? 'warn' : 'ok', w8.length
      ? w8.slice(0, 4).join(';') + (w8.length > 4 ? ' 等' : '') + '——游戏本身没有硬顶,这是经验线,超了不等于非法,只是扎眼'
      : '金币与单种道具都在经验线内(100 亿 / 9999)');
    // 9) 图鉴虚增:按 v1.0.38 口径比 dex/seen/seenShiny 键数与真实收藏(放生也会留登记,只作可疑)
    var ownInfo = ownedSpeciesOf(data);
    var ownedN = Object.keys(ownInfo.owned).length;
    var dexKeys = isObj(data.dex) ? Object.keys(data.dex).length : 0;
    var seenKeys = isObj(data.seen) ? Object.keys(data.seen).length : 0;
    var ssKeys = isObj(data.seenShiny) ? Object.keys(data.seenShiny).length : 0;
    var actSS = Object.keys(actualSeenShinyOf(data, EVO_FROM_FALLBACK)).length;
    var w9 = [];
    if (dexKeys > ownedN) w9.push('dex 登记 ' + dexKeys + ' 种 > 现存收藏 ' + ownedN + ' 种(多 ' + (dexKeys - ownedN) + ')');
    if (seenKeys > ownedN) w9.push('seen ' + seenKeys + ' > 收藏 ' + ownedN + '(多 ' + (seenKeys - ownedN) + ')');
    if (ssKeys > actSS) w9.push('seenShiny ' + ssKeys + ' > 按真实异色重算 ' + actSS + '(多 ' + (ssKeys - actSS) + ')');
    push('图鉴虚增', w9.length ? 'warn' : 'ok', w9.length
      ? w9.join(';') + '——放生过的精灵也会留登记,差值本身不等于造假;若没放生过这么多,就是一键解锁的产物(图鉴页有「改回实际」)'
      : 'dex/seen/seenShiny 与真实收藏对得上');
    // 10) 计数器自洽:wildN、pension.laid、uid 重复与 uid 时间戳↔caughtAt 耦合
    var d10 = [], w10 = [];
    var seenUid = {}, dupUid = 0;
    owned.forEach(function(m){ if (typeof m.uid === 'string') { if (seenUid[m.uid]) dupUid++; seenUid[m.uid] = 1; } });
    if (dupUid) d10.push('uid 重复 ' + dupUid + ' 例(同一只精灵出现两次,复制/生成个体的破绽)');
    var timeBad = 0;
    owned.forEach(function(m){
      if (typeof m.uid !== 'string' || typeof m.caughtAt !== 'number' || m.uid.length < 12) return;
      if (!(m.caughtAt > 1577836800000 && m.caughtAt < now + 86400000)) return;
      var okTs = false;
      for (var suf = 4; suf <= 10 && !okTs; suf++) {
        var pre = m.uid.slice(0, m.uid.length - suf);
        if (!/^[0-9a-z]+$/.test(pre)) continue;
        var t = parseInt(pre, 36);
        if (isFinite(t) && t > 1577836800000 && Math.abs(t - m.caughtAt) <= 120000) okTs = true;
      }
      if (!okTs) timeBad++;
    });
    if (timeBad) w10.push(timeBad + ' 只精灵的 uid 时间戳前缀与 caughtAt 对不上(外部生成个体的典型破绽;启发式检查,个别误报可能)');
    if (typeof data.wildN === 'number' && data.wildN < 0) d10.push('wildN 为负数');
    if (!Number.isFinite(data.wildN)) w10.push('wildN 缺失/非数字(游戏会按对战数重建,仅提示)');
    var laid = isObj(data.pension) ? data.pension.laid : undefined;
    if (typeof laid === 'number' && typeof stats.hatched === 'number' && laid < stats.hatched) d10.push('下蛋计数 pension.laid(' + laid + ') < 已孵化数(' + stats.hatched + '),计数器自相矛盾');
    push('计数器自洽', d10.length ? 'danger' : (w10.length ? 'warn' : 'ok'), (d10.concat(w10).length ? d10.concat(w10).join(';') : 'wildN / 下蛋计数 / uid 无矛盾'));
    // 11) 外来档绑定态:本地云记录用户 vs 当前登录用户
    if (ctx.cloudUserId && ctx.authUserId) {
      if (String(ctx.cloudUserId) === String(ctx.authUserId)) push('外来档绑定态', 'ok', '本地云存档记录的用户与当前登录用户一致');
      else push('外来档绑定态', 'danger', '本地云存档记录的用户与当前登录的不是同一个人——这份档是外来档绑定态,同步上去有出事风险');
    } else if (ctx.cloudUserId || ctx.authUserId) {
      push('外来档绑定态', 'warn', '只读到一边的用户 id(云记录' + (ctx.cloudUserId ? '有' : '无') + ' / 登录' + (ctx.authUserId ? '有' : '无') + '),无法比对');
    } else {
      push('外来档绑定态', 'na', '没读到云存档记录与登录信息(未登录或没用过云存档),本地无从比对');
    }
    // 12) 便签残留字段:__pct* 深扫(蛋上的 __pct 盖章标记是已知一例)
    var pctPaths = [], pctCount = 0;
    (function rec(node, path, depth){
      if (depth > 6 || !isObj(node)) return;
      if (Array.isArray(node)) { for (var i = 0; i < node.length; i++) rec(node[i], path + '[' + i + ']', depth + 1); return; }
      Object.keys(node).forEach(function(k){
        if (k.indexOf('__pct') === 0) { pctCount++; if (pctPaths.length < 5) pctPaths.push(path + '.' + k); }
        else rec(node[k], path + '.' + k, depth + 1);
      });
    })(data, '存档', 0);
    push('工具残留字段', pctCount ? 'warn' : 'ok', pctCount
      ? '存档里有 ' + pctCount + ' 处 __pct* 字段(工具自己的写入痕迹):' + pctPaths.join(', ') + (pctCount > pctPaths.length ? ' 等' : '')
      : '存档里没有 __pct* 残留字段');
    // 服务器侧:本地原理上查不到,明示不省略
    push('服务器侧数据', 'na', '本地查不到、无从判断:①服务器登记的训练家身份与历史存档指纹序列 ②esig 签名真伪 ③世界墙/交易/好友的服务器侧记录 ④账号封禁状态(只能登录时看回调)——这四项体检覆盖不到');
    return finish();
  }
  /*__AUDIT_END__*/

  // ---------- 蛋闪预知(v1.0.51,纯函数,可测;只读零写:不走守卫、不写任何存储、不发命令) ----------
  /*__EGGPRED_START__*/
  // 概率口径与游戏 qn 逐项同构(bundle PENSION 配置):基础 SHINY_RATE=1/512;sp 真值时亲本率
  // (sp==2 → SHINY_PARENT_RATE=1/16,其他 → SHINY_PARENT_RATE_OLD=0.1)与基础取 max;bx → ×SHINY_BERRY_MULT=2。
  function eggShinyRateOf(sp, bx){
    var rate = 1 / 512;
    if (sp) rate = Math.max(+sp === 2 ? 1 / 16 : 0.1, rate);
    if (bx) rate *= 2;
    return rate;
  }
  function eggRateLabel(rate){
    var d = Math.round(1 / rate);
    return d >= 2 ? ('1/' + d) : String(rate);
  }
  // 分类与游戏孵化判定(Pn:so 优先 → shiny 字段 → 种子 roll)同序:
  // server=服务器已开蛋(so 为事实);stamped=带 shiny 字段的盖章蛋(跳过服务器开蛋,孵出闪缺 ek 出身链、不能交换);
  // predict=未开蛋按种子公式预测;legacy=无 k 老蛋按 uid 兜底 roll;wait=还在等待列表、没分配 k,不可预测。
  function predictEggsOnData(data){
    var out = { eggs: [], wait: [] };
    if (!isObj(data) || !isObj(data.pension)) return out;
    var eggs = Array.isArray(data.pension.eggs) ? data.pension.eggs : [];
    eggs.forEach(function(e, i){
      if (!isObj(e)) return;
      var row = { idx: i, id: e.id, uid: e.uid, k: Number.isInteger(e.k) ? e.k : null, cat: '', shiny: null, rate: null, rateLabel: '', roll: null, note: '' };
      if (Number.isInteger(e.so)) {
        row.cat = 'server'; row.shiny = e.so === 1;
        if ('shiny' in e) row.note = '另带 shiny 盖章字段,但孵化以服务器开蛋结果为准';
      } else if ('shiny' in e) {
        row.cat = 'stamped'; row.shiny = !!e.shiny;
      } else if (Number.isInteger(e.k)) {
        row.cat = 'predict'; row.rate = eggShinyRateOf(e.sp, e.bx); row.rateLabel = eggRateLabel(row.rate);
        row.roll = pctFixedRoll(data, 'egg', e.k, 0);
        row.shiny = row.roll < row.rate;
      } else {
        row.cat = 'legacy'; row.rate = eggShinyRateOf(e.sp, e.bx); row.rateLabel = eggRateLabel(row.rate);
        row.roll = pctOo(String(e.uid != null ? e.uid : e.laidAt));
        row.shiny = row.roll < row.rate;
      }
      out.eggs.push(row);
    });
    var wait = Array.isArray(data.pension.wait) ? data.pension.wait : [];
    wait.forEach(function(w, i){ if (isObj(w)) out.wait.push({ idx: i, id: w.id, uid: w.uid, cat: 'wait' }); });
    return out;
  }
  /*__EGGPRED_END__*/

  function findSaveTabSources(){
    var out = [];
    state.sources.forEach(function(s, idx){
      var d = s.data;
      if (isObj(d) && isObj(d.dex) && Array.isArray(d.mons)) out.push(idx);
    });
    return out;
  }
  function actCleanCard(evoFrom, log){
    var touched = [], agg = null;
    findSaveTabSources().forEach(function(idx){
      var r = cleanCardOnData(state.sources[idx].data, evoFrom);
      if (!r) return;
      if (!agg) agg = r;
      if (r.changed) touched.push(idx);
    });
    if (!agg) { log('没找到带 seenShiny 的存档,未改动'); return touched; }
    log('训练家卡「见过(异色)」:' + agg.before + ' → ' + agg.after + ' —— 按真实收藏重算(自有异色种 + 游戏自己会回填的进化链源头),多出来的都是当年一键解锁造的');
    log('「已捕获异色」' + agg.shinySpecies + ' 种是游戏按你真实拥有的异色精灵(收藏+寄养+地下,按种)当场算的,没有存档字段可改,它本来就是实际数,本按钮不动它;想让它变小只能放生异色精灵');
    if (!touched.length) log('seenShiny 已经是实际值,没有可清的,未改动');
    return touched;
  }
  function actCleanDex(evoFrom, log){
    var touched = [], agg = null;
    findSaveTabSources().forEach(function(idx){
      var r = cleanDexOnData(state.sources[idx].data, evoFrom);
      if (!r) return;
      if (!agg) agg = r;
      if (r.changed) touched.push(idx);
    });
    if (!agg) { log('没找到图鉴存档,未改动'); return touched; }
    log('图鉴:' + agg.dexBefore + ' / 721 → ' + agg.dexAfter + ' / 721(只剩你真实拥有的种);见过(seen):' + agg.seenBefore + ' → ' + agg.seenAfter + ';见过异色(seenShiny):' + agg.ssBefore + ' → ' + agg.ssAfter);
    if (agg.regionsLost.length) log('⚠ 代价:这些地区不再算「图鉴完成」,该地区异色 ×2 加成失效:' + agg.regionsLost.map(function(r){ return REGION_CN[r] || r; }).join('、') + '(你有闪率补丁,影响不大)');
    if (agg.regionsKept.length) log('仍保持图鉴完成的地区:' + agg.regionsKept.map(function(r){ return REGION_CN[r] || r; }).join('、') + '(自有种正好集齐)');
    log('联动提醒:训练家卡上的图鉴计数读的就是 dex 表,会跟着变成 ' + agg.dexAfter + ' / 721;卡上「见过(异色)」已在本按钮里一并改回实际,不用再点训练家卡那个按钮');
    if (!touched.length) log('图鉴已经是实际值,没有可清的,未改动');
    return touched;
  }

  // ---------- 备份 ----------
  function backup(){
    var dump = { local:{}, session:{}, note:'PokeCatch Trainer backup '+new Date().toISOString() };
    var i,k;
    for (i=0;i<localStorage.length;i++){ k=localStorage.key(i); dump.local[k]=localStorage.getItem(k); }
    for (i=0;i<sessionStorage.length;i++){ k=sessionStorage.key(i); dump.session[k]=sessionStorage.getItem(k); }
    var blob = new Blob([JSON.stringify(dump,null,2)],{type:'application/json'});
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'pokecatch-backup.json'; a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
  }
  function autoBackup(){
    try {
      var dump = {};
      for (var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k!=='__pcTrainer_autoBackup') dump[k]=localStorage.getItem(k); }
      guard.bypass = true;
      try { localStorage.setItem('__pcTrainer_autoBackup', JSON.stringify(dump)); } finally { guard.bypass = false; }
    } catch(e){}
  }
  function importBackupFile(file, log){
    if(!file){ return; }
    var rd = new FileReader();
    rd.onload = function(){
      try {
        var obj = JSON.parse(String(rd.result||''));
        var dump = (obj && obj.local && typeof obj.local==='object') ? obj.local : obj;
        var rawSave = dump && dump['gachamon-save-v1'];
        if(!rawSave){ log('导入失败:文件里没有存档(gachamon-save-v1)'); return; }
        var sv = JSON.parse(rawSave);
        if(!sv || !sv.trainer || !sv.mons){ log('导入失败:存档结构不对'); return; }
        var tname = (sv.trainer.name||'?') + '#' + (sv.trainer.tag||'?');
        var ok = window.confirm('将导入这份存档并覆盖当前存档:\n训练家 ' + tname + '\n宝可梦 ' + (sv.mons||[]).length + ' 只\n金币 ' + sv.money + '\n导入前会自动备份当前存档(设置页可恢复)。确定导入?');
        if(!ok){ log('已取消导入'); return; }
        // v1.0.42:原先这里调 ensureBackup()——它定义在面板 boot 闭包里,本函数在外层作用域根本看不见,
        // 每次导入都在确认框之后抛 ReferenceError 被 catch 成「导入失败:ensureBackup is not defined」,存档一个字都没写出去
        // (v1.0.39 起三版全栽在这行,用户日志截图定案)。改调同作用域的 autoBackup():把当前档整份快照进自动备份槽,设置页可恢复。
        autoBackup();
        sv.updatedAt = Date.now() + 2*60*60*1000;
        // v1.0.41:云端新旧判定先看 lastTick(bundle 概况函数 at=lastTick||updatedAt),只拨 updatedAt 压不过目标号刚玩过的云档,lastTick 一并拨到当前时刻
        sv.lastTick = Date.now();
        guard.importSave = JSON.parse(JSON.stringify(sv));
        guard.importUntil = Date.now() + 10*60*1000;
        guard.bypass = true;
        try {
          localStorage.setItem('__pctImport', JSON.stringify({ until: guard.importUntil, save: sv }));
          localStorage.setItem('gachamon-save-v1', JSON.stringify(sv));
        } finally { guard.bypass = false; }
        log('已导入 ' + tname + ' 的存档(10 分钟守卫防覆盖),正在刷新…');
        setTimeout(function(){ location.reload(); }, 150);
      } catch(e){ log('导入失败:' + e.message); }
    };
    rd.onerror = function(){ log('导入失败:文件读不到'); };
    rd.readAsText(file);
  }
  function restoreAutoBackup(log){
    try {
      var raw = localStorage.getItem('__pcTrainer_autoBackup'); if(!raw){ log('没有自动备份'); return; }
      var dump = JSON.parse(raw);
      guard.byKey = {};
      Object.keys(dump).forEach(function(k){ guard.bypass=true; try{ localStorage.setItem(k, dump[k]); } finally { guard.bypass=false; } });
      log('已恢复到第一次改值前的存档，正在刷新…'); setTimeout(function(){ location.reload(); }, 600);
    } catch(e){ log('恢复失败:'+e.message); }
  }

  /*__PANELDATA_START__*/
  // ---------- 清除面板数据(v1.0.57) ----------
  // 面板自己写入 localStorage 的键只有这 4 把(grep 源码 setItem 字面量定案):
  // __pctToggles 开关状态 / __pcTrainer_autoBackup 自动备份 / __pctImport 导入守卫标记 / __pctHatchNow 立即孵化守卫标记。
  // 其余 __pct* 全是 window 全局与 postMessage 字段,不落存储。游戏的键一律不碰。
  var PANEL_KEYS = ['__pctToggles', '__pcTrainer_autoBackup', '__pctImport', '__pctHatchNow'];
  function clearPanelData(log){
    var ok = window.confirm('清除面板数据?\n将删除:开关状态、自动备份、面板残留标记(导入/孵化守卫)。\n清除后不可恢复,面板回到默认状态。\n不影响游戏存档与账号登录。确定清除?');
    if (!ok) { log('已取消清除面板数据'); return false; }
    PANEL_KEYS.forEach(function(k){ try { localStorage.removeItem(k); } catch(e){} });
    // 内存守卫标记一并解除,防刷新前游戏落盘时守卫再把标记写回来;源码无 beforeunload 回写开关,刷新即默认状态
    guard.hatchNowUntil = 0; guard.importUntil = 0; guard.importSave = null; guard.byKey = {};
    log('面板数据已清除(开关状态/自动备份/残留标记),正在刷新…');
    setTimeout(function(){ location.reload(); }, 150);
    return true;
  }
  /*__PANELDATA_END__*/

  // ---------- 面板 UI ----------
  // v1.0.63 排版:控件列保底不换行、模式组整行等宽、说明小字成块放行高(用户报挤)
  var css = ''
  + '#pct{position:fixed;top:12px;right:12px;width:356px;max-width:calc(100vw - 16px);max-height:92vh;overflow:auto;z-index:2147483647;background:#141824;color:#e8ecf4;border:1px solid #2e3850;border-radius:14px;font:13px/1.55 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.55)}'
  + '#pctTab{position:fixed;right:0;top:110px;z-index:2147483647;background:#1b2436;color:#e8eefc;border:1px solid #31405e;border-right:none;border-radius:8px 0 0 8px;padding:12px 7px;font:12px/1.4 -apple-system,"Segoe UI","Microsoft YaHei",sans-serif;writing-mode:vertical-rl;letter-spacing:3px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.45);user-select:none;-webkit-user-select:none}'
  + '#pct *{box-sizing:border-box}#pct .hd{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #2e3850;touch-action:none}'
  + '#pctGhost{position:fixed;top:0;right:0;width:38px;height:38px;z-index:2147483647;background:rgba(255,255,255,.03);cursor:pointer}'
  + '#pct .hd>div:first-child{flex:1 1 auto;min-width:0}#pct .hd>div:last-child{display:flex;align-items:center;gap:6px;flex:none}'
  + '#pct .hd b{font-size:14px;letter-spacing:.5px}#pct .hd small{display:block;color:#8fa0bd;font-weight:400;font-size:11px;line-height:1.6;margin-top:2px}'
  + '#pct .run{color:#4ade80;font-size:11px;white-space:nowrap}#pct button{background:#232c42;color:#e8ecf4;border:1px solid #3a4767;border-radius:8px;padding:6px 11px;cursor:pointer;font-size:12px;line-height:1.25;white-space:nowrap}'
  + '#pct button:hover{background:#2d3854}#pct button.pri{background:#2563eb;border-color:#2563eb;color:#fff}'
  + '#pct .tabs{display:flex;gap:6px;padding:10px 12px 2px}#pct .tabs button{flex:1;padding:7px 0}#pct .tabs button.on{background:#2563eb;color:#fff;border-color:#2563eb}#pct button.on{background:#2563eb;color:#fff;border-color:#2563eb}'
  + '#pct .pg{display:none;padding:6px 14px 12px}#pct .pg.on{display:block}'
  + '#pct .row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:7px 12px;padding:11px 0;border-bottom:1px dashed #232b40}'
  + '#pct .row>span:first-child{flex:1 1 190px;min-width:0;font-weight:600;line-height:1.45}'
  + '#pct .row>*:last-child:not(:first-child){flex:none;margin-left:auto;display:flex;align-items:center;gap:6px;flex-wrap:nowrap}'
  + '#pct .row>.grp:last-child{flex:1 1 100%;margin-left:0;flex-wrap:wrap;gap:6px}'
  + '#pct .grp button{flex:1 1 0;min-width:50px;padding:7px 4px;text-align:center}'
  + '#pct .row small{display:block;margin-top:3px;font-size:11px;font-weight:400;line-height:1.65}'
  + '#pct #itemList .row,#pct #gemList .row{padding:7px 0;align-items:center}'
  + '#pct #itemList .row>span:first-child,#pct #gemList .row>span:first-child{font-weight:400;flex:1 1 auto}'
  + '#pct #itemList small,#pct #gemList small{display:inline;margin:0;font-size:10.5px}'
  + '#pct #gemList .mini{min-width:46px;padding:5px 0;text-align:center}'
  + '#pct #hookStat{display:block;margin-top:5px;padding:7px 9px;background:#0d1119;border:1px solid #232b40;border-radius:8px;font-size:10.5px;line-height:1.7;word-break:break-all}'
  + '#pct input[type=number],#pct input[type=text]{background:#0d1119;color:#e8ecf4;border:1px solid #3a4767;border-radius:7px;padding:6px 8px;width:110px;font-size:12.5px}'
  + '#pct input[type=number]{width:80px!important;text-align:right}'
  + '#pct input[type=text]{width:100%}#pct select{background:#0d1119!important;color:#e8eefc!important;border:1px solid #3a4767!important;border-radius:7px;padding:6px 6px!important;font-size:12px;max-width:100%}'
  + '#pct p{line-height:1.7}'
  + '#pct pre{line-height:1.6!important;padding:8px 9px!important}'
  + '#pct .log{background:#0d1119;border:1px solid #232b40;border-radius:9px;padding:9px 10px;height:108px;overflow:auto;font-size:11.5px;line-height:1.7;white-space:pre-wrap;margin-top:4px}'
  + '#pct .ft{padding:10px 14px;color:#8fa0bd;font-size:11px;border-top:1px solid #2e3850;display:flex;justify-content:space-between}'
  + '#pct .sw{position:relative;display:inline-block;vertical-align:middle;width:40px;height:22px;flex:none}#pct .sw input{opacity:0;width:100%;height:100%;position:absolute;margin:0;cursor:pointer}'
  + '#pct .sw i{position:absolute;inset:0;background:#3a4767;border-radius:22px;pointer-events:none}#pct .sw i:after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;background:#fff;border-radius:50%;transition:.15s}'
  + '#pct .sw input:checked + i{background:#22c55e}#pct .sw input:checked + i:after{left:21px}'
  + '#pct table{width:100%;border-collapse:collapse;font-size:11px}#pct td,#pct th{border-bottom:1px solid #232b40;padding:5px 4px;text-align:left;word-break:break-all}'
  + '#pct .mini{padding:3px 7px;font-size:11px}'
  + '@media (max-width:480px){#pct{top:8px;right:8px}}';


  function boot(){
  var itemRows = KNOWN_ITEMS.map(function(x){
    return '<div class="row" data-item="'+x[0]+'"><span>'+x[1]+' <small style="color:#8fa0bd">'+x[0]+'</small></span><button data-add="'+x[0]+'">+ 添加</button></div>';
  }).join('');
  var gemRows = GEM_TYPES.map(function(t){
    var btns = GEM_TIERS.map(function(tn, ti){ return '<button class="mini" data-gem="'+t[0]+':'+ti+'">'+tn+'</button>'; }).join(' ');
    return '<div class="row"><span>'+t[1]+' <small style="color:#8fa0bd">'+t[0]+'</small></span><span>'+btns+'</span></div>';
  }).join('');

  var html = ''
  + '<style>'+css+'</style>'
  + '<div class="hd" id="pctDrag" style="cursor:move"><div><b>便签</b><small>随手记 · 标题栏可拖动 · — 收起到右边缘 · 隐 全隐藏(截图看不见)</small></div><div><span class="run">● 运行中</span> <button id="pctHide">隐</button> <button id="pctMin">—</button></div></div>'
  + '<div id="pctBody">'
  + '<div class="tabs"><button data-tab="battle" class="on">战斗</button><button data-tab="res">资源</button><button data-tab="dex">图鉴</button><button data-tab="adv">进阶</button><button data-tab="set">设置</button></div>'

  + '<div class="pg on" id="pg-battle">'
  +   '<div class="row"><span>无敌(战斗不受伤害)<br><small style="color:#8fa0bd">加载前补丁掐住全游戏唯一的伤害结算点:自己的宝可梦受到的伤害直接归零(状态行看「无敌补丁:已打上」)。含免疫麻痹/烧伤/中毒等异常状态(麻痹/烧伤/中毒/睡眠/冰冻/混乱都挂不上,状态行看「状态免疫补丁:已打上」;已挂上的毒/烧伤害本来就走伤害结算点、同样归零)。不改存档、不钉血池——没有 hpMult、没有几十万血,交换不用清理。团战/世界Boss 是另一套引擎+服务器记账,不在此覆盖内</small></span><label class="sw"><input type="checkbox" id="tgHp"><i></i></label></div>'
  +   '<div class="row"><span>百分百捕获<br><small style="color:#8fa0bd" id="hookStat">页面钩子:检测中…</small><br><small style="color:#8fa0bd">已按游戏源码定位扔球判定:只砸扔球的4次摇晃判定,不碰伤害/遇敌;开启时可能略卡,建议×1速度;另有金果增益×1.5常驻兜底</small></span><label class="sw"><input type="checkbox" id="tgCap"><i></i></label></div>'
  +   '<div class="row"><span>闪率提升(可调)<br><small style="color:#8fa0bd">按右边百分比概率出闪(新版游戏野外异色改由固定种子决定,已改钩游戏的种子函数 Game.fixedRoll 按百分比判闪;物种/等级不受影响)。可设 1-100%(v1.0.58 起取消 v1.0.46 的 30% 硬顶)。<b>拉满 100% 只适合单机/游客档</b>:已有朋友在新号拉满刚玩就被封——满闪+新号统计上不可能,云端在线号拉满必封;异色记录还会进世界墙给其他玩家看。寄养屋的蛋有独立闪率,在资源页「蛋闪率」单独设</small></span><span><input type="number" id="amtShiny" value="10" min="1" max="100" style="width:56px">% <label class="sw"><input type="checkbox" id="tgShiny"><i></i></label></span></div>'
  +   '<div class="row"><span>战斗加速 ×10 / ×20 / ×50 / ×100(只改播放速度)<br><small style="color:#8fa0bd">只掐战斗动画的播放速度:加载前补丁把战斗模块唯一的 ie()=Adventure.speed() 改成「开着就按这里的倍率、关着走游戏原速」(状态行看「战斗加速补丁:已打上」)。倍率只存在便签设置里,存档里的速度值不动、还是游戏自己的 ×1/×3,云端看不到。只在单人野外战斗用;团战/传奇区/精英/世界Boss 是服务器计时的场合,务必先切回 ×1——高倍率在那种场合更扎眼。v1.0.61 起游戏自带的步进限速(约 9.6 步/秒)与捕获序列速度钳(最高 4 倍)一并按这里的倍率放开,×20 才是真 ×20。×50/×100 时动画基本跳过、只剩结果,先拿普通野外战斗试。点后立即生效(下一段动画起),默认 ×1(关)</small></span><span class="grp"><button id="btnSpeed1">×1</button> <button id="btnSpeed10">×10</button> <button id="btnSpeed20">×20</button> <button id="btnSpeed50">×50</button> <button id="btnSpeed100">×100</button></span></div>'
  +   '<div class="row"><span>时段强制(白天 / 夜晚)<br><small style="color:#8fa0bd">有些物种、神兽只在夜晚(或白天)的遇敌表里。加载前补丁掐住游戏唯一的时段判定(状态行看「时段补丁:已打上」):强制后遇敌立即按所选时段出表,界面顶部时段名/图标走游戏自己的 30 秒轮询、最迟 30 秒跟上。判定只读本地时钟、不写存档,强制值只存便签设置;天气另有下一行开关;洞窟/室内场景游戏按室内处理、与时段无关。默认跟随系统</small></span><span class="grp"><button id="btnPhaseAuto">跟随系统</button> <button id="btnPhaseDay">强制白天</button> <button id="btnPhaseNight">强制夜晚</button></span></div>'
  +   '<div class="row"><span>天气强制(全 10 种 + 晴天)<br><small style="color:#8fa0bd">天气是纯客户端的确定性生成(地点气候表 × 每小时时段槽哈希),不是服务器下发。加载前补丁掐住当前天气的唯一出口 WEATHER.current(遇敌条件、属性倍率、天气伤害全走它;状态行看「天气补丁:已打上」):枚举以游戏源码 CONFIG.WEATHER.TYPES 为准共 10 种,外加无天气的晴天;雨系代码里只有小雨(rain)与暴雨(storm)两档,没有独立的「大雨」,不编造。强制只改当前天气,未来时段的预报仍按系统生成;地点自带写死天气与室内无天气排在强制之前(与游戏自带覆盖同优先级)。不写存档,默认跟随系统</small></span><span class="grp"><button id="btnWxAuto">跟随系统</button> <button id="btnWxClear">晴天</button> <button id="btnWxSun">大晴天</button> <button id="btnWxRain">小雨</button> <button id="btnWxStorm">暴雨</button> <button id="btnWxSnow">雪天</button> <button id="btnWxBlizzard">暴风雪</button> <button id="btnWxSand">沙暴</button> <button id="btnWxAsh">火山灰</button> <button id="btnWxFog">雾</button> <button id="btnWxBreeze">微风</button> <button id="btnWxGale">大风</button></span></div>'
  +   '<div class="row"><span>季节强制(仅合众地区)<br><small style="color:#8fa0bd">游戏有季节系统但只在合众(Unova)地区启用:按日期每 3 天轮一季,季节键会进遇敌条件、并决定四季鹿/萌芽鹿的季节形态。加载前补丁掐住 DAYTIME.season()(状态行看「季节补丁:已打上」);其他地区游戏本身不读季节,强制无效果;季节结束日的显示仍按系统周期。不写存档,默认跟随系统</small></span><span class="grp"><button id="btnSnAuto">跟随系统</button> <button id="btnSnSpring">春</button> <button id="btnSnSummer">夏</button> <button id="btnSnAutumn">秋</button> <button id="btnSnWinter">冬</button></span></div>'
  +   '<div class="row"><span>月相强制(满月岛 / 新月岛)<br><small style="color:#8fa0bd">克雷色利亚的满月岛、达克莱伊的新月岛按月相开门:月相是纯客户端的日期推算(巴黎日期天数对 8 取模,第 0/1 天满月、4/5 天新月,8 天一轮),不是服务器下发。加载前补丁掐住游戏唯一的月相函数(专区开门判定与月相文案都走它;状态行看「月相补丁:已打上」):强制满月可立刻进满月岛,强制新月进新月岛,上弦/下弦是周期中间相位。专区其他开启条件照旧(克雷色利亚要神奥联盟打完,达克莱伊要先有克雷色利亚)。不写存档,默认跟随系统</small></span><span class="grp"><button id="btnMoonAuto">跟随系统</button> <button id="btnMoonFull">满月</button> <button id="btnMoonNew">新月</button> <button id="btnMoonWax">上弦</button> <button id="btnMoonWane">下弦</button></span></div>'
  +   '<div class="row"><span>指定遇怪(下一只野外)<br><small style="color:#8fa0bd">填图鉴编号点「指定下一只」:加载前补丁掐住普通野外遇敌唯一的池抽点(状态行看「指定遇怪补丁:已打上」),下一场普通野外遇敌就出这只,等级沿用池里抽到的等级。一次性:生效后自动解除,面板日志会报一行。漫游神兽/活动/传说专区/异象/剧情战不走这个池,不会被消费,指定保持待命。池外物种也能指定(游戏自己的幻兽/漫游也有本地点出池外种的合法记录);编号必须是图鉴里有的(1-721),不存在的编号游戏会出错,面板会拦。捕获记录与自然捕获同构;异色捕获会进云端世界墙广播,指定+闪率同开时注意</small></span><span><input type="number" id="amtForceId" min="1" max="721" placeholder="编号" style="width:64px"> <button id="btnForceWild">指定下一只</button> <button id="btnForceCancel">取消</button></span></div>'
  +   '<div class="row"><span>战斗经验倍率 + 直升100<br><small style="color:#8fa0bd">经验倍率走游戏自己的升级流——加载前补丁掐住主战斗引擎唯一的 gainXp 发放点(野外/训练师/道馆/联盟,状态行看「经验补丁:已打上」),把每场实发经验乘上倍率,升级/进化/章节上限都由游戏原生流程走,不直接改等级字段,存档不留非法值。倍率只存便签设置,点后立即生效,默认关(×1)。地下通道结算、吃糖、团战(服务器记账)不在此覆盖内。行末「直升100」(v1.0.47 应用户要求恢复 v1.0.45 的老按钮):一次性快速通道,只升出战队伍(team 名单内)、写回存档立即刷新,电脑里和其他地区的不动;与倍率互不影响,点了不改变倍率设置</small></span><span class="grp"><button id="btnXp1">关</button> <button id="btnXp8">×8</button> <button id="btnXp10">×10</button> <button id="btnXp20">×20</button> <button id="btnLv">直升100</button></span></div>'
  +   '<div class="row"><span>交换前清理血量<br><small style="color:#8fa0bd">一键关掉无限生命并清掉被钉过的 hpMult/hp,刷新后血量恢复正常满血,拿去交换/挂单看不出改过。必须在你玩的那个标签里点、且只留一个游戏标签(别的标签里无限生命开着会把全队重新钉上)。想恢复无限生命:重新打开上面开关并刷新一次</small></span><button id="btnCleanHp">执行清理</button></div>'
  + '</div>'

  + '<div class="pg" id="pg-res">'
  +   '<div class="row"><span>全部蛋立即孵化(寄养屋)<br><small style="color:#8fa0bd">把所有蛋的孵化时间直接改到现在,刷新后点蛋即可孵化;蛋的异色在下蛋时已定,不受影响。点时只能开一个游戏标签;刷新后若还在倒计时,再刷新一次(守卫已钉住落盘)</small></span><button id="btnHatchNow">执行</button></div>'
  +   '<div class="row"><span>新蛋孵化缩短<br><small style="color:#8fa0bd">开启后,新下的蛋按右边分钟数孵化(原版 240 分钟=4 小时,即游戏上限 HATCH_MIN);靠加载前补丁改下蛋那一行(状态行看「孵蛋补丁:已打上」),已存在的蛋用上面按钮</small></span><span><input type="number" id="amtHatch" value="5" min="1" max="240" style="width:56px"> 分钟 <label class="sw"><input type="checkbox" id="tgHatch"><i></i></label></span></div>'
  +   '<div class="row"><span>蛋闪率(独立于野外闪率)<br><small style="color:#8fa0bd">开启后,守卫在落盘时给每颗还没定性的蛋按右边概率预定异色(孵化时游戏先认蛋上的异色标记,所以有效);把概率调高后,之前在低概率下没中的蛋会按新概率补掷一次。可设 1-100%(v1.0.58 起与野外闪率同规取消 30% 硬顶)。<b>拉满只适合单机/游客档</b>:盖章蛋孵出的闪缺服务器出身链、不能交换,云端号批量出闪同样扎眼。已孵出的蛋不变</small></span><span><input type="number" id="amtEggPct" value="30" min="1" max="100" style="width:56px">% <label class="sw"><input type="checkbox" id="tgEggShiny"><i></i></label></span></div>'
  +   '<div class="row"><span>蛋闪预知(只读,不改任何数据)<br><small style="color:#8fa0bd">每颗蛋是闪还是不闪,下蛋那一刻就由游戏公式定死了(蛋的序号+你的训练家种子),开蛋时服务器复算同一套公式再签名。这里只是<b>提前把服务器会掷出的结果算给你看</b>:只孵「预测闪」的蛋,孵出的闪出身链完整(ek/签名齐全),满 24 小时就能交换。带 shiny 字段的<b>盖章蛋</b>不走服务器开蛋,孵出闪缺出身、不能交换,列表里会单独标出来。本功能纯读取:不写存档、不触发守卫、不发任何命令</small></span><button id="btnEggPred">预知</button></div>'
  +   '<div id="eggPredOut" style="font-size:11px;line-height:1.7"></div>'
  +   '<div class="row"><span>宝可梦币 ₽(字段 money)<br><small style="color:#8fa0bd">无游戏上限(代码里金币没封顶);经验线:总量别超 100 亿——那是你自改到过、没出事的观察值,不保证安全;超过会先弹确认再执行</small></span><span><input type="number" id="amtCoin" value="999999"> <button id="btnCoin">添加</button></span></div>'
  +   '<div class="row"><span>添加数量(物品)<br><small style="color:#8fa0bd">单种道具无游戏上限(addItem 没封顶);经验线 9999 个/种(精灵球、经验糖、果子、口味方块、宝石都算道具),超过会先弹确认</small></span><input type="number" id="amtItem" value="999"></div>'
  +   '<div style="margin:8px 0"><input type="text" id="itemSearch" placeholder="搜索物品(中文/英文id)…"></div>'
  +   '<div id="itemList">'+itemRows+'</div>'
  +   '<div class="row"><span>宝可方块(全 6 种)<br><small style="color:#8fa0bd">6 种方块(辣/酸/干/苦/甜口味方块 + 彩虹方块)都是背包 items 道具,逐种添加在上面列表里;这里一键给 6 种各加「添加数量(物品)」的量,合并成一次落盘,任一种超 9999 会先弹确认</small></span><button id="btnCubeAll">全部方块一键添加</button></div>'
  +   '<div class="row"><span>属性宝石(全 72 种)<br><small style="color:#8fa0bd">宝石不在背包 items 里,存在存档 under.gems,游戏无硬上限(升阶/合成按颗消费);数量按上面「添加数量(物品)」,点每行阶按钮给单个种类加,单种超 9999 会先弹确认</small></span><button id="btnGemAll">全部一键添加</button></div>'
  +   '<div id="gemList">'+gemRows+'</div>'
  +   '<div class="row"><span>至尊宝石(9 种)<br><small style="color:#8fa0bd">至尊超级(超梦/拉帝欧斯/原始盖欧卡等 8 只)升阶专用,原名蛋白石;游戏里只有超能力/格斗/龙/飞行/水/地面/火/岩石/妖精 9 种属性存在,其他属性没有至尊阶。数量按上面「添加数量(物品)」,单种超 9999 会先弹确认</small></span><button id="btnGemSupreme">一键至尊宝石</button></div>'
  +   '<div class="row"><span>超级石盒(42 种)<br><small style="color:#8fa0bd">一键把 42 种超级石补齐:缺的补 1 颗,已有的(含已用掉的)不动——游戏载入时会把每种多余的石子削回 1 颗,刷数量没用。普通超级石只能用于普通宝可梦,异色超级石只能用于异色宝可梦。<b>单机向</b>:云端号别点,石子来源服务器可审计</small></span><span class="grp"><button id="btnMegaStone">一键超级石(42 颗普通)</button> <button id="btnMegaStoneShiny">一键异色超级石(42 颗)</button></span></div>'
  + '</div>'

  + '<div class="pg" id="pg-dex">'
  +   '<div class="row"><span>一键解锁图鉴(关都 1-151)</span><button id="btnDex">一键解锁</button></div>'
  +   '<div class="row"><span>一键解锁全部地区(1-721)</span><button id="btnDexAll">一键解锁</button></div>'
  +   '<p style="color:#8fa0bd;font-size:11px">实测结构:dex.&lt;编号&gt;={caught,firstAt,regs,n}，解锁就是按原格式补齐缺失编号。先点下面「生成诊断」看各地区已有几条:之前实测 dex 表满 151 但图鉴页只认 85,补条目未必让图鉴页涨数,诊断为准。解锁前自动备份。</p>'
  +   '<div class="row"><span>图鉴结构诊断</span><button id="btnDexDiag">生成诊断</button></div>'
  +   '<pre id="dexDiagOut" style="white-space:pre-wrap;word-break:break-all;font-size:10px;background:#0d1119;border:1px solid #232b40;border-radius:8px;padding:6px;max-height:220px;overflow:auto"></pre>'
  +   '<div class="row"><span>训练家卡数字改回实际</span><button id="btnCardFix">改回实际</button></div>'
  +   '<p style="color:#8fa0bd;font-size:11px">只改训练家卡上「见过(异色)」那个数:按你真实拥有的异色精灵(收藏+寄养+地下)重算 seenShiny 表,一键解锁造的条目清掉,口径与游戏自己载入时的回填一致,刷新不回弹。「已捕获异色」是游戏按真实收藏当场算的、本来就是实际数,没有字段可改。不动图鉴,图鉴完成加成不受影响。改前自动备份。</p>'
  +   '<div class="row"><span>图鉴改回实际</span><button id="btnDexFix">改回实际</button></div>'
  +   '<p style="color:#e0a458;font-size:11px">dex/seen/seenShiny 只保留你真实拥有的种,没有收藏支撑的条目全清(精灵本身一只不动)。代价:没集齐的地区不再算「图鉴完成」,该地区异色 ×2 加成失效(你有闪率补丁,影响不大);训练家卡上的图鉴计数会跟着变。改前自动备份。</p>'
  + '</div>'

  + '<div class="pg" id="pg-set">'
  +   '<div class="row"><span>重新扫描存档</span><button id="btnScan">扫描</button></div>'
  +   '<div class="row"><span>重新加载游戏</span><button class="pri" id="btnSave">刷新页面</button></div>'
  +   '<div class="row"><span>导出备份(下载文件)</span><button id="btnBackup">导出</button></div>'
  +   '<div class="row"><span>恢复首次改值前的自动备份</span><button id="btnRestore">恢复</button></div>'
  +   '<div class="row"><span>清除面板数据<br><small style="color:#8fa0bd">删掉面板自己的数据:开关状态、自动备份、残留标记(导入/孵化守卫),清除后不可恢复、面板回到默认状态;不影响游戏存档与账号登录</small></span><button id="btnClearPanel">清除</button></div>'
  +   '<div class="row"><span>导入备份文件(覆盖当前存档)<br><small style="color:#8fa0bd">选导出的 pokecatch-backup.json;只导入存档本体,不动当前账号登录;导入前自动备份当前档</small></span><button id="btnImport">导入</button></div>'
  +   '<div class="row"><span>存档体检(只读,不改任何数据)<br><small style="color:#8fa0bd">逐项查 12 类本地风险标记:hpMult/statMult 残留、越界数值、蛋盖章字段、孵化出身缺链与异色种子复算、闪光统计、金币/道具经验线、图鉴虚增、计数器自洽、外来档绑定、便签残留字段。纯读取:不写存档、不触发守卫;服务器侧四项(登记身份/签名/墙与交易记录/封禁状态)本地查不到,会明示</small></span><button id="btnAudit">开始体检</button></div>'
  +   '<pre id="auditOut" style="white-space:pre-wrap;word-break:break-all;font-size:10px;background:#0d1119;border:1px solid #232b40;border-radius:8px;padding:6px;max-height:260px;overflow:auto"></pre>'
  +   '<input type="file" id="pctFile" accept=".json,application/json" style="display:none">'
  +   '<p style="color:#8fa0bd;font-size:11px">' + VERSION + ' 守卫模式:改值后游戏落盘也覆盖不掉，自动刷新生效。白屏已查明是双存档冲突+另一标签页死循环,不是图鉴条目搞的,所以图鉴解锁已重新开放(解锁前自动备份)。高级数值表:全部数字字段可直接改,但没有游戏的封顶保护——等级硬上限 100(填超会被钳回),金币/道具超经验线(100 亿/9999)会先弹确认。</p>'
  +   '<div style="margin:6px 0"><input type="text" id="flatSearch" placeholder="搜索字段名，如 money / exp / hp…"></div>'
  +   '<div style="max-height:260px;overflow:auto"><table id="flatTable"><thead><tr><th>字段</th><th>当前值</th><th>改成</th><th></th></tr></thead><tbody></tbody></table></div>'
  + '</div>'

  + '<div class="pg" id="pg-adv">'
  +   '<div class="row"><span>游戏模块<br><small style="color:#8fa0bd" id="advModStat">检测中…</small></span><span>彩虹方块 <b id="advMystery">-</b> 颗</span></div>'
  +   '<p style="color:#8fa0bd;font-size:11px;margin:2px 0 6px">—— 升阶 —— 全程调游戏自己的升阶接口,不改存档文件:满 Lv.100 + 背包有同属性同阶宝石(要当前阶+1 颗)才升,升完阶+1、等级回到 5、经验清零,最高 5 阶。宝石不够只会跳过并写日志。</p>'
  +   '<div class="row"><span>升阶范围</span><select id="advRankScope" style="background:#0d1119;color:#e8eefc;border:1px solid #232b40;border-radius:6px;padding:2px 4px"><option value="team">当前队伍</option><option value="all">全部精灵</option></select></div>'
  +   '<div class="row"><span>自动补级到 100(吃自己的糖)<br><small style="color:#8fa0bd">开着才补:没满级的先吃经验糖升到 100 再升阶;关着未满级直接跳过。这是吃你背包里的糖正规升级,和战斗页的经验倍率是两条路(那个是改战斗实发经验)</small></span><label class="sw"><input type="checkbox" id="advAutoLevel"><i></i></label></div>'
  +   '<div class="row"><span>补级用糖</span><select id="advCandy" style="background:#0d1119;color:#e8eefc;border:1px solid #232b40;border-radius:6px;padding:2px 4px"><option value="auto">自动选糖(90级+优先神奇糖果)</option><option value="rare-candy">只用神奇糖果</option><option value="exp-candy-big">只用特大经验糖</option><option value="exp-candy-xl">只用大经验糖</option><option value="exp-candy-m">只用中经验糖</option><option value="exp-candy-s">只用小经验糖</option></select></div>'
  +   '<div class="row"><span>连续升到最高阶<br><small style="color:#8fa0bd">升完一阶接着升(配合自动补级会自己吃糖回到 100 再升),直到满 5 阶或宝石不够</small></span><label class="sw"><input type="checkbox" id="advContinuous"><i></i></label></div>'
  +   '<div class="row"><span>升阶</span><span class="grp"><button id="btnRankPrev">预览</button> <button class="pri" id="btnRankRun">开始升阶</button> <button id="btnAdvStop1">停止</button></span></div>'
  +   '<p style="color:#8fa0bd;font-size:11px;margin:8px 0 6px">—— 刷口味 —— 喂口味方块养「口味点数」(每颗 +1 点,满 25 点),属性按百分比加成:第 1 点约 +1.3%、越往后加得越少、25 点封顶 +20%,乘完再取整显示——低等级的精灵单颗涨不到 1 点,数字要多喂几颗才动,不是没生效。喂一种口味会衰减另一种已养成的口味(加成总额有上限),下降项那项固定 −20%。顺带定性格。下降口味正好撞上要刷的那项时喂不进去,会用彩虹方块重抽下降项。</p>'
  +   '<div class="row"><span>口味范围</span><select id="advTasteScope" style="background:#0d1119;color:#e8eefc;border:1px solid #232b40;border-radius:6px;padding:2px 4px"><option value="team">当前队伍</option><option value="all">全部精灵</option></select></div>'
  +   '<div class="row"><span>刷哪种口味</span><select id="advTasteStat" style="background:#0d1119;color:#e8eefc;border:1px solid #232b40;border-radius:6px;padding:2px 4px"><option value="atk">攻击(辣)</option><option value="def">防御(酸)</option><option value="spa">特攻(干)</option><option value="spd">特防(苦)</option><option value="spe">速度(甜)</option></select></div>'
  +   '<div class="row"><span>目标性格(可选)<br><small style="color:#8fa0bd">选了性格就按性格刷:口味自动跟随性格的上升项;不选就按上面口味刷</small></span><select id="advNature" style="background:#0d1119;color:#e8eefc;border:1px solid #232b40;border-radius:6px;padding:2px 4px"><option value="">不指定(按口味刷)</option></select></div>'
  +   '<div class="row"><span>每只最多喂<br><small style="color:#8fa0bd">游戏上限:每项口味点数最多 25 点(TASTES.MAX),喂满那项就不再涨;这里填的是每只总颗数上限</small></span><span><input type="number" id="advTasteCap" value="30" min="1" max="200" style="width:56px"> 颗</span></div>'
  +   '<div class="row"><span>自动解锁口味<br><small style="color:#8fa0bd">还没定口味的精灵先用 1 颗彩虹方块解锁(合众商店 150 一颗)</small></span><label class="sw"><input type="checkbox" id="advUnlock" checked><i></i></label></div>'
  +   '<div class="row"><span>达到目标性格就停</span><label class="sw"><input type="checkbox" id="advHitStop" checked><i></i></label></div>'
  +   '<div class="row"><span>下降项重抽上限(彩虹方块)<br><small style="color:#8fa0bd">每重抽 1 次耗 1 颗彩虹方块,实际次数受库存限制;游戏本身无硬上限</small></span><span><input type="number" id="advReroll" value="3" min="0" max="9" style="width:56px"> 次</span></div>'
  +   '<div class="row"><span>刷口味</span><span class="grp"><button class="pri" id="btnTasteRun">开始刷口味</button> <button id="btnAdvStop2">停止</button></span></div>'
  +   '<p style="color:#8fa0bd;font-size:11px">说明:进阶功能不强制离线,云同步照常;升阶/口味的结果会跟着游戏自己的存档走。在线交易/团战拿改过的号用的风险,和其它功能一样自己把握。任务跑起来后日志在下方实时滚动,同一时间只能跑一个。</p>'
  + '</div>'

  + '<div style="padding:0 12px 10px"><div class="log" id="pctLog"></div></div>'
  + '</div>'
  + '<div class="ft"><span>便签</span><span>v' + VERSION + '</span></div>';

  var oldPanel = document.getElementById('pct'); if (oldPanel) oldPanel.remove();
  var root = document.createElement('div'); root.id='pct'; root.innerHTML = html;
  document.body.appendChild(root);
  // 向右最小化的小标签(v1.0.30):面板收起后贴在屏幕右边缘,点它恢复面板
  var oldTab = document.getElementById('pctTab'); if (oldTab) oldTab.remove();
  var miniTab = document.createElement('div'); miniTab.id='pctTab'; miniTab.textContent='◀ 便签'; miniTab.style.display='none';
  document.body.appendChild(miniTab);
  miniTab.addEventListener('click', function(){ miniTab.style.display='none'; root.style.display='block'; });
  // 截图隐藏(v1.0.31):全隐藏后只在屏幕右上角留一块几乎透明的热区,点它恢复面板
  var oldGhost = document.getElementById('pctGhost'); if (oldGhost) oldGhost.remove();
  var ghost = document.createElement('div'); ghost.id='pctGhost'; ghost.style.display='none';
  document.body.appendChild(ghost);
  ghost.addEventListener('click', function(){ ghost.style.display='none'; root.style.display='block'; });
  // 拖动:按住标题栏移动面板(点最小化按钮不触发)
  (function(){
    var hd = root.querySelector('#pctDrag'); if (!hd) return;
    var sx=0, sy=0, ox=0, oy=0, dragging=false;
    hd.addEventListener('pointerdown', function(e){
      if (e.target && (e.target.id === 'pctMin' || e.target.id === 'pctHide')) return;
      var r = root.getBoundingClientRect();
      root.style.left = r.left+'px'; root.style.top = r.top+'px'; root.style.right = 'auto';
      sx=e.clientX; sy=e.clientY; ox=r.left; oy=r.top; dragging=true;
      try { hd.setPointerCapture(e.pointerId); } catch(err){}
      e.preventDefault();
    });
    hd.addEventListener('pointermove', function(e){
      if (!dragging) return;
      var nx = Math.max(0, Math.min(window.innerWidth-60, ox + e.clientX - sx));
      var ny = Math.max(0, Math.min(window.innerHeight-40, oy + e.clientY - sy));
      root.style.left = nx+'px'; root.style.top = ny+'px';
    });
    hd.addEventListener('pointerup', function(){ dragging=false; });
    hd.addEventListener('pointercancel', function(){ dragging=false; });
  })();
  var $ = function(id){ return root.querySelector('#'+id); };
  var logEl = $('pctLog');
  function log(msg){ var t=new Date(); logEl.textContent += '['+t.toTimeString().slice(0,8)+'] '+msg+'\n'; logEl.scrollTop = logEl.scrollHeight; }
  var backedUp = false;
  function ensureBackup(){ if(!backedUp){ autoBackup(); backedUp=true; log('已自动备份改值前的存档(设置页可恢复)'); } }

  root.querySelectorAll('[data-tab]').forEach(function(b){
    b.addEventListener('click', function(){
      root.querySelectorAll('[data-tab]').forEach(function(x){x.classList.remove('on');});
      root.querySelectorAll('.pg').forEach(function(x){x.classList.remove('on');});
      b.classList.add('on'); $('pg-'+b.getAttribute('data-tab')).classList.add('on');
    });
  });
  $('pctMin').addEventListener('click', function(){
    // v1.0.30:整块面板向右收起,只在屏幕右边缘留一个小标签;点标签恢复(位置沿用面板当前高度)
    var r = root.getBoundingClientRect();
    miniTab.style.top = Math.max(0, Math.min(window.innerHeight-90, r.top)) + 'px';
    root.style.display = 'none'; miniTab.style.display = 'block';
  });
  $('pctHide').addEventListener('click', function(){
    // v1.0.31 截图隐藏:面板与小标签全隐藏,只留右上角几乎透明的热区,点热区恢复
    root.style.display = 'none'; miniTab.style.display = 'none'; ghost.style.display = 'block';
  });

  function renderFlat(filter){
    var tb = root.querySelector('#flatTable tbody'); tb.innerHTML='';
    var n=0;
    state.flat.forEach(function(f){
      var p = f.path.join('.');
      if (filter && p.toLowerCase().indexOf(filter.toLowerCase())<0) return;
      if (++n>300) return;
      var tr=document.createElement('tr');
      var td1=document.createElement('td'); td1.textContent=p;
      var td2=document.createElement('td'); td2.textContent=f.value;
      var td3=document.createElement('td'); var inp=document.createElement('input'); inp.type='number'; inp.style.width='84px'; td3.appendChild(inp);
      var td4=document.createElement('td'); var btn=document.createElement('button'); btn.className='mini'; btn.textContent='改';
      (function(srcKey, path, input){
        btn.addEventListener('click', function(){
          var v = parseFloat(input.value); if (isNaN(v)) { log('先填数字'); return; }
          // v1.0.36:手动改值没有游戏的封顶保护,敏感字段先警告(level 是硬上限 100;money/items 超经验线走确认)
          var last = String(path[path.length-1]);
          if (last === 'level' && v > 100) {
            log('⚠ 等级游戏硬上限是 100(MAX_LEVEL),你填了 ' + v + ':游戏会钳回 100 或出异常');
            var okL = true; try { okL = confirm('等级硬上限是 100,你填了 ' + v + '。游戏大概率钳回 100,也可能出异常。仍要改吗?'); } catch(e){ okL = true; }
            if (!okL) { log('已取消:等级超过硬上限'); return; }
          }
          if (last === 'money' && !warnOverSoft(log, '金币(money)', v, LIMITS.money.soft, LIMITS.money.note)) return;
          if (path.indexOf('items') >= 0 && !warnOverSoft(log, '道具数量(' + path.join('.') + ')', v, LIMITS.item.soft, LIMITS.item.note)) return;
          ensureBackup();
          guardedApply(function(){
            for (var i=0;i<state.sources.length;i++){
              if (state.sources[i].key===srcKey) { setPath(state.sources[i].data, path, v); log('已改 '+path.join('.')+' = '+v); return [i]; }
            }
            log('没找到原字段，请重新扫描'); return [];
          }, log, true);
        });
      })(state.sources[f.sourceIdx].key, f.path.slice(), inp);
      td4.appendChild(btn);
      tr.appendChild(td1); tr.appendChild(td2); tr.appendChild(td3); tr.appendChild(td4);
      tb.appendChild(tr);
    });
    if (!state.flat.length) tb.innerHTML='<tr><td colspan="4">还没扫描到存档，先点「扫描」</td></tr>';
  }
  $('flatSearch').addEventListener('input', function(){ renderFlat(this.value); });

  function doScan(){
    log('扫描中…');
    rescan().then(function(n){
      log('扫描完成:找到 '+n+' 份可解析存档，共 '+state.flat.length+' 个数字字段');
      var m = findMoneyField();
      if (m) log('金币字段: '+m.path.join('.')+' = '+m.value+' (存档快照，略低于界面实时值属正常)');
      else log('金币字段 money 未找到');
      var invs = findInventories(); log('背包结构: '+(invs.length? invs.length+' 处':'未识别到'));
      var mons = findPokemonObjects(); log('宝可梦数据: '+(mons.length? mons.length+' 只':'未找到'));
      renderFlat($('flatSearch').value);
    });
  }
  $('btnScan').addEventListener('click', doScan);

  // 无敌开关(v1.0.29 取代旧血池×999):状态经 postMessage 交给页面钩子,加载前补丁在伤害结算点按 __pctInv 门控;不碰存档。
  // 旧 guard.hp 钉血就此停用(保持 false),已钉的印记用「交换前清理血量」清。
  $('tgHp').addEventListener('change', function(){
    state.toggles.inv=this.checked; state.toggles.hp=false; guard.hp=false;
    sendRandomState();
    if (this.checked) { ensureBackup(); log('无敌 开:自己的宝可梦在战斗中不受伤害(伤害结算点已掐,看状态行「无敌补丁:已打上」);存档不留痕。若补丁未打上,刷新一次页面'); }
    else log('无敌 关');
    saveToggles();
  });
  function updateRandomHook(){
    state.shinyPct = clampPct(state.shinyPct, 10);
    sendRandomState(); // 钩子在页面本体里,面板只发状态
  }
  $('tgCap').addEventListener('change', function(){
    state.toggles.capture=this.checked; guard.buffCap=this.checked; installGuard(); updateRandomHook();
    if (this.checked) { ensureBackup(); log('百分百捕获 开:只拦截扔球函数 pt 的判定(源码定位),伤害/遇敌不受影响;金果增益×1.5已常驻'); }
    else log('百分百捕获 关');
    saveToggles();
  });
  $('tgShiny').addEventListener('change', function(){
    state.shinyPct = clampPct($('amtShiny').value, 10); $('amtShiny').value = state.shinyPct;
    state.toggles.shiny=this.checked; guard.buffShiny=this.checked; installGuard(); updateRandomHook();
    if (this.checked) { ensureBackup(); log('闪率提升 开:约 '+state.shinyPct+'% 的遇敌出闪(种子钩子 Game.fixedRoll 按百分比判闪;星星果增益常驻打底);寄养屋的蛋同步按此概率出闪'); }
    else log('闪率提升 关');
    saveToggles();
  });
  $('amtShiny').addEventListener('change', function(){
    state.shinyPct = clampPct(this.value, 10); this.value = state.shinyPct;
    if (state.toggles.shiny) { updateRandomHook(); log('闪率改为 '+state.shinyPct+'%'); }
    saveToggles();
  });
  // v1.0.60 模式按钮选中态:六组多选一按钮(战斗加速/经验倍率/时段/天气/季节/月相)此前无选中态,
  // setter 只改 state+打日志、按钮外观不变——用户 2026-12-15 报游客模式战斗加速好像没用,截图定案
  // 十三处补丁全「已打上」但看不出加速当前哪一档。markModeBtns 按 state 当前值给每组恰一个按钮加
  // .on 高亮(配色沿用页签 .on 的 #2563eb),setter 切换后与 __pctToggles 恢复后各调一次。
  // 只改显示层:state 语义、postMessage、补丁、存档写路径一律不动。
  var MODE_BTNS = [
    ['speedMult', [['btnSpeed1', 0], ['btnSpeed10', 10], ['btnSpeed20', 20], ['btnSpeed50', 50], ['btnSpeed100', 100]]],
    ['xpMult', [['btnXp1', 0], ['btnXp8', 8], ['btnXp10', 10], ['btnXp20', 20]]],
    ['phaseMode', [['btnPhaseAuto', ''], ['btnPhaseDay', 'day'], ['btnPhaseNight', 'night']]],
    ['wxMode', [['btnWxAuto', ''], ['btnWxClear', 'clear'], ['btnWxSun', 'sun'], ['btnWxRain', 'rain'], ['btnWxStorm', 'storm'], ['btnWxSnow', 'snow'], ['btnWxBlizzard', 'blizzard'], ['btnWxSand', 'sand'], ['btnWxAsh', 'ash'], ['btnWxFog', 'fog'], ['btnWxBreeze', 'breeze'], ['btnWxGale', 'gale']]],
    ['seasonMode', [['btnSnAuto', ''], ['btnSnSpring', 'spring'], ['btnSnSummer', 'summer'], ['btnSnAutumn', 'autumn'], ['btnSnWinter', 'winter']]],
    ['moonMode', [['btnMoonAuto', ''], ['btnMoonFull', 'full'], ['btnMoonNew', 'new'], ['btnMoonWax', 'wax'], ['btnMoonWane', 'wane']]]
  ];
  function markModeBtns(){
    MODE_BTNS.forEach(function(g){
      g[1].forEach(function(pair){
        var b = $(pair[0]); if (!b) return;
        if (state[g[0]] === pair[1]) b.classList.add('on'); else b.classList.remove('on');
      });
    });
  }
  // v1.0.44 战斗加速:倍率只存在便签设置里(state.speedMult,0=关/10/20/50/100),经 postMessage 交给页面钩子;
  // 加载前补丁把战斗模块的 ie() 改成开着按倍率、关着走游戏原速;存档 adv.speed 不动,冒险循环/离线收益不受影响。
  function setSpeedMult(v){
    state.speedMult = v; saveToggles(); sendRandomState(); markModeBtns();
    if (v > 0) log('战斗加速 ×' + v + ' 开:战斗动画按 ×' + v + ' 播放(只改播放速度,存档速度值不动,立即生效);只在单人野外战斗用,团战/传奇区/精英/世界Boss 前先切回 ×1' + (v >= 50 ? '(高倍率在服务器计时场合更扎眼,务必切回)' : ''));
    else log('战斗加速关:战斗按游戏原速播放');
  }
  $('btnSpeed1').addEventListener('click', function(){ setSpeedMult(0); });
  $('btnSpeed10').addEventListener('click', function(){ setSpeedMult(10); });
  $('btnSpeed20').addEventListener('click', function(){ setSpeedMult(20); });
  $('btnSpeed50').addEventListener('click', function(){ setSpeedMult(50); });
  $('btnSpeed100').addEventListener('click', function(){ setSpeedMult(100); });
  // v1.0.46 战斗经验倍率(v1.0.47 起行末并回「直升100」按钮,两者互不影响)。倍率只存便签设置(state.xpMult,0=关/8/10/20),经 postMessage 交给页面钩子;
  // 加载前补丁在主战斗引擎的 gainXp 发放点把实发经验乘上倍率,升级走游戏原生流程,不直接改等级字段。
  function setXpMult(v){
    state.xpMult = v; saveToggles(); sendRandomState(); markModeBtns();
    if (v > 0) log('战斗经验 ×' + v + ' 开:主战斗引擎(野外/训练师/道馆/联盟)每场实发经验 ×' + v + ',升级/进化走游戏原生流程(看状态行「经验补丁:已打上」);地下通道结算、吃糖、团战不在内。点后立即生效');
    else log('战斗经验倍率关:经验按游戏原样发放');
  }
  $('btnXp1').addEventListener('click', function(){ setXpMult(0); });
  $('btnXp8').addEventListener('click', function(){ setXpMult(8); });
  $('btnXp10').addEventListener('click', function(){ setXpMult(10); });
  $('btnXp20').addEventListener('click', function(){ setXpMult(20); });
  // v1.0.48 时段强制:跟随系统('')/强制白天('day')/强制夜晚('night'),只存便签设置(state.phaseMode),经 postMessage 交给页面钩子;
  // 加载前补丁在 DAYTIME 唯一的时段判定 K() 上让门控优先,未设时游戏原逻辑(游戏自带覆盖/剧情强制白天/本地时钟)逐字不变;不写存档,天气(下雨)不动。
  function setPhaseMode(v){
    state.phaseMode = v; saveToggles(); sendRandomState(); markModeBtns();
    if (v === 'night') log('时段强制夜晚:遇敌按夜晚表出(夜晚限定物种/神兽可遇),界面时段图标最迟 30 秒跟上;切回「跟随系统」恢复本地时钟');
    else if (v === 'day') log('时段强制白天:遇敌按白天表出;切回「跟随系统」恢复本地时钟');
    else log('时段跟随系统:按本地时钟与游戏自己的时段逻辑走');
  }
  $('btnPhaseAuto').addEventListener('click', function(){ setPhaseMode(''); });
  $('btnPhaseDay').addEventListener('click', function(){ setPhaseMode('day'); });
  $('btnPhaseNight').addEventListener('click', function(){ setPhaseMode('night'); });
  // v1.0.48 天气/季节强制:与时段同款门控(window.__pctWx / window.__pctSeason),只存便签设置,不写存档。
  function setWxMode(v){
    state.wxMode = v; saveToggles(); sendRandomState(); markModeBtns();
    log(v ? '天气强制:' + v + '(当前天气立即按所选出,遇敌/伤害倍率跟随;未来预报仍按系统生成)' : '天气跟随系统:按地点气候与时段的系统生成走');
  }
  [['btnWxAuto', ''], ['btnWxClear', 'clear'], ['btnWxSun', 'sun'], ['btnWxRain', 'rain'], ['btnWxStorm', 'storm'], ['btnWxSnow', 'snow'], ['btnWxBlizzard', 'blizzard'], ['btnWxSand', 'sand'], ['btnWxAsh', 'ash'], ['btnWxFog', 'fog'], ['btnWxBreeze', 'breeze'], ['btnWxGale', 'gale']].forEach(function(pair){ $(pair[0]).addEventListener('click', function(){ setWxMode(pair[1]); }); });
  function setSeasonMode(v){
    state.seasonMode = v; saveToggles(); sendRandomState(); markModeBtns();
    log(v ? '季节强制:' + v + '(仅合众地区生效)' : '季节跟随系统:按日期每 3 天轮换');
  }
  [['btnSnAuto', ''], ['btnSnSpring', 'spring'], ['btnSnSummer', 'summer'], ['btnSnAutumn', 'autumn'], ['btnSnWinter', 'winter']].forEach(function(pair){ $(pair[0]).addEventListener('click', function(){ setSeasonMode(pair[1]); }); });
  // v1.0.50 月相强制:与季节同款门控(window.__pctMoon),只存便签设置,不写存档。
  function setMoonMode(v){
    state.moonMode = v; saveToggles(); sendRandomState(); markModeBtns();
    log(v ? '月相强制:' + v + '(满月岛/新月岛按所选月相开门;专区其他开启条件照旧)' : '月相跟随系统:按日期 8 天一轮(满月 2 天/新月 2 天)');
  }
  [['btnMoonAuto', ''], ['btnMoonFull', 'full'], ['btnMoonNew', 'new'], ['btnMoonWax', 'wax'], ['btnMoonWane', 'wane']].forEach(function(pair){ $(pair[0]).addEventListener('click', function(){ setMoonMode(pair[1]); }); });
  // v1.0.49 指定遇怪:一次性下达,不进 __pctToggles、不走 __pctRandom 状态重发(重发会把已消费的指定重新武装)。
  // 经 __pctCmd 交给页面钩子存着,下一场普通野外遇敌生成时被 __pctForceApply 消费;生效时钩子打 data-pct-forced,底部轮询打日志。
  var forcePending = null, lastForcedAttr = '';
  $('btnForceWild').addEventListener('click', function(){
    var id = parseInt(($('amtForceId').value || ''), 10);
    if (!(id > 0) || id > 721) { log('指定遇怪:先填图鉴编号(1-721,必须是图鉴里有的物种,不存在的编号游戏会出错)'); return; }
    forcePending = { id: id };
    try { window.postMessage({ __pctCmd: { kind: 'forceWild', id: id } }, '*'); } catch(e){}
    log('指定遇怪已待命:下一场普通野外遇敌将出 #' + id + '(等级沿用池里抽到的;漫游/活动/剧情/异象战不消费,指定保持待命)。生效后自动解除');
  });
  $('btnForceCancel').addEventListener('click', function(){
    if (!forcePending) { log('指定遇怪:当前没有待命的指定'); return; }
    forcePending = null;
    try { window.postMessage({ __pctCmd: { kind: 'forceWild', id: 0 } }, '*'); } catch(e){}
    log('指定遇怪已取消');
  });
  $('btnLv').addEventListener('click', function(){
    // v1.0.18 快速通道:复刻第一次成功(13:13)的条件——那次是游戏没在跑时改好、再全新加载读档,敌方快照每场战斗重新生成所以对手没被升。
    // 失败样本的共同点是游戏运行中改档:内存旧档的自动存档与云上传轮番覆盖,且云同步按 updatedAt 比较会让旧云档胜出。
    // 故:只读主存档键的新鲜原文,当场改完当场写回,updatedAt 拨快两分钟让本地胜出,150ms 内刷新,不给覆盖留窗口;守卫值补丁作刷新前的兜底。
    try {
      ensureBackup();
      var key = null;
      state.sources.forEach(function(s2){ if (!key && s2.kind==='local' && isObj(s2.data) && Array.isArray(s2.data.mons) && isObj(s2.data.dex)) key = s2.key; });
      if (!key) key = 'gachamon-save-v1';
      var raw = localStorage.getItem(key);
      if (!raw) { log('未找到主存档,升级取消'); return; }
      var data = JSON.parse(raw);
      if (!isObj(data) || !Array.isArray(data.mons)) { log('主存档结构异常,升级取消'); return; }
      // v1.0.36:只升出战队伍。旧版遍历整个 data.mons(全地区收藏共用一个数组)+寄养,把电脑里/其他地区的也全升了(用户实机报)。
      // 名单只认 data.team 的 uid;读不到名单就取消,绝不退回全升。守卫 byKey 补丁只从这份队伍名单生成,重放不会放大范围。
      var r = levelUpTeamOnData(data);
      if (!r.teamSize) { log('没读到出战队伍名单(data.team),升级取消——不会全升,刷新页面后再试'); return; }
      var n = r.n, patches = r.patches;
      if (!n) { log('出战队伍 ' + r.teamSize + ' 只已经全部 Lv.100,无需升级'); return; }
      var now = Date.now();
      data.updatedAt = now + 120000;
      if (typeof data.lastSaved === 'number') data.lastSaved = now;
      guard.byKey[key] = (guard.byKey[key] || []).concat(patches);
      installGuard();
      guard.bypass = true;
      try { localStorage.setItem(key, JSON.stringify(data)); } finally { guard.bypass = false; }
      log('已把出战队伍 ' + n + ' 只升到 Lv.100 并写回存档,立即刷新生效(只升队伍名单,电脑里和其他地区的不动;新抓的不自动升)。若遇游戏加载失败那是网络问题,点重试即可,等级已经存好。');
      setTimeout(function(){ location.reload(); }, 150);
    } catch(e){ log('升级失败:' + ((e && e.message) || e)); }
  });

  $('btnCleanHp').addEventListener('click', function(){
    // 先关无限生命(不然守卫下次落盘又钉回去),再走快速通道清字段、写回刷新。
    try {
      ensureBackup();
      state.toggles.hp = false; guard.hp = false; var c1 = $('tgHp'); if (c1) c1.checked = false; saveToggles();
      var key = null;
      state.sources.forEach(function(s2){ if (!key && s2.kind==='local' && isObj(s2.data) && Array.isArray(s2.data.mons) && isObj(s2.data.dex)) key = s2.key; });
      if (!key) key = 'gachamon-save-v1';
      var raw = localStorage.getItem(key);
      if (!raw) { log('未找到主存档,清理取消'); return; }
      var data = JSON.parse(raw);
      var n = cleanHpOnData(data);
      data.updatedAt = Date.now() + 120000;
      guard.cleanHpUntil = Date.now() + 10*60*1000;
      installGuard();
      guard.bypass = true;
      try { localStorage.setItem(key, JSON.stringify(data)); } finally { guard.bypass = false; }
      if (n) log('已关闭无限生命并清理 ' + n + ' 只宝可梦的 hpMult/hp,立即刷新生效;刷新后 10 分钟内守卫会持续清扫落盘(防云端/内存旧档盖回)。刷新后血量为正常满血,可放心拿去交换。注意:别的游戏标签里若无限生命还开着,会把全队重新钉上——只留一个标签。想恢复无限生命:重新打开开关并刷新一次。');
      else log('本地存档里没有带 hpMult 的宝可梦;已武装守卫清扫 10 分钟并刷新(若印记在云端/内存旧档里,刷新后落盘会自动清掉)。无限生命已关闭。');
      setTimeout(function(){ location.reload(); }, 150);
    } catch(e){ log('清理失败:' + ((e && e.message) || e)); }
  });

  // 恢复上次开关状态(页面刷新不再清零)
  (function(){
    var t = loadToggles(); if (!t) return;
    var restored = [];
    if (t.shinyPct) { state.shinyPct = clampPct(t.shinyPct, 10); var aIn = $('amtShiny'); if (aIn) aIn.value = state.shinyPct; }
    if (t.inv || t.hp) { state.toggles.inv = true; var c1 = $('tgHp'); if (c1) c1.checked = true; restored.push('无敌'); }
    if (t.capture) { state.toggles.capture = true; guard.buffCap = true; var c2 = $('tgCap'); if (c2) c2.checked = true; restored.push('百分百捕获'); }
    if (t.shiny) { state.toggles.shiny = true; guard.buffShiny = true; var c3 = $('tgShiny'); if (c3) c3.checked = true; restored.push('闪率' + state.shinyPct + '%'); }
    if (t.hatchMin) { state.hatchMin = Math.min(240, Math.max(1, parseInt(t.hatchMin, 10) || 5)); var hIn = $('amtHatch'); if (hIn) hIn.value = state.hatchMin; }
    if (t.hatch) { state.toggles.hatch = true; var c4 = $('tgHatch'); if (c4) c4.checked = true; restored.push('孵蛋缩短' + state.hatchMin + '分钟'); }
    if (t.eggPct) { state.eggPct = clampPct(t.eggPct, 30); var eIn = $('amtEggPct'); if (eIn) eIn.value = state.eggPct; }
    if (t.eggShiny) { state.toggles.eggShiny = true; var c5 = $('tgEggShiny'); if (c5) c5.checked = true; restored.push('蛋闪率' + state.eggPct + '%'); }
    if (t.speedMult) { state.speedMult = (t.speedMult === 10 || t.speedMult === 20 || t.speedMult === 50 || t.speedMult === 100) ? t.speedMult : 0; if (state.speedMult) restored.push('战斗加速×' + state.speedMult); }
    if (t.xpMult) { state.xpMult = (t.xpMult === 8 || t.xpMult === 10 || t.xpMult === 20) ? t.xpMult : 0; if (state.xpMult) restored.push('经验倍率×' + state.xpMult); }
    if (t.phaseMode) { state.phaseMode = (t.phaseMode === 'day' || t.phaseMode === 'night') ? t.phaseMode : ''; if (state.phaseMode) restored.push(state.phaseMode === 'night' ? '时段强制夜晚' : '时段强制白天'); }
    if (t.wxMode) { state.wxMode = ['clear', 'rain', 'storm', 'sun', 'sand', 'snow', 'ash', 'fog', 'blizzard', 'breeze', 'gale'].indexOf(t.wxMode) >= 0 ? t.wxMode : ''; if (state.wxMode) restored.push('天气强制' + state.wxMode); }
    if (t.seasonMode) { state.seasonMode = ['spring', 'summer', 'autumn', 'winter'].indexOf(t.seasonMode) >= 0 ? t.seasonMode : ''; if (state.seasonMode) restored.push('季节强制' + state.seasonMode); }
    if (t.moonMode) { state.moonMode = ['full', 'new', 'wax', 'wane'].indexOf(t.moonMode) >= 0 ? t.moonMode : ''; if (state.moonMode) restored.push('月相强制' + state.moonMode); }
    if (restored.length) { ensureBackup(); installGuard(); updateRandomHook(); log('已恢复上次开关:' + restored.join('、')); }
  })();
  markModeBtns(); // v1.0.60:恢复后(或无存量设置走默认档)模式按钮高亮跟随当前档

  // 资源
  $('btnHatchNow').addEventListener('click', function(){
    // 与 Lv.100 同款快速通道:只读主存档新鲜原文,把所有蛋 hatchAt 改到现在,updatedAt 拨快,150ms 内写回刷新。
    try {
      ensureBackup();
      var key = null;
      state.sources.forEach(function(s2){ if (!key && s2.kind==='local' && isObj(s2.data) && Array.isArray(s2.data.mons) && isObj(s2.data.dex)) key = s2.key; });
      if (!key) key = 'gachamon-save-v1';
      var raw = localStorage.getItem(key);
      if (!raw) { log('未找到主存档,孵化取消'); return; }
      var data = JSON.parse(raw);
      var eggs = (data && data.pension && Array.isArray(data.pension.eggs)) ? data.pension.eggs : null;
      if (!eggs) { log('存档里没有寄养屋蛋数据,孵化取消'); return; }
      var now = Date.now(), n = 0;
      eggs.forEach(function(eg){ if (isObj(eg) && typeof eg.hatchAt === 'number' && eg.hatchAt > now) { eg.hatchAt = now; n++; } });
      if (!n) { log('没有等待中的蛋(蛋列表 ' + eggs.length + ' 颗,都已可孵或为空)'); return; }
      data.updatedAt = now + 120000;
      data.lastTick = now;
      guard.hatchNowUntil = now + 10*60*1000;
      try { localStorage.setItem('__pctHatchNow', String(guard.hatchNowUntil)); } catch(e){}
      installGuard();
      guard.bypass = true;
      try { localStorage.setItem(key, JSON.stringify(data)); } finally { guard.bypass = false; }
      log('已把 ' + n + ' 颗蛋改为立即孵化并写回存档,立即刷新生效;守卫已存进本地、跨刷新钉住落盘 10 分钟,刷新后到寄养屋点蛋即可孵化。注意:点按钮时只能开一个游戏标签,别的标签的自动存档会把修改盖回去。');
      setTimeout(function(){ location.reload(); }, 150);
    } catch(e){ log('立即孵化失败:' + ((e && e.message) || e)); }
  });
  $('tgHatch').addEventListener('change', function(){
    state.hatchMin = Math.min(240, Math.max(1, parseInt($('amtHatch').value||'5',10) || 5));
    state.toggles.hatch = this.checked;
    sendRandomState();
    if (this.checked) { ensureBackup(); log('新蛋孵化缩短 开:新下的蛋 ' + state.hatchMin + ' 分钟可孵(原版 240 分钟);已存在的蛋请点上面「全部蛋立即孵化」'); }
    else log('新蛋孵化缩短 关');
    saveToggles();
  });
  $('amtHatch').addEventListener('change', function(){
    state.hatchMin = Math.min(240, Math.max(1, parseInt(this.value||'5',10) || 5));
    if (state.toggles.hatch) { sendRandomState(); log('新蛋孵化时间改为 ' + state.hatchMin + ' 分钟'); }
    saveToggles();
  });
  $('tgEggShiny').addEventListener('change', function(){
    state.eggPct = clampPct($('amtEggPct').value, 30); $('amtEggPct').value = state.eggPct;
    state.toggles.eggShiny = this.checked;
    if (this.checked) { ensureBackup(); installGuard(); log('蛋闪率 开:每颗未定性的蛋在落盘时按 ' + state.eggPct + '% 概率预定异色;配合「全部蛋立即孵化」马上能验。调高概率后旧蛋会补掷'); }
    else log('蛋闪率 关');
    saveToggles();
  });
  $('amtEggPct').addEventListener('change', function(){
    state.eggPct = clampPct(this.value, 30);
    this.value = state.eggPct;
    if (state.toggles.eggShiny) log('蛋闪率改为 ' + state.eggPct + '%:之前在更低概率下没中的蛋,下次落盘时按新概率补掷');
    saveToggles();
  });
  $('btnCoin').addEventListener('click', function(){
    var amt = parseInt($('amtCoin').value||'0',10);
    var mf = findMoneyField(); var total = (mf && typeof mf.value === 'number') ? mf.value + amt : amt;
    if (!warnOverSoft(log, '金币总量', total, LIMITS.money.soft, LIMITS.money.note)) return;
    ensureBackup(); guardedApply(function(){ return actAddMoney(amt, log); }, log, true);
  });
  $('itemSearch').addEventListener('input', function(){
    var q=this.value.toLowerCase();
    root.querySelectorAll('#itemList [data-item]').forEach(function(r){ r.style.display = r.getAttribute('data-item').indexOf(q)>=0 || r.textContent.toLowerCase().indexOf(q)>=0 ? 'flex':'none'; });
  });
  root.querySelectorAll('[data-add]').forEach(function(b){
    b.addEventListener('click', function(){
      var id=b.getAttribute('data-add'); var amt=parseInt($('amtItem').value||'999',10);
      // v1.0.36:道具无游戏硬上限,按经验线 9999/种在执行前警告(现有数量+本次新增一起算)
      var cur = 0;
      try { findInventories().forEach(function(inv){ var box = getPath(state.sources[inv.sourceIdx].data, inv.path); if (!box) return; if (inv.type==='object') cur += (box[id]||0); else box.forEach(function(el){ if (String(el.id||el.itemId||el.key||'')===id) cur += (el.count!=null?el.count:(el.qty!=null?el.qty:(el.amount||0))); }); }); } catch(e){}
      if (!warnOverSoft(log, '道具「'+id+'」数量', cur + amt, LIMITS.item.soft, LIMITS.item.note)) return;
      ensureBackup();
      guardedApply(function(){ return actAddItem(id, amt, log); }, log, true);
    });
  });

  // 宝可方块一键添加(v1.0.55):超线逐种核算在前,通过后只调一次 guardedApply 把 6 种合并成一次应用
  $('btnCubeAll').addEventListener('click', function(){
    var amt = parseInt($('amtItem').value || '999', 10);
    if (!(amt > 0)) { log('数量不对,先在「添加数量(物品)」里填正数'); return; }
    if (!cubesWarnCheck(log, amt)) return;
    ensureBackup();
    guardedApply(function(){ return actAddCubes(amt, log); }, log, true);
  });

  // 属性宝石添加(v1.0.52):btnLv 快速通道同款——读主存档新鲜原文、纯函数改、守卫 per-key 叶补丁兜底、写回即刷新。
  // 不用 guardedApply 的 diff:under 或 gems 缺失时 diff 会生成整对象补丁,守卫重放会回滚游戏期间的 under 进展。
  function addGemsFlow(keys, amt, label){
    try {
      if (!(amt > 0)) { log('宝石数量不对,先在「添加数量(物品)」里填正数'); return; }
      var key = null;
      state.sources.forEach(function(s2){ if (!key && s2.kind === 'local' && isObj(s2.data) && Array.isArray(s2.data.mons) && isObj(s2.data.dex)) key = s2.key; });
      if (!key) key = 'gachamon-save-v1';
      var raw = localStorage.getItem(key);
      if (!raw) { log('未找到主存档,宝石未加入'); return; }
      var data = JSON.parse(raw);
      if (!isObj(data) || Array.isArray(data)) { log('主存档结构异常,宝石未加入'); return; }
      var gems0 = (isObj(data.under) && !Array.isArray(data.under) && isObj(data.under.gems) && !Array.isArray(data.under.gems)) ? data.under.gems : {};
      var maxPost = 0;
      keys.forEach(function(k){ var c = +gems0[k]; if (!isFinite(c) || c < 0) c = 0; if (c + amt > maxPost) maxPost = c + amt; });
      if (!warnOverSoft(log, '宝石数量', maxPost, LIMITS.item.soft, '属性宝石存在存档 under.gems 里,游戏代码没有持有量封顶(升阶/合成按颗消费)。9999 是与道具共用的经验线,没有代码依据。')) return;
      ensureBackup();
      var r = addGemsOnData(data, keys, amt);
      if (!r.changes.length) { log('没有可添加的宝石'); return; }
      var now = Date.now();
      data.updatedAt = now + 120000;
      if (typeof data.lastSaved === 'number') data.lastSaved = now;
      guard.byKey[key] = (guard.byKey[key] || []).concat(r.patches);
      installGuard();
      guard.bypass = true;
      try { localStorage.setItem(key, JSON.stringify(data)); } finally { guard.bypass = false; }
      if (r.changes.length === 1) {
        var ch = r.changes[0];
        log('已加入 ' + gemZh(ch.key) + '宝石 ×' + amt + '(' + ch.from + ' → ' + ch.to + '),正在刷新生效…');
      } else {
        log('已加入' + (label || '全部 ') + r.changes.length + ' 种宝石,每种 ×' + amt + ',正在刷新生效…');
      }
      setTimeout(function(){ location.reload(); }, 150);
    } catch(e){ log('宝石添加失败:' + ((e && e.message) || e)); }
  }
  root.querySelectorAll('[data-gem]').forEach(function(b){
    b.addEventListener('click', function(){
      var amt = parseInt($('amtItem').value || '999', 10);
      addGemsFlow([b.getAttribute('data-gem')], amt);
    });
  });
  $('btnGemAll').addEventListener('click', function(){
    var amt = parseInt($('amtItem').value || '999', 10);
    addGemsFlow(GEM_ALL_KEYS.slice(), amt);
  });
  $('btnGemSupreme').addEventListener('click', function(){
    var amt = parseInt($('amtItem').value || '999', 10);
    addGemsFlow(SUPREME_KEYS.slice(), amt, '至尊 ');
  });

  // 超级石补齐(v1.0.58):addGemsFlow 同款快速通道——读主存档新鲜原文、纯函数补齐、守卫 per-key 叶补丁兜底、写回即刷新。
  // 全已有时零写入零刷新,只报一行日志。
  function fillMegaFlow(shiny){
    try {
      var key = null;
      state.sources.forEach(function(s2){ if (!key && s2.kind === 'local' && isObj(s2.data) && Array.isArray(s2.data.mons) && isObj(s2.data.dex)) key = s2.key; });
      if (!key) key = 'gachamon-save-v1';
      var raw = localStorage.getItem(key);
      if (!raw) { log('未找到主存档,超级石未补'); return; }
      var data = JSON.parse(raw);
      if (!isObj(data) || Array.isArray(data)) { log('主存档结构异常,超级石未补'); return; }
      var r = fillMegaStonesOnData(data, shiny);
      var name = shiny ? '异色超级石' : '普通超级石';
      if (!r.changes.length) { log(name + ' 42 种已齐(已有 ' + r.already + ' 种),没有可补的'); return; }
      ensureBackup();
      var now = Date.now();
      data.updatedAt = now + 120000;
      if (typeof data.lastSaved === 'number') data.lastSaved = now;
      guard.byKey[key] = (guard.byKey[key] || []).concat(r.patches);
      installGuard();
      guard.bypass = true;
      try { localStorage.setItem(key, JSON.stringify(data)); } finally { guard.bypass = false; }
      log('已补齐 ' + r.changes.length + ' 颗' + name + '(已有 ' + r.already + ' 种未动),正在刷新生效…');
      setTimeout(function(){ location.reload(); }, 150);
    } catch(e){ log('超级石补齐失败:' + ((e && e.message) || e)); }
  }
  $('btnMegaStone').addEventListener('click', function(){ fillMegaFlow(false); });
  $('btnMegaStoneShiny').addEventListener('click', function(){ fillMegaFlow(true); });

  // 图鉴
  $('btnDexDiag').addEventListener('click', function(){
    rescan().then(function(){ $('dexDiagOut').textContent = dexDiagText(); log('诊断已生成在图鉴页下方'); });
  });
  $('btnDex').addEventListener('click', function(){ ensureBackup(); guardedApply(function(){ return actUnlockDex(151, log); }, log, true); });
  $('btnDexAll').addEventListener('click', function(){ ensureBackup(); guardedApply(function(){ return actUnlockDex(721, log); }, log, true); });

  // 改回实际(v1.0.38):进化链表优先从页面现取(PC.EVOLUTIONS),900ms 没回就用内嵌表
  var evoFromCache = null, evoFromWaiter = null;
  function getEvoFrom(cb){
    if (evoFromCache) { cb(evoFromCache); return; }
    var done = false;
    var finish = function(m){ if (done) return; done = true; evoFromWaiter = null; cb(m || EVO_FROM_FALLBACK); };
    evoFromWaiter = finish;
    try { window.postMessage({ __pctCmd: { kind: 'evoFrom' } }, '*'); } catch(e){}
    setTimeout(function(){ finish(null); }, 900);
  }
  $('btnCardFix').addEventListener('click', function(){ ensureBackup(); getEvoFrom(function(evoFrom){ guardedApply(function(){ return actCleanCard(evoFrom, log); }, log, true); }); });
  $('btnDexFix').addEventListener('click', function(){ ensureBackup(); getEvoFrom(function(evoFrom){ guardedApply(function(){ return actCleanDex(evoFrom, log); }, log, true); }); });

  // 设置
  $('btnSave').addEventListener('click', function(){ location.reload(); });
  $('btnBackup').addEventListener('click', function(){ backup(); log('备份文件已下载'); });
  $('btnRestore').addEventListener('click', function(){ restoreAutoBackup(log); });
  $('btnClearPanel').addEventListener('click', function(){ clearPanelData(log); });
  $('btnImport').addEventListener('click', function(){ var f=$('pctFile'); if(f){ f.value=''; f.click(); } });
  // v1.0.49 存档体检:纯只读——只读存档快照与两个用户 id 做比对,不调用 guardedApply/writeBack,不写任何存储。
  $('btnAudit').addEventListener('click', function(){
    rescan().then(function(){
      var data = null;
      state.sources.forEach(function(s){ if (!data && s.kind === 'local' && isObj(s.data) && Array.isArray(s.data.mons) && isObj(s.data.dex)) data = s.data; });
      if (!data) { try { data = JSON.parse(localStorage.getItem('gachamon-save-v1') || 'null'); } catch(e){} }
      if (!isObj(data) || !Array.isArray(data.mons)) { log('存档体检:没找到主存档,先进游戏一次或点「扫描」再试'); return; }
      var cloudUserId = null, authUserId = null;
      try { var cu = JSON.parse(localStorage.getItem('pokecatch-cloud-user') || 'null'); if (cu && cu.user) cloudUserId = String(cu.user); } catch(e){}
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf('sb-') === 0 && /-auth-token$/.test(k)) { var sess = JSON.parse(localStorage.getItem(k) || 'null'); if (sess && sess.user && sess.user.id) { authUserId = String(sess.user.id); break; } }
        }
      } catch(e){}
      var r = auditSaveOnData(data, { now: Date.now(), cloudUserId: cloudUserId, authUserId: authUserId });
      var icon = { ok: '🟢', warn: '🟡', danger: '🔴', na: '⚪' };
      var lines = r.items.map(function(it){ return (icon[it.level] || '⚪') + ' ' + it.label + ' —— ' + it.detail; });
      var verdict = r.danger ? '结论:有 ' + r.danger + ' 项危险标记' + (r.warn ? '、' + r.warn + ' 项可疑' : '') + ' —— 先别拿这份档去交易/同步,逐项看上面说明'
        : (r.warn ? '结论:没有危险标记,有 ' + r.warn + ' 项可疑 —— 多数是经验线/痕迹提示,结合说明判断' : '结论:本地能查的全过 —— 但服务器侧四项查不到,不等于账号一定安全');
      lines.push(verdict);
      var out = $('auditOut'); if (out) out.textContent = lines.join('\n');
      log('存档体检完成(只读,未改任何数据):' + verdict);
    });
  });
  // v1.0.51 蛋闪预知:纯只读——与体检同款读存档快照,只算不写;不调用 guardedApply/writeBack,不写任何存储。
  $('btnEggPred').addEventListener('click', function(){
    rescan().then(function(){
      var data = null;
      state.sources.forEach(function(s){ if (!data && s.kind === 'local' && isObj(s.data) && Array.isArray(s.data.mons) && isObj(s.data.dex)) data = s.data; });
      if (!data) { try { data = JSON.parse(localStorage.getItem('gachamon-save-v1') || 'null'); } catch(e){} }
      if (!isObj(data) || !isObj(data.pension)) { log('蛋闪预知:没找到主存档/寄养屋数据,先进游戏一次或点「扫描」再试'); return; }
      var r = predictEggsOnData(data);
      var box = $('eggPredOut'); if (!box) return;
      while (box.firstChild) box.removeChild(box.firstChild);
      function line(text, shiny){
        var d = document.createElement('div');
        d.textContent = text;
        if (shiny) { d.style.color = '#ffd94d'; d.style.fontWeight = 'bold'; }
        box.appendChild(d);
      }
      if (!r.eggs.length && !r.wait.length) { line('寄养屋里现在没有蛋', false); log('蛋闪预知:寄养屋里没有蛋'); return; }
      var nPred = 0;
      r.eggs.forEach(function(row){
        var head = '#' + row.id + ' · k=' + (row.k == null ? '—' : row.k) + ' · ';
        if (row.cat === 'server') line(head + '服务器已开蛋:' + (row.shiny ? '✨必闪(已定)' : '不闪(已定)') + (row.note ? '(' + row.note + ')' : ''), row.shiny);
        else if (row.cat === 'stamped') line(head + '盖章蛋:' + (row.shiny ? '已盖成闪——但不走服务器开蛋,孵出的闪缺出身链、不能交换' : '已定不闪(字段直判,不走服务器开蛋)'), false);
        else { if (row.shiny) nPred++; line(head + '概率 ' + row.rateLabel + ' · ' + (row.shiny ? '✨预测闪——只孵这种,出身完整可交换' : '预测不闪'), row.shiny); }
      });
      r.wait.forEach(function(w){ line('#' + w.id + ' · 还在等待列表,没定序号,不可预测', false); });
      log('蛋闪预知完成(只读,未改任何数据):共 ' + r.eggs.length + ' 颗蛋,预测闪 ' + nPred + ' 颗' + (r.wait.length ? ',等待列表 ' + r.wait.length + ' 颗不可预测' : ''));
    });
  });
  $('pctFile').addEventListener('change', function(){ if(this.files && this.files[0]) importBackupFile(this.files[0], log); });

  // 进阶(v1.0.34):升阶/口味在页面本体里调游戏原生接口,面板经 postMessage 发命令、收日志
  function sendAdvCmd(c){ try { window.postMessage({ __pctCmd: c }, '*'); } catch(e){} }
  function advSetRunning(on){ var b1=$('btnRankRun'), b2=$('btnTasteRun'); if (b1) b1.disabled = on; if (b2) b2.disabled = on; }
  (function(){
    var sel = $('advNature'); if (!sel) return;
    var CN = { atk:'攻击', def:'防御', spa:'特攻', spd:'特防', spe:'速度' };
    var combos = [['atk','def','怕寂寞'],['atk','spa','固执'],['atk','spd','调皮'],['atk','spe','勇敢'],['def','atk','大胆'],['def','spa','淘气'],['def','spd','乐天'],['def','spe','悠闲'],['spa','atk','内敛'],['spa','def','慢吞吞'],['spa','spd','马虎'],['spa','spe','冷静'],['spd','atk','温和'],['spd','def','温顺'],['spd','spa','慎重'],['spd','spe','自大'],['spe','atk','胆小'],['spe','def','急躁'],['spe','spa','爽朗'],['spe','spd','天真']];
    combos.forEach(function(c){ var o=document.createElement('option'); o.value=c[0]+'|'+c[1]; o.textContent=c[2]+'('+CN[c[0]]+'↑ '+CN[c[1]]+'↓)'; sel.appendChild(o); });
  })();
  window.addEventListener('message', function(e){
    var d = e.data; if (!d || !d.__pctEvt) return;
    var m = d.__pctEvt;
    if (m.type === 'evoFrom') { if (m.map && Object.keys(m.map).length) evoFromCache = m.map; if (evoFromWaiter) evoFromWaiter(evoFromCache); return; }
    if (m.type === 'log') log(m.text);
    else if (m.type === 'done') { advSetRunning(false); sendAdvCmd({ kind:'ping' }); }
    else if (m.type === 'stat') {
      if (m.text) log(m.text);
      var ms = $('advModStat'); if (ms && typeof m.ready === 'boolean') ms.textContent = m.ready ? '已接上(可升阶/刷口味)' : '未接上(模块补丁没打上或游戏还没加载完,刷新页面再看)';
      var my = $('advMystery'); if (my && typeof m.mystery === 'number') my.textContent = m.mystery;
    }
  });
  $('btnRankPrev').addEventListener('click', function(){ sendAdvCmd({ kind:'rankPreview', scope: $('advRankScope').value }); });
  $('btnRankRun').addEventListener('click', function(){
    ensureBackup();
    advSetRunning(true);
    sendAdvCmd({ kind:'rankRun', scope: $('advRankScope').value, autoLevel: $('advAutoLevel').checked, continuous: $('advContinuous').checked, candyMode: $('advCandy').value, limit: 200, gap: 900 });
  });
  $('btnTasteRun').addEventListener('click', function(){
    ensureBackup();
    advSetRunning(true);
    sendAdvCmd({ kind:'tasteRun', scope: $('advTasteScope').value, stat: $('advTasteStat').value, nature: $('advNature').value, cap: Math.max(1, parseInt($('advTasteCap').value||'30',10)||30), unlock: $('advUnlock').checked, hitStop: $('advHitStop').checked, reroll: Math.max(0, parseInt($('advReroll').value||'3',10)||0) });
  });
  $('btnAdvStop1').addEventListener('click', function(){ sendAdvCmd({ kind:'stop' }); });
  $('btnAdvStop2').addEventListener('click', function(){ sendAdvCmd({ kind:'stop' }); });
  sendAdvCmd({ kind:'ping' });
  setInterval(function(){ sendAdvCmd({ kind:'ping' }); }, 5000);

  window.__pcTrainer = { show:function(){ root.style.display='block'; }, hide:function(){ root.style.display='none'; }, rescan: doScan };
  log('便签 v' + VERSION + ' 已启动(守卫模式)。捕获、野外闪率、孵蛋缩短都走游戏脚本加载前补丁(按代码结构匹配不认名字,状态行看三项「已打上」)。资源页:全部蛋立即孵化 + 新蛋孵化缩短(默认 5 分钟,原版 240 分钟) + 蛋闪率独立开关(默认 30%,与野外闪率分开;调高后旧蛋补掷)。进阶页:升阶+刷口味走游戏原生接口(状态行看「模块补丁:已打上」)。v1.0.46 起:战斗经验倍率 ×8/×10/×20(掐主战斗引擎 gainXp 发放点,升级走游戏原生流程);v1.0.47 起:经验倍率行末恢复「直升100」按钮(只升出战队伍,快速通道写回刷新,与倍率互不影响);闪率/蛋闪率可设 1-100%(v1.0.58 取消 30% 硬顶,拉满只适合单机/游客档,云端号拉满必封)。金币、道具标了上限,超经验线会先弹确认。v1.0.38 起:图鉴页多了「训练家卡数字改回实际」「图鉴改回实际」两个按钮,把一键解锁造出来的数字清回真实收藏口径。v1.0.49 起:战斗页「指定遇怪」(填图鉴编号,下一场普通野外遇敌出指定物种,一次性、漫游/活动不消费);设置页「存档体检」(只读审计 12 项本地风险标记,服务器侧四项明示查不到)。v1.0.51 起:资源页「蛋闪预知」(只读,提前算出每颗蛋服务器会掷出的闪否,只孵天生闪的蛋出身才完整可交换)。v1.0.52 起:资源页「属性宝石」(18 种属性×4 阶全 72 种,存 under.gems、游戏无硬上限,单加与全部一键添加)。v1.0.53 起:无敌含免疫异常状态(补丁第十三处掐 STATUS.inflict 施加点,开无敌即免疫麻痹/烧伤/中毒/睡眠/冰冻/混乱,状态行看「状态免疫补丁:已打上」)。v1.0.54 起:资源页道具列表补齐 6 种宝可方块(辣/酸/干/苦/甜口味方块 + 彩虹方块,添加走现成道具路径)。v1.0.55 起:资源页道具列表下方加「全部方块一键添加」(6 种方块按添加数量各加一份、合并成一次落盘,任一种超 9999 先逐种弹确认)。v1.0.57 起:设置页加「清除面板数据」(只删面板自己的开关状态/自动备份/残留标记,不可恢复,不碰游戏存档与登录)。v1.0.58 起:资源页加「一键至尊宝石」(9 种至尊阶,原蛋白石)与「一键超级石/异色超级石」(42 种补齐,已有的不动);闪率与蛋闪率放开到 100%(单机向,云端号别拉满)。v1.0.59 起:卡洛斯图鉴纳入(物种 1-721、卡洛斯 650-721)——指定遇怪可填卡洛斯编号、一键全图鉴解锁到 721、改回实际与体检口径含卡洛斯。v1.0.60 起:战斗加速/经验倍率/时段/天气/季节/月相六组模式按钮加选中态高亮,当前档按钮变蓝,刷新恢复后高亮跟随。v1.0.61 起:战斗加速修真——游戏步进限速与捕获序列速度钳一并按倍率放开,×20 不再被硬顶吃掉。v1.0.62 起:战斗加速加 ×50/×100 两档(动画基本跳过、只剩结果;团战/传奇区/精英/世界Boss 前务必切回 ×1)。');
  log(hookStatusText());
  setInterval(function(){ var s=$('hookStat'); if (s) s.textContent = hookStatusText(); var fa = document.documentElement.getAttribute('data-pct-forced'); if (fa && fa !== lastForcedAttr) { lastForcedAttr = fa; var fid = fa.split('@')[0]; if (forcePending && String(forcePending.id) === fid) { forcePending = null; log('指定遇怪已生效:#' + fid + ' 已指定到刚才那场野外遇敌,指定自动解除'); } } }, 2000);
  doScan();
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
