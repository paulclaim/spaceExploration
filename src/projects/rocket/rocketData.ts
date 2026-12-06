import type {
  RocketEquipment,
  RocketStageStep,
  SpaceQuizItem,
} from '../../types/space';

export const ROCKET_STAGE_STEPS: RocketStageStep[] = [
  {
    id: 'liftoff',
    stepNumber: 1,
    titleZh: '发射塔点火',
    enWord: 'Liftoff',
    pinyin: 'fā shè tǎ diǎn huǒ',
    analogyZh:
      '轰隆隆！运载火箭站在高高的发射塔架旁边，像准备跳高的大力士，倒数三二一后喷出大火舌冲向蓝天！',
    cameraZone: 'pad',
    focusTargetId: 'launch-rocket',
  },
  {
    id: 'orbit',
    stepNumber: 2,
    titleZh: '地球太空站',
    enWord: 'Space Orbit',
    pinyin: 'dì qiú tài kōng zhàn',
    analogyZh:
      '飞出大气层啦！火箭把宇航员送进绕地球飞行的中国空间站，人造卫星也在旁边一闪一闪地给地球指路！',
    cameraZone: 'orbit',
    focusTargetId: 'space-station',
  },
  {
    id: 'landing',
    stepNumber: 3,
    titleZh: '外星大探险',
    enWord: 'Alien Rover',
    pinyin: 'wài xīng dà tàn xiǎn',
    analogyZh:
      '往更远的深空飞呀飞！玉兔月球车在银白月亮上散步，祝融火星车在红石头坡上拍照，太空望远镜在看远方星光！',
    cameraZone: 'deep',
    focusTargetId: 'mars-rover',
  },
  {
    id: 'return',
    stepNumber: 4,
    titleZh: '降落伞回家',
    enWord: 'Safe Return',
    pinyin: 'jiàng luò sǎn huí jiā',
    analogyZh:
      '探险任务胜利完成！返回舱穿过云层砰地打开红白大降落伞，像一只彩色大蘑菇摇摇摆摆平安回到地球妈妈怀抱！',
    cameraZone: 'reentry',
    focusTargetId: 'return-capsule',
  },
];

export const ROCKET_EQUIPMENTS: RocketEquipment[] = [
  {
    id: 'launch-rocket',
    zone: 'pad',
    term: {
      zh: '运载火箭',
      pinyin: 'yùn zài huǒ jiàn',
      en: 'Rocket',
      phonetic: '/ˈrɑːkɪt/',
      memoryTip: '飞上太空的大力士叫 Rocket，尾巴喷火嗖嗖飞上天！',
    },
    shortTitle: '喷出金色火舌飞上蓝天的超级大力士',
    storyZh:
      '运载火箭站在高高的发射塔旁边，肚子里装满了超级燃料。当广播喊出三、二、一、点火，它的屁股底下就会喷出轰隆隆的橘色大火舌，像一阵狂风把宇航员和卫星托到高高的太空中！完成第一棒任务后，火箭外壳还会乖乖掉下来，让轻巧的飞船继续往前飞！',
    primaryColor: '#F97316',
    accentColor: '#FACC15',
    position: { x: -0.74, y: 0.34 },
    facts: [
      { label: '身高有多高', value: '像二十层楼房那么高，站着可威风啦' },
      { label: '飞得有多快', value: '每秒飞跑 7.9 公里，几分钟就能冲出地球' },
      { label: '力气有多大', value: '能把大空间站和月亮车稳稳送进太空' },
    ],
    experiment: {
      id: 'launch-blast',
      buttonLabel: '倒数 321 点火发射',
      activeHint:
        '3、2、1、起飞！运载火箭喷出金色火龙冲入云霄，在太空绽放星星烟花啦！',
    },
  },
  {
    id: 'spacesuit',
    zone: 'orbit',
    term: {
      zh: '宇航服',
      pinyin: 'yǔ háng fú',
      en: 'Spacesuit',
      phonetic: '/ˈspeɪssuːt/',
      memoryTip: '太空里穿的保护衣服叫 Spacesuit，像一座会走动的小房子！',
    },
    shortTitle: '自带氧气和小空调的个人微型小飞船',
    storyZh:
      '太空中没有空气，有时冷得像冰柜，有时热得像烤箱。所以宇航员出舱漫步时，要穿上一套鼓鼓的白胖子宇航服！金色玻璃面罩能挡住刺眼阳光，大背包里装着氧气和迷你推进器，按一下手柄就能噗噗喷气，在宇宙里自由翻跟头！',
    primaryColor: '#E2E8F0',
    accentColor: '#38BDF8',
    position: { x: -0.34, y: 0.04 },
    facts: [
      { label: '衣服有几层', value: '足足缝了十多层，比冬天厚棉袄还结实' },
      { label: '背包藏了啥', value: '装着呼吸用的新鲜氧气和喷气小推力器' },
      { label: '金色大面罩', value: '像超级墨镜一样，保护眼睛不被太阳照花' },
    ],
    experiment: {
      id: 'jetpack-float',
      buttonLabel: '启动喷气背包太空翻跟头',
      activeHint:
        '噗噗！宇航服背后的小喷气口冒出蓝色泡泡，小宇航员开心地在太空翻跟头啦！',
    },
  },
  {
    id: 'space-station',
    zone: 'orbit',
    term: {
      zh: '中国空间站',
      pinyin: 'zhōng guó kōng jiān zhàn',
      en: 'Space Station',
      phonetic: '/speɪs ˈsteɪʃən/',
      memoryTip: '天上的太空大房子叫 Space Station，宇航员住在里面做实验！',
    },
    shortTitle: '挂在地球上空绕圈圈的宇航员天空大房子',
    storyZh:
      '在离地球约四百公里的高空，漂浮着一座酷酷的 T 字形太空城堡，这就是我们的中国空间站！它长着两对宽宽的金色大翅膀，专门吸收阳光变出电能。宇航员叔叔阿姨在里面飘着睡觉、浇水种生菜，还对着地球小朋友挥挥手呢！',
    primaryColor: '#38BDF8',
    accentColor: '#FFB703',
    position: { x: -0.04, y: -0.26 },
    facts: [
      { label: '飞得有多快', value: '每 90 分钟绕地球一圈，每天能看 16 次日出' },
      { label: '金色大翅膀', value: '长长的太阳翼一展开，就能给全屋供电' },
      { label: '屋里怎么住', value: '有卧室、小厨房和做科学实验的玻璃柜' },
    ],
    experiment: {
      id: 'solar-wings',
      buttonLabel: '展开金色太阳翼充电',
      activeHint:
        '唰！中国空间站展开亮闪闪的金色太阳翼大翅膀，吸收阳光把城堡灯点亮啦！',
    },
  },
  {
    id: 'satellite',
    zone: 'orbit',
    term: {
      zh: '人造卫星',
      pinyin: 'rén zào wèi xīng',
      en: 'Satellite',
      phonetic: '/ˈsætəlaɪt/',
      memoryTip: '绕着地球帮大家传话的小星星叫 Satellite！',
    },
    shortTitle: '高空站岗发信号指路的勤劳电子小信使',
    storyZh:
      '除了亮晶晶的月亮姐姐，天上还有好多人类送上去的机械小月亮，它们就是人造卫星！有的卫星帮爸爸妈妈开车指路，有的看云朵预报明天会不会下雨，还有的把动画片信号传到家里的电视机里。它们张开蓝翅膀绕着地球转呀转，一刻都不偷懒！',
    primaryColor: '#60A5FA',
    accentColor: '#FDE047',
    position: { x: -0.38, y: -0.44 },
    facts: [
      { label: '小小本领多', value: '能指路导航、看台风天气，还能传视频' },
      { label: '怎么吃饱饭', value: '靠蓝色太阳能板晒太阳就精神满满' },
      { label: '工作信号声', value: '每天嘀嘀地向地球发送准确的位置电波' },
    ],
    experiment: {
      id: 'gps-wave',
      buttonLabel: '发射嘀嘀导航信号波',
      activeHint:
        '嘀嘀、嘀嘀！人造卫星向地球发出亮晶晶的青蓝色导航电波，帮飞船找准方向！',
    },
  },
  {
    id: 'lunar-rover',
    zone: 'deep',
    term: {
      zh: '玉兔月球车',
      pinyin: 'yù tù yuè qiú chē',
      en: 'Lunar Rover',
      phonetic: '/ˈluːnər ˈroʊvər/',
      memoryTip: '月亮上的探测小车叫 Lunar Rover，像一只勤劳的银色小白兔！',
    },
    shortTitle: '在月亮沙地留下小脚印的探险小兔子车',
    storyZh:
      '玉兔月球车长着两片竖起来的太阳翼耳朵，还有六只特别结实的大圆轮子！它住在离地球三十八万公里的月亮背面，每天小心翼翼躲开小石头坑，伸出机器手臂碰一碰月亮土壤，再用小雷达给月亮底下做检查。夜里特别冷时，它还会把耳朵收起来盖上被子打个盹呢！',
    primaryColor: '#CBD5E1',
    accentColor: '#FBBF24',
    position: { x: 0.32, y: -0.44 },
    facts: [
      { label: '走路有多慢', value: '每小时走大约 200 米，慢走才不容易翻车' },
      { label: '几只大轮子', value: '一共有六个网状金属轮，抓松软月尘很牢' },
      { label: '防冻小窍门', value: '月亮晚上零下 180 度，会收起翅膀去睡大觉' },
    ],
    experiment: {
      id: 'lunar-radar',
      buttonLabel: '伸出机械臂探测月石',
      activeHint:
        '嗡嗡！玉兔月球车伸出灵巧机械臂轻点月石，探地雷达扫出亮晶晶的月壤地图！',
    },
  },
  {
    id: 'mars-rover',
    zone: 'deep',
    term: {
      zh: '祝融火星车',
      pinyin: 'zhù róng huǒ xīng chē',
      en: 'Mars Rover',
      phonetic: '/mɑːrz ˈroʊvər/',
      memoryTip: '去红红的火星探险的小车叫 Mars Rover，像一只蓝色大蝴蝶！',
    },
    shortTitle: '带着蓝色蝴蝶翅膀在火星沙丘巡逻的小英雄',
    storyZh:
      '飞越好几亿公里，祝融火星车降落在一片红彤彤的火星大沙漠上！它张开四片蓝色的蝴蝶大翅膀晒太阳充电，头上高高顶着一双方形大眼睛相机，四处东张西望！遇到奇怪的红石头，它就用激光瞄准咔嚓一下，马上算出石头里藏着什么宝贝成分！',
    primaryColor: '#FB7185',
    accentColor: '#38BDF8',
    position: { x: 0.66, y: -0.02 },
    facts: [
      { label: '蝴蝶大翅膀', value: '一共四块蓝色太阳板，像停在红沙上的大蝴蝶' },
      { label: '神奇激光眼', value: '射出小小激光点化红石头，分析它的成分' },
      { label: '爬坡超厉害', value: '六个轮子能像螃蟹一样横着走，还会抬腿脱困' },
    ],
    experiment: {
      id: 'mars-laser',
      buttonLabel: '发射激光咔嚓拍红石头',
      activeHint:
        '咻、咔嚓！祝融火星车射出亮绿激光束点中火星红石头，闪光拍照分析成功！',
    },
  },
  {
    id: 'space-telescope',
    zone: 'deep',
    term: {
      zh: '太空望远镜',
      pinyin: 'tài kōng wàng yuǎn jìng',
      en: 'Telescope',
      phonetic: '/ˈtelɪskoʊp/',
      memoryTip: '飞到太空看最远星星的大眼睛叫 Telescope！',
    },
    shortTitle: '由十八片金色蜂巢镜片组成的宇宙大眼睛',
    storyZh:
      '地球上的大气层像一层毛玻璃，看太远的星星会模糊。于是科学家造了一只超级巨大的太空望远镜，把它送到遥远深空里！它的主镜由十八片六角形的金色镜子拼成，好像一朵发光的大蜂巢。只要它睁开眼睛，连刚出生的小星云和最老的星星都能拍得清清楚楚！',
    primaryColor: '#FACC15',
    accentColor: '#A855F7',
    position: { x: 0.74, y: -0.42 },
    facts: [
      { label: '蜂巢大镜面', value: '一共由 18 片六角形镀金小镜子拼在一起' },
      { label: '防晒小伞垫', value: '身子底下有五层银色大遮阳膜挡住太阳热量' },
      { label: '住得多遥远', value: '停在距离地球 150 万公里的安静深空里' },
    ],
    experiment: {
      id: 'mirror-bloom',
      buttonLabel: '展开十八片金色蜂巢镜',
      activeHint:
        '哇！十八片金色蜂巢镜片齐齐绽放闪光，把远处彩色的星光宝宝全收进镜头里！',
    },
  },
  {
    id: 'return-capsule',
    zone: 'reentry',
    term: {
      zh: '返回舱',
      pinyin: 'fǎn huí cāng',
      en: 'Capsule',
      phonetic: '/ˈkæpsjuːl/',
      memoryTip: '坐着大降落伞把宇航员安全带回家的座舱叫 Capsule！',
    },
    shortTitle: '不怕高温考验撑开大降落伞回家的安全小铃铛',
    storyZh:
      '工作结束要回家啦！宇航员坐进像一只大铃铛一样的返回舱里，冲进地球厚厚的空气层。外面会像流星一样擦出亮光，但结实的防热衣保护里面凉爽又安全！离地面十公里时，舱顶砰地弹出一朵超级大的红白条纹降落伞，晃晃悠悠像蒲公英一样轻轻落地！',
    primaryColor: '#F43F5E',
    accentColor: '#F8FAFC',
    position: { x: 0.48, y: 0.36 },
    facts: [
      { label: '红白大伞花', value: '主降落伞撑开面积相当于三套大房子那么宽' },
      { label: '不怕发烫衣', value: '外层穿了耐高温防热衣，能挡住上千度热气' },
      { label: '贴地缓冲垫', value: '快着陆前底盘喷一下小火箭，软软停在草地上' },
    ],
    experiment: {
      id: 'chute-open',
      buttonLabel: '砰地打开红白大降落伞',
      activeHint:
        '砰！巨大漂亮的红白条纹降落伞轰然绽开，带着返回舱平平安安晃回地球啦！',
    },
  },
];

export const ROCKET_QUIZZES: SpaceQuizItem[] = [
  {
    id: 'rocket-quiz-liftoff',
    project: 'rocket',
    questionZh: '哪一个大力士能喷出橘色大火舌，倒数三二一把宇宙飞船推上蓝天？',
    targetId: 'launch-rocket',
    options: ['launch-rocket', 'return-capsule', 'satellite'],
    successSpeechZh: '答对啦！运载火箭就是喷火升空的超级大力士！',
  },
  {
    id: 'rocket-quiz-spacesuit',
    project: 'rocket',
    questionZh: '小宇航员飘到太空外面散步时，必须穿上哪件自带氧气背包的保护衣？',
    targetId: 'spacesuit',
    options: ['spacesuit', 'space-station', 'lunar-rover'],
    successSpeechZh: '真聪明！宇航服就像一只背在身上的微型太空小房子！',
  },
  {
    id: 'rocket-quiz-station',
    project: 'rocket',
    questionZh: '哪座长着金色大翅膀的天空大房子，能让宇航员在里面飘着睡觉和做实验？',
    targetId: 'space-station',
    options: ['space-station', 'space-telescope', 'satellite'],
    successSpeechZh: '太棒啦！这就是绕着地球飞翔的中国空间站！',
  },
  {
    id: 'rocket-quiz-lunar',
    project: 'rocket',
    questionZh: '谁长着两个耳朵小翅膀和六个大轮子，在银白月亮沙地上慢慢探测月石？',
    targetId: 'lunar-rover',
    options: ['lunar-rover', 'mars-rover', 'launch-rocket'],
    successSpeechZh: '找对啦！玉兔月球车正在月亮背面勤劳工作呢！',
  },
  {
    id: 'rocket-quiz-telescope',
    project: 'rocket',
    questionZh: '谁长着十八片像金色蜂巢一样的大眼睛，能飞在深空看清远方的星星？',
    targetId: 'space-telescope',
    options: ['space-telescope', 'mars-rover', 'satellite'],
    successSpeechZh: '真厉害！太空望远镜的金色蜂巢眼睛看宇宙超级清楚！',
  },
  {
    id: 'rocket-quiz-return',
    project: 'rocket',
    questionZh: '探险结束要回家时，谁会砰地撑开红白大降落伞把宇航员带回地球？',
    targetId: 'return-capsule',
    options: ['return-capsule', 'launch-rocket', 'spacesuit'],
    successSpeechZh: '答对啦！返回舱撑开红白大降落伞安全回家啦！',
  },
];
