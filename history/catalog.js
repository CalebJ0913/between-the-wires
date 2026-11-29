// Bibliography, interpretation and image provenance stay together.
export const artifacts={
 codebook:{
  label:'码本',tag:'A',kind:'历史原页',date:'1872 · 上海',title:'《电报新书》：让汉字进入电报系统',
  image:'./history/codebook-1872.jpg',alt:'1872年《电报新书》数字化第13幅，汉字与四位数码排列成格，部分部首用红圈标示。',
  // Rectangles use left, top, width and height as fractions of the original scan.
  // The upper part of each cell holds the code and the lower part holds the character.
  targets:[
   {id:'one',label:'一',result:'一 → 0001。格子上方印着「〇〇〇一」。',rect:[694/800,42/1152,65/800,59/1152]},
   {id:'ding',label:'丁',result:'丁 → 0002。格子上方印着「〇〇〇二」。',rect:[694/800,102/1152,65/800,53/1152]}
  ],
  caption:'S. A. Viguier（威基謁），《电报新书》，上海，同治十一年（1872）；丹麦皇家图书馆数字化第13幅的局部。',
  paragraphs:[
   '这页按由右到左、由上到下的顺序排列字码，展示 0001—0200 的对应关系；红圈标示部分部首。原页直接呈现了汉字如何被转换为可传输的数字代码。',
   '在原页右上角，每格上方写着四位数码，下方是对应的汉字。发送者查字得码，接收者按同一版本从数码查回汉字。这里的编码是表示文字的方法，不等于加密。',
   '这本1872年出版的书承接早期汉字电码编制工作。它适合表现“既有通信技术怎样适配汉字”，而不是将汉字的使用描绘成被动接受。'
  ],
  limit:'本件为1872年《电报新书》，不是1871年《电报书籍》。样机把同一张已核对原页重复铺在码本模型中，未复原真实对页及装订；不主张1919年报馆仍使用这一版本。',
  credit:'图像：丹麦皇家图书馆藏本，经 Wikimedia Commons 转载的历史原页局部；Commons 标注为公有领域。扫描内容未改写，模型纸面仅受场景光照影响。',
  sources:[
   {label:'馆藏原件 · 丹麦皇家图书馆',url:'https://permalink.kb.dk/permalink/2006/manus/340/eng/13/'},
   {label:'图像来源与授权 · Wikimedia Commons',url:'https://commons.wikimedia.org/wiki/File:Obsolete_chinese_telegraph_code.jpg'},
   {label:'研究 · Zhang，《The grammar of the telegraph in the Late Qing》',url:'https://doi.org/10.1080/17535654.2018.1540191'}
  ],
  downloads:[{file:'codebook-1872.jpg',url:'https://upload.wikimedia.org/wikipedia/commons/9/97/Obsolete_chinese_telegraph_code.jpg'}]
 },
 network:{
  label:'线路图',tag:'B',kind:'据史料重绘',date:'1871 · 上海与国际电报',title:'从上海接入国际电报网络',
  image:'./history/network-1871.svg',alt:'依据文献重绘的1871年节点关系图，上海连接香港和长崎；虚线文字指向更远的国际网络。',
  caption:'依据朱争平《老上海的电信》所列线路与开通时间重绘；本图为现代展陈图，不是清代原地图。',
  paragraphs:[
   '1871年4月18日，大北公司开通上海至香港的电报水线；同年8月，沪崎水线从大戢山岛接至上海。这两条连接构成图中可核实的主干。',
   '该文记述，上海通信北经日本与俄国相通、南经香港与欧美相连。图中虚线仅表示进一步的网络联系，没有补画未经逐段核实的海缆。',
   '国际线路提供通信条件，汉字码本解决文字表示问题。把线路和码本放在同一展区，能说明基础设施与语言适配需要共同发挥作用。'
  ],
  limit:'这是节点关系示意，非按比例地图，也不表示海底电缆的精确铺设轨迹。底座上连接两个时代的电线另属展陈隐喻，不是这张线路图的地理延长线。',
  credit:'重绘：本项目；事实依据为上海市民政局刊载的朱争平《老上海的电信》（2016-12-06）。',
  sources:[{label:'线路与日期依据 ·《老上海的电信》',url:'https://mzj.sh.gov.cn/lnb-wsws/20200518/MZ_LNB12_14416.html'}],
  downloads:[]
 },
 newspaper:{
  label:'报纸',tag:'C',kind:'历史原页',date:'1919年5月4日 · 第16596号',title:'《申报》：电文进入公开的报纸版面',
  image:'./history/shenbao-n6.jpg',alt:'1919年5月4日《申报》第七版扫描，含题为皖人主撤倪嗣沖電的条目及各地通信。',
  targets:[
   {id:'telegram',label:'定位电文',result:'《皖人主撤倪嗣沖電》。从上往下读，第七版这处竖排标题以「電」字收尾。',rect:[903/1560,924/2399,35/1560,229/2399]}
  ],
  caption:'《申报》，1919年5月4日，第16596号，第七版（数字阅读器 n6）。页顶保留日期与“（七）”版次。',
  alternate:{image:'./history/shenbao-n0.jpg',label:'查看报头核验页',alt:'同一期《申报》头版，报头可见 Shanghai, Sunday, May 4, 1919 和 No. 16,596。',caption:'同一期头版（数字阅读器 n0）。英文报头明确标示 May 4, 1919 与 No. 16,596，用于核验期次。'},
  paragraphs:[
   '第七版可辨认题为《皖人主撤倪嗣沖電》的条目，也可见“南京快信”“地方通信”等栏目。它让观众看到电文与其他来稿一起进入报纸的真实版面。',
   'Rong Wu 的研究指出，通电可发往多个接收端，包括新闻机构，再经报纸扩散。这支持“电报通信—报纸传播”的联系，但不等于证明本页所有内容都经电报传来。',
   '样机里的收报台、编辑桌和报纸架，将通信、编辑和公开传播拆成可理解的步骤；实际报馆的内部安排和该条电文的完整流转，仍不能仅由这一页推出。'
  ],
  limit:'原报标题按可辨字转录，正文未作全文校勘。此为5月4日当日出版的报纸，不能据此声称它已报道当天下午发生的北京学生行动。场景也不复原《申报》馆的实测室内布局。',
  credit:'原报：1919年《申报》；数字影像：Internet Archive，Shenbao Archive，条目 shenbao-1919.05-116。原始历史报纸为公有领域材料；本地保存阅读器提供的页面JPEG，未用AI改写文字。',
  sources:[
   {label:'历史原报 · 第七版扫描',url:'https://archive.org/details/shenbao-1919.05-116/page/n6/mode/1up'},
   {label:'同一期报头 · 日期与期号',url:'https://archive.org/details/shenbao-1919.05-116/page/n0/mode/1up'},
   {label:'研究 · Rong Wu，通电、媒体与公共舆论（2023）',url:'https://doi.org/10.1017/S0026749X22000609'}
  ],
  downloads:[
   {file:'shenbao-n6.jpg',url:'https://ia600708.us.archive.org/BookReader/BookReaderImages.php?id=shenbao-1919.05-116&itemPath=%2F4%2Fitems%2Fshenbao-1919.05-116&server=ia600708.us.archive.org&page=n6&scale=3&rotate=0'},
   {file:'shenbao-n0.jpg',url:'https://archive.org/download/shenbao-1919.05-116/page/n0.jpg'}
  ]
 }
};
