import type {
  GalaxyLandmark,
  ScaleStep,
  SpaceQuizItem,
} from '../../types/space';

export const GALAXY_SCALE_STEPS: ScaleStep[] = [
  {
    id: 'earth',
    stepNumber: 1,
    titleZh: '地球家园',
    enWord: 'Earth',
    pinyin: 'dì qiú jiā yuán',
    analogyZh:
      '如果把整个银河系比作超级大风车，我们的地球就像一颗蓝色小水珠，安安静静住在风车手臂的温暖角落里！',
    cameraZoom: 3.1,
    focusTargetId: 'orion-arm',
  },
  {
    id: 'solar-system',
    stepNumber: 2,
    titleZh: '太阳系大家庭',
    enWord: 'Solar System',
    pinyin: 'tài yáng xì dà jiā tíng',
    analogyZh:
      '镜头往外拉一拉，地球和太阳公公、八大行星伙伴组成太阳系，好像大操场上摆着的一只旋转小盘子！',
    cameraZoom: 2.05,
    focusTargetId: 'orion-arm',
  },
  {
    id: 'orion-arm',
    stepNumber: 3,
    titleZh: '猎户座旋臂街区',
    enWord: 'Orion Arm',
    pinyin: 'liè hù zuò xuán bì jiē qū',
    analogyZh:
      '再往宇宙高空飞呀飞，太阳系这个小盘子，原来正停在银河大城市的一条闪亮街道上，它叫猎户座旋臂！',
    cameraZoom: 1.38,
    focusTargetId: 'orion-arm',
  },
  {
    id: 'milky-way',
    stepNumber: 4,
    titleZh: '银河系超级大风车',
    enWord: 'Milky Way',
    pinyin: 'yín hé xì chāo jí dà fēng chē',
    analogyZh:
      '哇！飞到银河系外面回头看，上千亿颗星星手拉手一起转圈圈，整座银河系就像一只巨大又发光的超级大风车！',
    cameraZoom: 0.9,
  },
];

export const GALAXY_LANDMARKS: GalaxyLandmark[] = [
  {
    id: 'black-hole',
    term: {
      zh: '银心大黑洞',
      pinyin: 'yín xīn dà hēi dòng',
      en: 'Black Hole',
      phonetic: '/blæk həʊl/',
      memoryTip: '黑黑的大洞洞叫 Black Hole，吸力强到连光都逃不掉！',
    },
    shortTitle: '吃光不吐骨头的超级引力大胃王',
    storyZh:
      '在银河系最中心，住着一个名叫人马座 A 星的超级大黑洞。它的胃口大得惊人，附近的星光、气体和调皮小星星靠得太近，就会被它一口吞进肚子里。不过别担心，我们的太阳系离它特别特别远，一点儿也不会被吸走！',
    position: { x: 0, y: 0 },
    color: '#A855F7',
    glowColor: 'rgba(168, 85, 247, 0.78)',
    facts: [
      { label: '体重有多重', value: '像 400 万个太阳叠在一起' },
      { label: '吞咽小秘密', value: '吸住光线时四周会亮起金橘色光环' },
      { label: '安全距离', value: '离地球足足有 2 万 6 千光年远' },
    ],
    experiment: {
      id: 'blackhole-bend',
      buttonLabel: '发射彩色光线看弯曲',
      activeHint:
        '快看！彩色光线靠近银心大黑洞时，像滑滑梯一样拐着弯绕起了圈圈！',
    },
  },
  {
    id: 'orion-arm',
    term: {
      zh: '太阳系的家',
      pinyin: 'tài yáng xì de jiā',
      en: 'Orion Arm',
      phonetic: '/əˈraɪən ɑːrm/',
      memoryTip: '猎户座的手臂叫 Orion Arm，太阳和地球就住在这里！',
    },
    shortTitle: '我们在银河系里的温暖小窝',
    storyZh:
      '快看这个闪闪发亮的金色双圈标记，这里就是太阳系和地球在银河系里的家，叫做猎户座旋臂。太阳公公带着地球和行星伙伴，一边自己转圈，一边沿着这条星光大道慢慢往前散步。在热闹的银河系里，这里是一处安静又安全的温暖好街区！',
    position: { x: -0.44, y: 0.44 },
    color: '#FFB703',
    glowColor: 'rgba(255, 183, 3, 0.88)',
    isHome: true,
    facts: [
      { label: '散步速度', value: '每秒飞跑 220 公里，比超音速飞机快百倍' },
      { label: '绕银河一圈', value: '大约要走 2 亿 3 千万年才能转完一圈' },
      { label: '街区环境', value: '远离闹哄哄的银心，阳光温和正适合生命' },
    ],
    experiment: {
      id: 'home-beacon',
      buttonLabel: '点亮家园定位灯塔',
      activeHint:
        '滴滴！温暖的金色波纹从太阳系小窝荡开，一眼就能认出地球的家在哪里！',
    },
  },
  {
    id: 'nebula',
    term: {
      zh: '创生星云',
      pinyin: 'chuàng shēng xīng yún',
      en: 'Nebula',
      phonetic: '/ˈnebjələ/',
      memoryTip: '彩色的太空云朵就是 Nebula，是星星宝宝的摇篮！',
    },
    shortTitle: '像彩色棉花糖一样的星星宝宝摇篮',
    storyZh:
      '太空中飘着许多又软又大的彩色云朵，它们不是水汽做的，而是宇宙尘埃和发光气体组成的星云。风一推、引力一拉，彩色云团越聚越紧，里面就会砰地亮出一颗颗崭新的星星宝宝！所以大家把星云叫做星星诞生的摇篮。',
    position: { x: 0.42, y: 0.22 },
    color: '#F472B6',
    glowColor: 'rgba(244, 114, 182, 0.82)',
    facts: [
      { label: '云朵色彩', value: '粉红、紫罗兰和天蓝色像梦幻棉花糖' },
      { label: '主要本领', value: '把气体和灰尘捏成团，生出闪亮小恒星' },
      { label: '体积大小', value: '一朵大星云能装下几千个太阳系' },
    ],
    experiment: {
      id: 'nebula-birth',
      buttonLabel: '揉捏星云诞生星星宝宝',
      activeHint:
        '呼呼！粉色与蓝色的彩色星云旋涡聚拢起来，砰地亮出新生的星星宝宝！',
    },
  },
  {
    id: 'spiral-arms',
    term: {
      zh: '银河旋臂',
      pinyin: 'yín hé xuán bì',
      en: 'Spiral Arms',
      phonetic: '/ˈspaɪrəl ɑːrmz/',
      memoryTip: '螺旋形的大手臂叫 Spiral Arms，像发光的风车叶片！',
    },
    shortTitle: '四条缀满亮晶晶星星的大风车手臂',
    storyZh:
      '从宇宙高空往下看，银河系舒展着四条长长的弧形大手臂，一起优雅地盘旋着，好像彩色大风车的叶片。手臂上挤满了年轻又热情的蓝白色亮星，把整条道路照得金光闪闪！夏天夜晚在乡下抬头看见的银河光带，就是我们侧着看手臂的样子。',
    position: { x: -0.58, y: -0.18 },
    color: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.84)',
    facts: [
      { label: '手臂数量', value: '主要有 4 条长长的螺旋大光带' },
      { label: '住着谁呀', value: '年轻的蓝白大星星和彩云最喜欢住这儿' },
      { label: '风车宽度', value: '从这头飞到另一头大约 10 万光年' },
    ],
    experiment: {
      id: 'spiral-wave',
      buttonLabel: '点亮四条旋臂星光波',
      activeHint:
        '哇！璀璨的能量光波沿着四条风车大手臂一路奔跑闪耀！',
    },
  },
  {
    id: 'star-cluster',
    term: {
      zh: '球状星团',
      pinyin: 'qiú zhuàng xīng tuán',
      en: 'Star Cluster',
      phonetic: '/stɑːr ˈklʌstər/',
      memoryTip: '星星聚成一团球叫 Star Cluster，像发光蒲公英！',
    },
    shortTitle: '几十万颗星星聚在一起的发光蒲公英球',
    storyZh:
      '有些老爷爷星星特别喜欢热闹，几十万颗甚至上百万颗抱在一起，挤成一颗圆滚滚的金色大球。远远望过去，它就像挂在夜空里的毛茸茸发光蒲公英！这些星星手牵手飞了上百亿年，从来都不散开。',
    position: { x: 0.36, y: -0.42 },
    color: '#FDE047',
    glowColor: 'rgba(253, 224, 71, 0.82)',
    facts: [
      { label: '星星数量', value: '一团里面挤着 10 万到 100 万颗星星' },
      { label: '年龄多大', value: '银河系里最早出生的老爷爷星星群' },
      { label: '抱团模样', value: '越靠近球心星星越密集，亮成金球' },
    ],
    experiment: {
      id: 'cluster-bloom',
      buttonLabel: '吹动蒲公英星星球',
      activeHint:
        '千万颗金色星星在球团里一齐闪烁跳动，像发光的蒲公英轻盈飞舞！',
    },
  },
  {
    id: 'supernova',
    term: {
      zh: '超新星',
      pinyin: 'chāo xīn xīng',
      en: 'Supernova',
      phonetic: '/ˌsuːpərˈnəʊvə/',
      memoryTip: '超级大爆发的新星星叫 Supernova，是最亮宇宙烟花！',
    },
    shortTitle: '大星星谢幕时绽放的宇宙超级烟花',
    storyZh:
      '当一颗特别巨大、特别重的星星把燃料烧完时，它会轰隆一声绽放出无比耀眼的光芒，比几亿个太阳加起来还要亮！这场宇宙超级烟花还会把体内的金子、铁和钙撒向太空。其实我们身体和积木小汽车里的金属，很多都来自远古的超新星礼物！',
    position: { x: -0.22, y: -0.54 },
    color: '#FB7185',
    glowColor: 'rgba(251, 113, 133, 0.86)',
    facts: [
      { label: '烟花亮度', value: '爆发瞬间能亮过一整座小星系' },
      { label: '礼物清单', value: '向太空撒出制造地球和岩石的宝贝材料' },
      { label: '烟花花环', value: '炸开后会留下彩色气泡一样的发光云环' },
    ],
    experiment: {
      id: 'supernova-boom',
      buttonLabel: '绽放宇宙超级烟花',
      activeHint:
        '砰！多层彩虹冲击波烟花向四周飞速炸开，照亮了整片宇宙！',
    },
  },
  {
    id: 'pulsar',
    term: {
      zh: '脉冲星',
      pinyin: 'mài chōng xīng',
      en: 'Pulsar',
      phonetic: '/ˈpʌlsɑːr/',
      memoryTip: '像心跳脉搏一样眨眼的星星叫 Pulsar，是宇宙小灯塔！',
    },
    shortTitle: '滴答闪烁不停转圈的宇宙小灯塔',
    storyZh:
      '超新星放完大烟花后，中心有时会留下一颗只有城市那么小、却重得惊人的小陀螺星星。它转得比电风扇快几百倍，头尾两端还喷出两道亮光！光束像海边灯塔一样转呀转，每扫过地球一次，就送来一声准时的滴答信号。',
    position: { x: 0.06, y: 0.62 },
    color: '#2DD4BF',
    glowColor: 'rgba(45, 212, 191, 0.86)',
    facts: [
      { label: '小小身板', value: '直径大约只有 20 公里，像一座小城市' },
      { label: '旋转速度', value: '转得最快的每秒钟能旋转几百圈' },
      { label: '特别本领', value: '脉冲节奏超级准，像宇宙大时钟' },
    ],
    experiment: {
      id: 'pulsar-beam',
      buttonLabel: '启动灯塔双束射线',
      activeHint:
        '滴答、滴答！宇宙小灯塔飞快转起双束青色光柱，伴着节拍闪闪发光！',
    },
  },
  {
    id: 'andromeda',
    term: {
      zh: '仙女座星系',
      pinyin: 'xiān nǚ zuò xīng xì',
      en: 'Andromeda Galaxy',
      phonetic: '/ænˈdrɒmɪdə ˈɡæləksi/',
      memoryTip: '银河系远方的好朋友邻居叫 Andromeda Galaxy！',
    },
    shortTitle: '银河系远方的好朋友邻居星系',
    storyZh:
      '把望远镜伸到银河系外面，看一看遥远天空右上角，那里住着我们最有名的大邻居仙女座星系！它和银河系一样是个美丽的发光大风车，甚至比银河系还大一号。更奇妙的是，它俩正慢慢靠近，几十亿年后还会手拉手抱在一起！',
    position: { x: 0.88, y: -0.68 },
    color: '#818CF8',
    glowColor: 'rgba(129, 140, 248, 0.84)',
    facts: [
      { label: '邻居有多远', value: '离银河系大约有 250 万光年远' },
      { label: '星系体型', value: '比银河系还要大，住着约一万亿颗星星' },
      { label: '未来约定', value: '正在缓缓向我们飘来，想和银河系抱抱' },
    ],
    experiment: {
      id: 'andromeda-signal',
      buttonLabel: '向邻居星系发星光问候',
      activeHint:
        '嗡嗡！紫蓝色的星光问候波飞向仙女座大风车，好朋友也闪亮回应啦！',
    },
  },
];

export const GALAXY_QUIZZES: SpaceQuizItem[] = [
  {
    id: 'galaxy-quiz-home',
    project: 'galaxy',
    questionZh: '太阳系和地球在银河系里的温暖小窝住在哪里？',
    targetId: 'orion-arm',
    options: ['orion-arm', 'black-hole', 'andromeda'],
    successSpeechZh:
      '答对啦！太阳系就住在猎户座旋臂这条闪亮又安全的小街道上！',
  },
  {
    id: 'galaxy-quiz-blackhole',
    project: 'galaxy',
    questionZh: '谁住在银河系最中心，是个吃光不吐骨头的超级引力大胃王？',
    targetId: 'black-hole',
    options: ['black-hole', 'pulsar', 'star-cluster'],
    successSpeechZh:
      '真聪明！银心大黑洞吸力超强，连光线靠太近也会被吃掉！',
  },
  {
    id: 'galaxy-quiz-nebula',
    project: 'galaxy',
    questionZh: '哪个奇观像彩色棉花糖一样，是诞生星星宝宝的摇篮？',
    targetId: 'nebula',
    options: ['nebula', 'supernova', 'spiral-arms'],
    successSpeechZh:
      '太棒了！创生星云就是五彩斑斓的星星宝宝摇篮！',
  },
  {
    id: 'galaxy-quiz-supernova',
    project: 'galaxy',
    questionZh: '大星星谢幕时绽放、还会把金子和铁撒向太空的宇宙超级烟花是谁？',
    targetId: 'supernova',
    options: ['supernova', 'nebula', 'star-cluster'],
    successSpeechZh:
      '找对啦！超新星爆发就像宇宙里最亮丽的大烟花！',
  },
  {
    id: 'galaxy-quiz-pulsar',
    project: 'galaxy',
    questionZh: '哪颗小星星转得飞快，会像海边灯塔一样滴答射出两束光？',
    targetId: 'pulsar',
    options: ['pulsar', 'black-hole', 'orion-arm'],
    successSpeechZh:
      '真厉害！脉冲星就像准时滴答发光的宇宙小灯塔！',
  },
  {
    id: 'galaxy-quiz-andromeda',
    project: 'galaxy',
    questionZh: '谁是银河系远方外面的好朋友邻居星系，以后还要和银河系抱抱？',
    targetId: 'andromeda',
    options: ['andromeda', 'spiral-arms', 'star-cluster'],
    successSpeechZh:
      '哇！你找到了好朋友仙女座星系！小宇航员真了不起！',
  },
];
