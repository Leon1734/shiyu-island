(function (root) {
  'use strict';

  const kinds = {
    polyphone: '多音字',
    norm: '现代规范音',
    misread: '易读错',
    caution: '注音提醒',
  };

  const entries = {
    p02: [
      { scope: 'line', line: 1, index: 0, char: '曲', reading: 'qū', avoid: 'qǔ', word: '曲项', kind: 'polyphone', reason: '这里指弯着脖子，像“弯曲”的“曲”，不读歌曲的 qǔ。' },
    ],
    p04: [
      { scope: 'title', line: null, index: 1, char: '鹳', reading: 'guàn', avoid: 'guān', word: '鹳雀楼', kind: 'misread', reason: '鹳是一种水鸟的名字，读第四声 guàn，常易误读为 guān。' },
      { scope: 'line', line: 3, index: 0, char: '更', reading: 'gèng', avoid: 'gēng', word: '更上', kind: 'polyphone', reason: '这里表示“再、更加”，像“更好”，不读更换的 gēng。' },
    ],
    p05: [
      { scope: 'line', line: 2, index: 3, char: '露', reading: 'lù', avoid: 'lòu', word: '才露', kind: 'norm', reason: '诗词诵读多用书面读音 lù，表示显露出来；口语里另有 lòu 的读法。' },
    ],
    p07: [
      { scope: 'line', line: 0, index: 6, char: '斜', reading: 'xié', avoid: 'xiá', word: '石径斜', kind: 'norm', reason: '现代通用规范读 xié，形容山路弯斜；古诗押韵中偶见 xiá 的旧读。' },
    ],
    p08: [
      { scope: 'line', line: 0, index: 1, char: '长', reading: 'zhǎng', avoid: 'cháng', word: '草长', kind: 'polyphone', reason: '这里指青草生长，像“长大”，不读长短的 cháng。' },
      { scope: 'line', line: 1, index: 1, char: '堤', reading: 'dī', avoid: 'tí', word: '拂堤', kind: 'misread', reason: '指河岸边的土堤，读第一声 dī，不要误读为 tí。' },
    ],
    p11: [
      { scope: 'line', line: 0, index: 0, char: '朝', reading: 'zhāo', avoid: 'cháo', word: '朝辞', kind: 'polyphone', reason: '这里指早晨，像“朝阳”，不读朝向的 cháo。' },
      { scope: 'line', line: 1, index: 6, char: '还', reading: 'huán', avoid: 'hái', word: '一日还', kind: 'polyphone', reason: '这里表示返回、回来，像“归还”，不读还有的 hái。' },
      { scope: 'line', line: 3, index: 5, char: '重', reading: 'chóng', avoid: 'zhòng', word: '万重山', kind: 'polyphone', reason: '形容山峦一层又一层，像“重复”，不读轻重的 zhòng。' },
    ],
    p12: [
      { scope: 'line', line: 0, index: 6, char: '行', reading: 'xíng', avoid: 'háng', word: '将欲行', kind: 'polyphone', reason: '这里指乘船远行，像“出行”，不读行列的 háng。' },
    ],
    p13: [
      { scope: 'line', line: 0, index: 4, char: '为', reading: 'wéi', avoid: 'wèi', word: '为异客', kind: 'caution', reason: '在这里作“成为、作为”讲，通用诵读多读第二声 wéi（像“成为”）。' },
      { scope: 'line', line: 3, index: 4, char: '少', reading: 'shǎo', avoid: 'shào', word: '少一人', kind: 'polyphone', reason: '这里表示缺少、不多，像“多少”，不读年少的 shào。' },
    ],
    p15: [
      { scope: 'line', line: 0, index: 2, char: '数', reading: 'shù', avoid: 'shǔ', word: '数枝梅', kind: 'polyphone', reason: '这里表示几枝、若干，读第四声 shù，不读数数的 shǔ。' },
      { scope: 'line', line: 3, index: 0, char: '为', reading: 'wèi', avoid: 'wéi', word: '为有', kind: 'polyphone', reason: '这里表示“因为”，像“因为、为了”，读第四声 wèi。' },
    ],
    p18: [
      { scope: 'line', line: 0, index: 0, char: '少', reading: 'shào', avoid: 'shǎo', word: '少小', kind: 'polyphone', reason: '这里指年纪轻，像“少年”，不读多少的 shǎo。' },
      { scope: 'line', line: 1, index: 6, char: '衰', reading: 'shuāi', avoid: 'cuī', word: '鬓毛衰', kind: 'norm', reason: '现代通用规范读 shuāi，指头发疏落变白；古读偶作 cuī。' },
    ],
    p19: [
      { scope: 'line', line: 2, index: 1, char: '行', reading: 'xíng', avoid: 'háng', word: '临行', kind: 'polyphone', reason: '指快要出行离家，像“旅行”，不读行列的 háng。' },
      { scope: 'line', line: 2, index: 4, char: '缝', reading: 'féng', avoid: 'fèng', word: '密密缝', kind: 'polyphone', reason: '这里是动作“缝补”，像“缝衣服”，读第二声 féng，不读缝隙的 fèng。' },
    ],
    p20: [
      { scope: 'line', line: 1, index: 1, char: '行', reading: 'háng', avoid: 'xíng', word: '一行白鹭', kind: 'polyphone', reason: '这里指排成一列，像“排列成行”，读 háng，不读行走的 xíng。' },
      { scope: 'line', line: 3, index: 1, char: '泊', reading: 'bó', avoid: 'pō', word: '门泊', kind: 'polyphone', reason: '这里指停船靠岸，像“停泊”，不读湖泊的 pō。' },
    ],
    p21: [
      { scope: 'title', line: null, index: 1, char: '柴', reading: 'zhài', avoid: 'chái', word: '鹿柴', kind: 'polyphone', reason: '这里是地名，同“寨”（栅栏围成的地方），读 zhài，不读柴火的 chái。' },
    ],
    p23: [
      { scope: 'line', line: 0, index: 0, char: '横', reading: 'héng', avoid: 'hèng', word: '横看', kind: 'polyphone', reason: '指从正面横向看，像“横竖”，读第二声 héng，不读蛮横的 hèng。' },
    ],
    p25: [
      { scope: 'line', line: 0, index: 3, char: '当', reading: 'dāng', avoid: 'dàng', word: '日当午', kind: 'polyphone', reason: '表示正值、正当，像“当时”，读第一声 dāng，不读当作的 dàng。' },
    ],
    p26: [
      { scope: 'line', line: 0, index: 0, char: '解', reading: 'jiě', avoid: 'xiè', word: '解落', kind: 'polyphone', reason: '这里表示能够、懂得，读 jiě。' },
      { scope: 'line', line: 3, index: 4, char: '斜', reading: 'xié', avoid: 'xiá', word: '万竿斜', kind: 'norm', reason: '现代通用规范读 xié，形容风吹竹子倾斜。' },
    ],
    p29: [
      { scope: 'line', line: 2, index: 4, char: '子', reading: 'zi', avoid: 'zǐ', word: '燕子', kind: 'misread', reason: '“燕子”中的“子”读轻声 zi，连读更自然轻快。' },
    ],
    p30: [
      { scope: 'line', line: 0, index: 4, char: '尽', reading: 'jìn', avoid: 'jǐn', word: '高飞尽', kind: 'caution', reason: '在这里表示飞完、消失（同“白日依山尽”），通用诵读多读第四声 jìn。' },
    ],
  };

  const anthologyEntries = {
    t001: [
      { scope: 'title', line: null, index: 0, char: '将', reading: 'qiāng', avoid: 'jiāng', word: '将进酒', kind: 'polyphone', reason: '汉乐府旧题中“将”读 qiāng，意思是“请”，不读将来的 jiāng。' },
      { scope: 'line', line: 3, index: 0, char: '朝', reading: 'zhāo', avoid: 'cháo', word: '朝如青丝', kind: 'caution', reason: '这里指早晨，与下句“暮”相对，通用诵读多读 zhāo。' },
      { scope: 'line', line: 7, index: 4, char: '还', reading: 'huán', avoid: 'hái', word: '还复来', kind: 'polyphone', reason: '这里表示回来、返回，像“归还”，不读还有的 hái。' },
    ],
    t002: [
      { scope: 'title', line: null, index: 1, char: '塞', reading: 'sài', avoid: 'sāi', word: '出塞', kind: 'polyphone', reason: '这里指边界要塞，像“边塞”，读 sài，不读堵塞的 sāi。' },
      { scope: 'line', line: 1, index: 6, char: '还', reading: 'huán', avoid: 'hái', word: '人未还', kind: 'caution', reason: '这里表示征人还未归来，通用诵读多读第二声 huán。' },
      { scope: 'line', line: 2, index: 5, char: '将', reading: 'jiàng', avoid: 'jiāng', word: '飞将', kind: 'caution', reason: '指领兵的将领，读第四声 jiàng（像“大将”），不读 jiāng。' },
      { scope: 'line', line: 3, index: 1, char: '教', reading: 'jiào', avoid: 'jiāo', word: '不教', kind: 'polyphone', reason: '这里表示“令、让”，读第四声 jiào，不读教书的 jiāo。' },
    ],
    t008: [
      { scope: 'title', line: null, index: 0, char: '泊', reading: 'bó', avoid: 'pō', word: '泊秦淮', kind: 'caution', reason: '这里指停船靠岸，像“停泊”，读 bó，不读湖泊的 pō。' },
      { scope: 'line', line: 0, index: 1, char: '笼', reading: 'lǒng', avoid: 'lóng', word: '烟笼寒水', kind: 'caution', reason: '这里指笼罩，像“笼罩”，通用诵读多读第三声 lǒng。' },
      { scope: 'line', line: 1, index: 1, char: '泊', reading: 'bó', avoid: 'pō', word: '夜泊秦淮', kind: 'caution', reason: '表示夜晚把船停靠在岸边，读 bó。' },
    ],
    t027: [
      { scope: 'line', line: 4, index: 5, char: '塞', reading: 'sè', avoid: 'sāi', word: '冰塞川', kind: 'caution', reason: '这里是书面语“阻塞”的意思，读第四声 sè，不读 sāi。' },
      { scope: 'line', line: 5, index: 3, char: '行', reading: 'háng', avoid: 'xíng', word: '太行', kind: 'caution', reason: '“太行”是山名，专名固定读 háng，不读行走的 xíng。' },
    ],
    t031: [
      { scope: 'line', line: 3, index: 1, char: '怆', reading: 'chuàng', avoid: 'cāng', word: '怆然', kind: 'misread', reason: '“怆”读 chuàng（悲伤的样子），容易受半边字影响误读为 cāng。' },
    ],
    t039: [
      { scope: 'title', line: null, index: 3, char: '泊', reading: 'bó', avoid: 'pō', word: '枫桥夜泊', kind: 'caution', reason: '指夜晚停船在枫桥边，读 bó，不读湖泊的 pō。' },
    ],
    t124: [
      { scope: 'line', line: 3, index: 1, char: '卷', reading: 'juǎn', avoid: 'juàn', word: '漫卷诗书', kind: 'polyphone', reason: '这里是动词“卷起、收拢”，读第三声 juǎn，不读书卷的 juàn。' },
      { scope: 'line', line: 5, index: 5, char: '还', reading: 'huán', avoid: 'hái', word: '好还乡', kind: 'polyphone', reason: '这里表示回到家乡，像“还乡”，读 huán，不读还有的 hái。' },
    ],
    s001: [
      { scope: 'title', line: null, index: 0, char: '卜', reading: 'bǔ', avoid: 'bo', word: '卜算子', kind: 'caution', reason: '词牌名“卜算子”中的“卜”读第三声 bǔ，不读萝卜的轻声 bo。' },
      { scope: 'line', line: 3, index: 1, char: '著', reading: 'zhuó', avoid: 'zhù', word: '更著风和雨', kind: 'polyphone', reason: '这里同“着”，表示遭受、沾染，读 zhuó，不读著名的 zhù。' },
    ],
    s002: [
      { scope: 'title', line: null, index: 1, char: '调', reading: 'diào', avoid: 'tiáo', word: '水调歌头', kind: 'polyphone', reason: '词牌名指曲调，读 diào（像“曲调”），不读调和的 tiáo。' },
      { scope: 'line', line: 6, index: 3, char: '胜', reading: 'shèng', avoid: 'shēng', word: '不胜寒', kind: 'polyphone', reason: '“不胜寒”现代通用规范读第四声 shèng，表示承受不住高处寒冷。' },
      { scope: 'line', line: 9, index: 0, char: '转', reading: 'zhuǎn', avoid: 'zhuàn', word: '转朱阁', kind: 'polyphone', reason: '这里指月光移动转过朱红楼阁，读第三声 zhuǎn，不读转圈的 zhuàn。' },
    ],
    s003: [
      { scope: 'line', line: 1, index: 6, char: '行', reading: 'xíng', avoid: 'háng', word: '且徐行', kind: 'polyphone', reason: '这里表示慢慢行走，像“步行”，读 xíng，不读行列的 háng。' },
      { scope: 'line', line: 7, index: 2, char: '斜', reading: 'xié', avoid: 'xiá', word: '斜照', kind: 'norm', reason: '现代通用规范读 xié，指傍晚倾斜的阳光。' },
    ],
    s005: [
      { scope: 'title', line: null, index: 2, char: '乐', reading: 'lè', avoid: 'yuè', word: '永遇乐', kind: 'polyphone', reason: '词牌名“永遇乐”常读 lè，取长久相遇欢欣之意。' },
      { scope: 'line', line: 7, index: 2, char: '巷', reading: 'xiàng', avoid: 'hàng', word: '巷陌', kind: 'polyphone', reason: '指街巷小路，现代通用读 xiàng，不读巷道的 hàng。' },
    ],
    s008: [
      { scope: 'line', line: 3, index: 2, char: '还', reading: 'huán', avoid: 'hái', word: '乍暖还寒', kind: 'polyphone', reason: '表示转而又变回寒冷，读 huán，不读还有的 hái。' },
    ],
    s009: [
      { scope: 'line', line: 1, index: 0, char: '更', reading: 'gèng', avoid: 'gēng', word: '更吹落', kind: 'polyphone', reason: '这里表示“又、更加”，读第四声 gèng，不读更换的 gēng。' },
      { scope: 'line', line: 9, index: 0, char: '蓦', reading: 'mò', avoid: 'mù', word: '蓦然', kind: 'misread', reason: '“蓦然”表示猛然、忽然，读 mò，常易误读为 mù。' },
    ],
    s011: [
      { scope: 'line', line: 0, index: 1, char: '发', reading: 'fà', avoid: 'fā', word: '怒发冲冠', kind: 'polyphone', reason: '这里指头发，读第四声 fà（像“白发”），不读出发的 fā。' },
      { scope: 'line', line: 0, index: 3, char: '冠', reading: 'guān', avoid: 'guàn', word: '怒发冲冠', kind: 'polyphone', reason: '这里指名词“帽子”，读第一声 guān（像“衣冠”），不读冠军的 guàn。' },
    ],
    c001: [
      { scope: 'line', line: 4, index: 6, char: '处', reading: 'chǔ', avoid: 'chù', word: '择邻处', kind: 'caution', reason: '这里作动词“居住”讲，读第三声 chǔ（如“相处、安处”），不读地方的 chù。' },
      { scope: 'line', line: 6, index: 1, char: '燕', reading: 'yān', avoid: 'yàn', word: '窦燕山', kind: 'polyphone', reason: '指地名与古国名“燕山”，读第一声 yān，不读燕子的 yàn。' },
    ],
    c002: [
      { scope: 'line', line: 0, index: 5, char: '少', reading: 'shào', avoid: 'shǎo', word: '方少时', kind: 'caution', reason: '这里指年纪轻的时候（如“少年”），读第四声 shào，不读多少的 shǎo。' },
      { scope: 'line', line: 5, index: 0, char: '弟', reading: 'tì', avoid: 'dì', word: '弟于长', kind: 'polyphone', reason: '这里通“悌”，指敬爱兄长，传统诵读读 tì，不读兄弟的 dì。' },
      { scope: 'line', line: 5, index: 2, char: '长', reading: 'zhǎng', avoid: 'cháng', word: '弟于长', kind: 'polyphone', reason: '指年长的人、长辈，读 zhǎng，不读长短的 cháng。' },
    ],
    c005: [
      { scope: 'line', line: 1, index: 6, char: '宿', reading: 'xiù', avoid: 'sù', word: '辰宿列张', kind: 'caution', reason: '这里指天上的星宿（二十八宿），读 xiù，不读住宿的 sù。' },
      { scope: 'line', line: 3, index: 7, char: '调', reading: 'tiáo', avoid: 'diào', word: '律吕调阳', kind: 'caution', reason: '指调和、调节阴阳音律，读 tiáo，不读声调的 diào。' },
      { scope: 'line', line: 4, index: 7, char: '为', reading: 'wéi', avoid: 'wèi', word: '露结为霜', kind: 'caution', reason: '这里表示“变成、成为”，读第二声 wéi，不读因为的 wèi。' },
      { scope: 'line', line: 5, index: 2, char: '丽', reading: 'lì', avoid: 'lí', word: '金生丽水', kind: 'caution', reason: '现代通用规范在地名“丽水”中多读 lì（部分古音传统亦偶读 lí，陪读按通用规范读 lì 即可）。' },
    ],
    c008: [
      { scope: 'line', line: 4, index: 4, char: '应', reading: 'yìng', avoid: 'yīng', word: '应勿缓', kind: 'caution', reason: '这里表示回应、答应，像“答应、回应”，读第四声 yìng，不读应该的 yīng。' },
      { scope: 'line', line: 9, index: 2, char: '省', reading: 'xǐng', avoid: 'shěng', word: '晨则省', kind: 'caution', reason: '指早晨问候看望父母（问安省亲），读 xǐng，不读节省的 shěng。' },
      { scope: 'line', line: 16, index: 2, char: '好', reading: 'hào', avoid: 'hǎo', word: '亲所好', kind: 'caution', reason: '这里表示喜爱、偏好（如“爱好”），读第四声 hào，不读好坏的 hǎo。' },
      { scope: 'line', line: 17, index: 2, char: '恶', reading: 'wù', avoid: 'è', word: '亲所恶', kind: 'polyphone', reason: '这里表示厌恶、不喜欢（与前句“所好”相对），读 wù，不读善恶的 è。' },
    ],
    c011: [
      { scope: 'line', line: 4, index: 0, char: '宿', reading: 'sù', avoid: 'xiù', word: '宿鸟', kind: 'polyphone', reason: '指夜晚栖息在枝头的鸟，读 sù（如“夜宿”），不读星宿的 xiù。' },
      { scope: 'line', line: 13, index: 3, char: '行', reading: 'xíng', avoid: 'háng', word: '早行之客', kind: 'polyphone', reason: '指清晨赶路出行的人，读 xíng，不读行列的 háng。' },
    ],
    c014: [
      { scope: 'line', line: 10, index: 5, char: '缪', reading: 'móu', avoid: 'miù', word: '未雨而绸缪', kind: 'polyphone', reason: '成语“未雨绸缪”读 móu（修补房屋门窗之意），不读荒谬的 miù。' },
      { scope: 'line', line: 15, index: 1, char: '缶', reading: 'fǒu', avoid: 'fōu', word: '瓦缶', kind: 'misread', reason: '古代一种大腹小口的瓦器，读第三声 fǒu。' },
    ],
    c017: [
      { scope: 'line', line: 1, index: 2, char: '说', reading: 'yuè', avoid: 'shuō', word: '不亦说乎', kind: 'polyphone', reason: '古字通“悦”（高兴、愉快），读 yuè，不读说话的 shuō。' },
      { scope: 'line', line: 10, index: 6, char: '行', reading: 'xíng', avoid: 'háng', word: '三人行', kind: 'polyphone', reason: '表示几个人一起行走共事，读 xíng，不读行列的 háng。' },
    ],
    c018: [
      { scope: 'line', line: 6, index: 0, char: '苔', reading: 'tái', avoid: 'tāi', word: '苔痕', kind: 'polyphone', reason: '指青苔，读第二声 tái，不读舌苔的 tāi。' },
      { scope: 'line', line: 10, index: 2, char: '调', reading: 'tiáo', avoid: 'diào', word: '调素琴', kind: 'polyphone', reason: '作动词“弹奏、调弄”讲，读 tiáo，不读曲调的 diào。' },
    ],
    c019: [
      { scope: 'line', line: 1, index: 4, char: '蕃', reading: 'fán', avoid: 'bō', word: '甚蕃', kind: 'polyphone', reason: '表示众多、繁多，读 fán，不读吐蕃的 bō。' },
      { scope: 'line', line: 6, index: 0, char: '濯', reading: 'zhuó', avoid: 'yào', word: '濯清涟', kind: 'misread', reason: '指洗涤、在清水里洗净，读 zhuó。' },
      { scope: 'line', line: 20, index: 2, char: '鲜', reading: 'xiǎn', avoid: 'xiān', word: '鲜有闻', kind: 'polyphone', reason: '表示“少”（很少听说），读第三声 xiǎn，不读新鲜的 xiān。' },
    ],
    c022: [
      { scope: 'line', line: 9, index: 2, char: '好', reading: 'hào', avoid: 'hǎo', word: '好骑', kind: 'polyphone', reason: '表示喜爱、喜欢骑马，读第四声 hào，不读好坏的 hǎo。' },
      { scope: 'line', line: 10, index: 2, char: '折', reading: 'shé', avoid: 'zhé', word: '堕而折其髀', kind: 'caution', reason: '指骨头摔断，常见古文诵读中作“断”常读 shé（现代词典亦可作 zhé，陪读可读 shé）。' },
      { scope: 'line', line: 14, index: 4, char: '塞', reading: 'sài', avoid: 'sāi', word: '大入塞', kind: 'polyphone', reason: '指边关、边塞，读第四声 sài，不读堵塞的 sāi。' },
    ],
    c023: [
      { scope: 'line', line: 4, index: 13, char: '邪', reading: 'yé', avoid: 'xié', word: '为博士邪', kind: 'caution', reason: '古汉语句末疑问语气词，相当于“耶、吗”，文言诵读常读 yé。' },
      { scope: 'line', line: 17, index: 1, char: '更', reading: 'gēng', avoid: 'gèng', word: '更刮目相待', kind: 'polyphone', reason: '即“更（gēng）”字本句作“另外、重新”讲，读第一声 gēng（更换、更新之意），不读更加的 gèng。' },
    ],
    c024: [
      { scope: 'line', line: 14, index: 4, char: '与', reading: 'yù', avoid: 'yǔ', word: '能与其奇者', kind: 'polyphone', reason: '这里作“参与、欣赏”讲，读第四声 yù，不读“和、给”的 yǔ。' },
    ],
    c025: [
      { scope: 'line', line: 3, index: 12, char: '似', reading: 'sì', avoid: 'shì', word: '何所似', kind: 'polyphone', reason: '这里表示“像、如同”，读 sì，不读“似的”里的 shì。' },
      { scope: 'line', line: 4, index: 11, char: '差', reading: 'chā', avoid: 'chà', word: '差可拟', kind: 'polyphone', reason: '这里表示“大致、勉强”，读第一声 chā，不读差别的 chà。' },
    ],
    c026: [
      { scope: 'line', line: 3, index: 2, char: '舍', reading: 'shě', avoid: 'shè', word: '舍去', kind: 'polyphone', reason: '这里是动词“舍弃、离开”，读第三声 shě，不读屋舍的 shè。' },
      { scope: 'line', line: 7, index: 9, char: '不', reading: 'fǒu', avoid: 'bù', word: '尊君在不', kind: 'polyphone', reason: '古字通“否”，用在问句末尾相当于“吗”，文言诵读读 fǒu，不读 bù。' },
    ],
    c027: [
      { scope: 'line', line: 16, index: 1, char: '舍', reading: 'shě', avoid: 'shè', word: '便舍船', kind: 'polyphone', reason: '这里作“离开、放弃（船只）”讲，读第三声 shě，与下文的“屋舍”不同。' },
      { scope: 'line', line: 22, index: 1, char: '舍', reading: 'shè', avoid: 'shě', word: '屋舍俨然', kind: 'polyphone', reason: '指房屋、房舍，读第四声 shè，不读舍弃的 shě。' },
    ],
    c028: [
      { scope: 'line', line: 10, index: 0, char: '卷', reading: 'quán', avoid: 'juǎn', word: '卷石底以出', kind: 'caution', reason: '这里通“拳”，形容潭底石头弯曲翻卷露出水面，文言诵读常读 quán，不读卷起的 juǎn。' },
      { scope: 'line', line: 17, index: 0, char: '参', reading: 'cēn', avoid: 'cān', word: '参差披拂', kind: 'polyphone', reason: '“参差”读 cēn cī，形容枝叶长短不齐，不读参加的 cān。' },
    ],
    c029: [
      { scope: 'line', line: 4, index: 2, char: '更', reading: 'gēng', avoid: 'gèng', word: '更定', kind: 'polyphone', reason: '指古代夜间计时的一更以后（约晚上八点），读第一声 gēng，不读更加的 gèng。' },
      { scope: 'line', line: 20, index: 1, char: '强', reading: 'qiǎng', avoid: 'qiáng', word: '强饮', kind: 'polyphone', reason: '表示勉强、尽力（尽兴饮酒），读第三声 qiǎng，不读强大的 qiáng。' },
    ],
    c030: [
      { scope: 'line', line: 0, index: 1, char: '行', reading: 'háng', avoid: 'xíng', word: '太行', kind: 'polyphone', reason: '“太行”是山名，专名固定读 háng，不读行走的 xíng。' },
      { scope: 'line', line: 21, index: 4, char: '荷', reading: 'hè', avoid: 'hé', word: '荷担', kind: 'polyphone', reason: '这里指用肩挑着担子，读第四声 hè（像“负荷”），不读荷花的 hé。' },
    ],
    c031: [
      { scope: 'line', line: 18, index: 0, char: '参', reading: 'shēn', avoid: 'cān', word: '参商二星', kind: 'polyphone', reason: '指星宿名“参星”，读 shēn，不读参加的 cān。' },
      { scope: 'line', line: 20, index: 3, char: '宿', reading: 'xiù', avoid: 'sù', word: '牛女两宿', kind: 'polyphone', reason: '指星宿（天上的星座），读 xiù，不读住宿的 sù。' },
    ],
    c033: [
      { scope: 'line', line: 2, index: 2, char: '澹', reading: 'dàn', avoid: 'zhān', word: '水何澹澹', kind: 'misread', reason: '“澹澹”形容水波荡漾，读 dàn dàn，容易误读成其他形近字。' },
      { scope: 'line', line: 3, index: 3, char: '峙', reading: 'zhì', avoid: 'shì', word: '山岛竦峙', kind: 'misread', reason: '“竦峙”形容山岛高耸挺立，读 sǒng zhì，不读 shì。' },
    ],
    c034: [
      { scope: 'line', line: 4, index: 1, char: '骥', reading: 'jì', avoid: 'yì', word: '老骥伏枥', kind: 'misread', reason: '“骥”指千里马，读 jì。' },
      { scope: 'line', line: 4, index: 3, char: '枥', reading: 'lì', avoid: 'mù', word: '老骥伏枥', kind: 'misread', reason: '“枥”指马槽，读 lì。' },
    ],
    c035: [
      { scope: 'line', line: 11, index: 3, char: '强', reading: 'jiāng', avoid: 'qiáng', word: '项为之强', kind: 'polyphone', reason: '这里通“僵”，指脖子发僵，读 jiāng，不读强大的 qiáng。' },
      { scope: 'line', line: 35, index: 3, char: '虾', reading: 'há', avoid: 'xiā', word: '癞虾蟆', kind: 'polyphone', reason: '“虾蟆”同“蛤蟆”，读 há ma，不读鱼虾的 xiā。' },
    ],
    c037: [
      { scope: 'line', line: 26, index: 2, char: '瞑', reading: 'míng', avoid: 'mín', word: '目似瞑', kind: 'misread', reason: '“瞑”指闭上眼睛，读 míng。' },
      { scope: 'line', line: 41, index: 2, char: '黠', reading: 'xiá', avoid: 'jié', word: '狼亦黠矣', kind: 'misread', reason: '“黠”指狡猾，读 xiá，不读 jié。' },
    ],
    c038: [
      { scope: 'line', line: 17, index: 1, char: '扳', reading: 'pān', avoid: 'bān', word: '日扳仲永', kind: 'polyphone', reason: '这里通“攀”，指牵着、领着，文言读 pān，不读 bān。' },
      { scope: 'line', line: 25, index: 2, char: '称', reading: 'chèn', avoid: 'chēng', word: '不能称前时之闻', kind: 'polyphone', reason: '意思是“相称、符合”，读第四声 chèn，不读称赞的 chēng。' },
    ],
    c039: [
      { scope: 'line', line: 2, index: 2, char: '阙', reading: 'quē', avoid: 'què', word: '略无阙处', kind: 'polyphone', reason: '这里通“缺”，指空缺中断，读 quē，不读宫阙的 què。' },
      { scope: 'line', line: 3, index: 0, char: '重', reading: 'chóng', avoid: 'zhòng', word: '重岩叠嶂', kind: 'polyphone', reason: '指层层叠叠的山岩，读 chóng，不读重量的 zhòng。' },
      { scope: 'line', line: 26, index: 0, char: '属', reading: 'zhǔ', avoid: 'shǔ', word: '属引凄异', kind: 'polyphone', reason: '这里是“连续、接连”的意思，读 zhǔ，不读属于的 shǔ。' },
    ],
    c040: [
      { scope: 'line', line: 5, index: 0, char: '祇', reading: 'zhǐ', avoid: 'qí', word: '祇辱于奴隶人之手', kind: 'polyphone', reason: '这里同“只”，表示“仅仅、只是”，读 zhǐ，不读神祇的 qí。' },
      { scope: 'line', line: 9, index: 6, char: '石', reading: 'dàn', avoid: 'shí', word: '一食或尽粟一石', kind: 'polyphone', reason: '指古代容量单位（十斗），读 dàn，不读石头的 shí。' },
      { scope: 'line', line: 10, index: 0, char: '食', reading: 'sì', avoid: 'shí', word: '食马者', kind: 'polyphone', reason: '这里通“饲”，意思是“喂养”，读 sì，不读食物的 shí。' },
      { scope: 'line', line: 16, index: 4, char: '见', reading: 'xiàn', avoid: 'jiàn', word: '才美不外见', kind: 'polyphone', reason: '这里通“现”，意思是“表现、显露”，读 xiàn，不读看见的 jiàn。' },
    ],
  };

  const esc = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

  function sourcePinyin(poem, item) {
    if (!poem || !item || typeof item !== 'object') return '';
    if (!Number.isInteger(item.index) || item.index < 0) return '';
    if (item.scope === 'title') {
      if (typeof poem.titlePinyin !== 'string') return '';
      const trimmed = poem.titlePinyin.trim();
      if (!trimmed) return '';
      const parts = trimmed.split(/\s+/);
      return typeof parts[item.index] === 'string' ? parts[item.index] : '';
    }
    if (item.scope === 'line') {
      if (!Number.isInteger(item.line) || item.line < 0 || !Array.isArray(poem.pinyin)) return '';
      const row = poem.pinyin[item.line];
      const parts = Array.isArray(row)
        ? row
        : (typeof row === 'string' && row.trim() ? row.trim().split(/\s+/) : null);
      if (!parts) return '';
      return typeof parts[item.index] === 'string' ? parts[item.index] : '';
    }
    return '';
  }

  function list(poem) {
    if (!poem || typeof poem.id !== 'string' || !Object.hasOwn(entries, poem.id)) return [];
    const items = entries[poem.id];
    if (!Array.isArray(items) || items.length === 0) return [];
    return items.map(item => {
      const sp = sourcePinyin(poem, item);
      const context = item.scope === 'title'
        ? (typeof poem.title === 'string' ? poem.title : '')
        : (Array.isArray(poem.lines) && Number.isInteger(item.line) && typeof poem.lines[item.line] === 'string'
          ? poem.lines[item.line]
          : '');
      return {
        ...item,
        poemId: poem.id,
        sourcePinyin: sp,
        context,
        matchesSource: sp === item.reading,
      };
    });
  }

  function all(poems) {
    if (!Array.isArray(poems)) return [];
    return poems.flatMap(poem => list(poem));
  }

  function summary(poems) {
    if (!Array.isArray(poems)) return { poemsWithNotes: 0, totalNotes: 0, cautionNotes: 0 };
    let poemsWithNotes = 0;
    let totalNotes = 0;
    let cautionNotes = 0;
    for (const poem of poems) {
      const items = list(poem);
      if (items.length === 0) continue;
      poemsWithNotes += 1;
      totalNotes += items.length;
      for (const item of items) {
        if (!item.matchesSource || item.kind === 'caution') cautionNotes += 1;
      }
    }
    return { poemsWithNotes, totalNotes, cautionNotes };
  }

  function ageNote(age) {
    // Young ages keep rules off children; older ages explain modern norm scope.
    if (age === '2–3') return '本提示给陪伴家长参考，不要求孩子记住多音字规则，家长顺口读准即可，不计分也不写入足迹。';
    if (age === '4–6') return '本提示给陪伴家长参考，不要求孩子记住多音字规则，陪读时自然带过即可，不计分也不写入足迹。';
    if (age === '10–12') return '采用现代通用规范读音整理，非教材或教师整套审校结论，不计分也不写入足迹；古读异音可结合课堂讲解。';
    return '采用现代通用规范读音整理，非教材或教师整套审校结论，不计分也不写入足迹。';
  }

  function view({ poem, age } = {}) {
    const items = list(poem);
    if (items.length === 0) return '';
    const rows = items.map(item => {
      const kindKey = Object.hasOwn(kinds, item.kind) ? item.kind : 'polyphone';
      const caution = (!item.matchesSource || item.kind === 'caution')
        ? `<small class="pron-caution">当前页面自动注音标为 ${esc(item.sourcePinyin)}，陪读时可按常见诵读音 ${esc(item.reading)} 来读。</small>`
        : '';
      return `<article class="pron-item">
        <div class="pron-head">
          <strong>${esc(item.char)}</strong>
          <em>${esc(item.reading)}</em>
          <span class="pron-kind pron-kind-${esc(kindKey)}">${esc(kinds[kindKey])}</span>
          <span class="pron-word">在“${esc(item.word)}”里</span>
        </div>
        <p>${esc(item.reason)}</p>
        ${caution}
      </article>`;
    }).join('');

    return `<details class="pron-panel" id="pron-panel" data-poem="${esc(poem.id)}">
      <summary>诵读与多音字小贴士<small>${items.length} 处提醒 · 供陪读参考</small></summary>
      <div class="pron-body">
        <div class="pron-list">${rows}</div>
        <p class="pron-note">${esc(ageNote(age))}</p>
      </div>
    </details>`;
  }

  function listAnthology(item, curatedPoems = []) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string') return [];
    if (Object.hasOwn(anthologyEntries, item.id)) {
      const items = anthologyEntries[item.id];
      if (!Array.isArray(items) || items.length === 0) return [];
      return items.map(entry => {
        const sp = sourcePinyin(item, entry);
        const context = entry.scope === 'title'
          ? (typeof item.title === 'string' ? item.title : '')
          : (Array.isArray(item.lines) && Number.isInteger(entry.line) && typeof item.lines[entry.line] === 'string'
            ? item.lines[entry.line]
            : '');
        return {
          ...entry,
          poemId: item.id,
          sourcePinyin: sp,
          context,
          matchesSource: sp === entry.reading,
          source: 'anthology',
        };
      });
    }
    if (typeof item.curatedId === 'string' && item.curatedId && Array.isArray(curatedPoems)) {
      const curatedPoem = curatedPoems.find(p => p && p.id === item.curatedId);
      if (curatedPoem) {
        return list(curatedPoem).map(entry => ({
          ...entry,
          poemId: item.id,
          curatedId: item.curatedId,
          source: 'curated',
        }));
      }
    }
    return [];
  }

  function summaryAnthology(items, curatedPoems = []) {
    if (!Array.isArray(items)) return { poemsWithNotes: 0, totalNotes: 0, cautionNotes: 0 };
    let poemsWithNotes = 0;
    let totalNotes = 0;
    let cautionNotes = 0;
    for (const item of items) {
      const notes = listAnthology(item, curatedPoems);
      if (notes.length === 0) continue;
      poemsWithNotes += 1;
      totalNotes += notes.length;
      for (const note of notes) {
        if (!note.matchesSource || note.kind === 'caution') cautionNotes += 1;
      }
    }
    return { poemsWithNotes, totalNotes, cautionNotes };
  }

  function anthologyFooterNote(item, age) {
    const isClassic = Boolean(item && (item.collection === '启蒙古文' || item.form === '蒙学' || item.form === '古文' || String(item.id || '').startsWith('c')));
    if (isClassic && age !== '2–3' && age !== '4–6') {
      return '采用现代通用规范与传统文言诵读习惯整理，非教材整套审校结论，不计分也不写入足迹。';
    }
    return ageNote(age);
  }

  function viewAnthology({ item, age, curatedPoems = [] } = {}) {
    const notes = listAnthology(item, curatedPoems);
    if (notes.length === 0) return '';
    const rows = notes.map(note => {
      const kindKey = Object.hasOwn(kinds, note.kind) ? note.kind : 'polyphone';
      const caution = (!note.matchesSource || note.kind === 'caution')
        ? `<small class="pron-caution">当前页面自动注音标为 ${esc(note.sourcePinyin)}，陪读时可按常见诵读音 ${esc(note.reading)} 来读。</small>`
        : '';
      return `<article class="pron-item">
        <div class="pron-head">
          <strong>${esc(note.char)}</strong>
          <em>${esc(note.reading)}</em>
          <span class="pron-kind pron-kind-${esc(kindKey)}">${esc(kinds[kindKey])}</span>
          <span class="pron-word">在“${esc(note.word)}”里</span>
        </div>
        <p>${esc(note.reason)}</p>
        ${caution}
      </article>`;
    }).join('');

    return `<details class="pron-panel" id="pron-panel" data-poem="${esc(item.id)}">
      <summary>诵读与多音字小贴士<small>${notes.length} 处提醒 · 供陪读参考</small></summary>
      <div class="pron-body">
        <div class="pron-list">${rows}</div>
        <p class="pron-note">${esc(anthologyFooterNote(item, age))}</p>
      </div>
    </details>`;
  }

  const api = {
    kinds,
    entries,
    anthologyEntries,
    sourcePinyin,
    list,
    all,
    summary,
    view,
    listAnthology,
    summaryAnthology,
    viewAnthology,
  };

  if (typeof module === 'object') module.exports = api;
  else root.PoetryPronunciation = api;
})(typeof window === 'object' ? window : globalThis);
