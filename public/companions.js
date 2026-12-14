(function(root){
 'use strict';
 const Logic=typeof module==='object'?require('./logic.js'):root.PoetryLogic;
 const ages=Logic.ages;
 const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const entries={
  p01:{line:1,word:'鸟',little:'把手放在耳边，和孩子一起听听身边的声音。',ask:'如果只用耳朵找春天，你想把什么声音放进诗里？',deeper:'诗里先写清晨，再想起昨夜。这样的顺序带来了什么感觉？',inside:'家长轻敲桌面或拍手，让孩子指指声音来自哪边。',pair:'p29'},
  p02:{line:2,word:'白',little:'先指一指白鹅，再找找衣服上相近的颜色。',ask:'除了白色，你还在诗里发现了哪些颜色？',deeper:'如果去掉诗里的颜色，只留下动作，画面会有什么不同？',inside:'手掌当白鹅，慢慢划水；用嘴说出喜欢的一种颜色。',pair:'p20'},
  p03:{line:0,word:'月',little:'用手臂围一个圆，不必真的等到晚上看月亮。',ask:'如果月亮可以捎句话，你愿意把什么话说给它听？',deeper:'从“举头”到“低头”，诗人的动作和心情怎样连在一起？',inside:'用双手比一个月亮，家人轮流说它像什么，可以不回答。',pair:'p27'},
  p04:{line:0,word:'日',little:'把双手举起再放下，玩一次高一点和低一点。',ask:'站的位置变了，你觉得看到的风景会怎样变化？',deeper:'前两句的风景和后两句的愿望，是怎样联系起来的？',inside:'坐着或站稳，用手比出高山，不用爬上家具。',pair:'p23'},
  p05:{line:2,word:'小荷',little:'把一只手当荷叶，另一只手轻轻停在上面。',ask:'小池很小，诗人为什么还能发现这么多有趣的事？',deeper:'“惜”“爱”和“才”“早”，分别让小池有了怎样的感觉？',inside:'大靠垫当小池，手掌当荷叶，指尖当停下的小蜻蜓。',pair:'p24'},
  p06:{line:2,word:'舟',little:'双手合成一只小船，轻轻摇一摇，然后停下来。',ask:'这首诗的画面很安静，你最先注意到了什么？',deeper:'“千”“万”与“孤”“独”放在一起，画面有什么不同？',inside:'在大纸上画很小的一条船，看看空白让你想到什么。',pair:'p11'},
  p07:{line:0,word:'山',little:'用手臂比一座山，再指指想象中的红叶。',ask:'如果你也走在这条山路上，会愿意为什么停下来？',deeper:'一个“爱”字和一个比较，怎样写出了诗人的喜欢？',inside:'家长在纸上画一片叶子，孩子用手比比它的轮廓。',pair:'p15'},
  p08:{line:0,word:'草',little:'伸开手指当小草，随着家人的轻声春风摇一摇。',ask:'古时候的孩子和你，有没有相似的快乐？',deeper:'前两句写春景，后两句写孩子，你觉得它们怎样呼应？',inside:'不用真的放风筝，用手比一只风筝，慢慢抬高再放低。',pair:'p09'},
  p09:{line:0,word:'牛',little:'家长用手在头旁比出牛角，邀请孩子学一个动作。',ask:'牧童为什么突然不唱了？你有过这样的一刻吗？',deeper:'从歌声到安静，你从哪个动作看出了牧童的专注？',inside:'轻轻哼一句，再一起停下来，听听房间里的其他声音。',pair:'p08'},
  p10:{line:1,word:'瀑布',little:'双手从上往下慢慢移动，当作流下来的瀑布。',ask:'如果把眼前的水流想象成别的东西，你会想到什么？',deeper:'“挂”和“飞”让瀑布出现了哪两种不同的样子？',inside:'手指当水流，在空中从高处慢慢流下来，不需要倒水。',pair:'p22'},
  p11:{line:3,word:'舟',little:'手掌当小船，在另一只手比出的山旁轻轻驶过。',ask:'你觉得这只小船走得快还是慢？从哪里看出来的？',deeper:'“千里”“一日”和“已过”，怎样让你感受到速度？',inside:'在桌面比出三座想象中的山，让手指小船慢慢绕过去。',pair:'p06'},
  p12:{line:1,word:'歌',little:'和孩子轻轻哼一句，想停就停，不要求唱准。',ask:'除了说再见，你还想用什么方式表达对朋友的喜欢？',deeper:'用水的深浅比友情，你觉得这样的比法妙在哪里？',inside:'用“我喜欢和你一起……”轮流说一句，也可以用拥抱代替。',pair:'p19'},
  p13:{line:1,word:'节',little:'说一个家里熟悉的节日，孩子愿意听就好。',ask:'节日里，有没有一件你喜欢和家人一起做的事？',deeper:'诗人怎样从自己的想念，转到想象家人在做什么？',inside:'家人用动作表演一个过节的小习惯，让彼此猜一猜。',pair:'p18'},
  p14:{line:0,word:'松',little:'伸开双手当树枝，和家人玩一句问、一句答。',ask:'只听到童子的回答，你能想象山里的什么画面？',deeper:'人没有见到，诗里却留下了哪些能让你想象的线索？',inside:'家长问“去哪儿啦”，孩子用手指一个方向，也可以交换角色。',pair:'p21'},
  p15:{line:0,word:'梅',little:'把张开的手掌当一朵花，和家人轻轻看一看。',ask:'除了用眼睛，诗人还用了什么办法认识梅花？',deeper:'“不是雪”和“有暗香”之间，藏着怎样的观察过程？',inside:'家长用纸画一朵花，孩子用手掌比出另一朵，不需要真花。',pair:'p17'},
  p16:{line:1,word:'春风',little:'轻轻摆动衣袖，当作送来暖意的春风。',ask:'新的一年，你想给家里送一句什么祝福？',deeper:'从声音、温暖到新旧变化，你在诗里找到了哪些线索？',inside:'用拍手或轻声祝福表演过年，不需要真的放爆竹。',pair:'p13'},
  p17:{line:0,word:'草',little:'手指当小草，缩一缩，再慢慢伸展开。',ask:'小草枯了又长，让你想到了什么？可以只说一个画面。',deeper:'小草的生命力和后面的送别，给了你怎样不同的感受？',inside:'在纸上画一株想象中的小草，不要求种植或连续记录。',pair:'p15'},
  p18:{line:2,word:'儿童',little:'家长指指自己，再指指孩子，玩一个打招呼的动作。',ask:'如果有很久没见的人回来，你最想问他什么？',deeper:'“少小”与“老大”、“乡音”与“鬓毛”，写出了哪些变化？',inside:'轮流当回来的人和迎接的人，用一句话或一个动作打招呼。',pair:'p13'},
  p19:{line:0,word:'线',little:'用手指在空中画一条长长的线，不用真的针线。',ask:'生活里，谁为你做过一件不太起眼的小事？',deeper:'针线的细节与“春晖”的比喻，怎样让关心变得可见？',inside:'对陪伴自己的人说一句谢谢，也可以画一个大大的心。',pair:'p12'},
  p20:{line:0,word:'黄鹂',little:'张开双臂当小鸟，再慢慢把手放下。',ask:'如果这首诗是一幅画，你想先用哪一种颜色？',deeper:'“窗含”和“门泊”像画框一样，怎样把远近放到了一起？',inside:'用手指比一个画框，框住屋里自己喜欢的一处风景。',pair:'p02'},
  p21:{line:2,word:'林',little:'双手当树枝，轻轻晃动，家人用手比出阳光。',ask:'看不到人却听得到声音，会让你想到怎样的地方？',deeper:'声音和光线分别让你怎样感受山林的幽静？',inside:'家长轻轻拍一下手，再安静一会儿，听听声音怎样消失。',pair:'p14'},
  p22:{line:0,word:'江',little:'手臂弯成一条江，另一只手当小船慢慢走。',ask:'坐在船上看山，你觉得山会像在向你走来吗？',deeper:'“相对出”的视角，与站在岸上看山有什么不同？',inside:'家长的双手当两座山，让孩子的手掌小船从中间穿过。',pair:'p10'},
  p23:{line:0,word:'峰',little:'双手比一座山，从两个方向看一看自己的手。',ask:'同一件东西，从上面和旁边看会有哪些不一样？',deeper:'前两句的观察与后两句的想法，有什么联系？',inside:'观察一个大靠垫的正面和侧面，也可以只用手比不同轮廓。',pair:'p04'},
  p24:{line:1,word:'鸭',little:'把手掌当小鸭子，轻轻做一次划水的动作。',ask:'如果你是水里的鸭子，你想把什么感受告诉岸上的人？',deeper:'画里看不到水温，诗人怎样用想象补出这一层感觉？',inside:'用动作分别表演小鸭子和岸边的小花，让家人猜一猜。',pair:'p05'},
  p25:{line:2,word:'餐',little:'做一个捧碗的动作，和家人一起轻轻说谢谢。',ask:'一碗饭来到桌上，可能有哪些人付出了劳动？',deeper:'“粒粒”这个重复的词，为什么比只说一粒更有力量？',inside:'不用拿米粒，家人轮流用动作表演种田、做饭或端碗。',pair:'p19'},
  p26:{line:0,word:'叶',little:'把手掌当树叶，跟着家人的春风轻轻摆一摆。',ask:'风看不见，你能从诗里的哪些变化发现它？',deeper:'全诗不直接说出风的名字，这样写带来了什么趣味？',inside:'只用手掌和衣袖表演风，不用小纸片或真实的户外道具。',pair:'p01'},
  p27:{line:1,word:'盘',little:'用双手围一个圆，想象一个圆圆的盘子。',ask:'除了盘子和镜子，月亮在你眼里还像什么？',deeper:'同样写月亮，童年的想象和思乡的心情有什么不同？',inside:'家人轮流用手比一个圆，说一个想到的东西；不必说对。',pair:'p03'},
  p28:{line:2,word:'鱼',little:'双手合成小鱼，向两边慢慢游，不要求分清方位。',ask:'反复出现的“鱼戏莲叶”，读起来像什么？',deeper:'诗句反复、方向变化，让鱼儿的动作有了怎样的节奏？',inside:'用一个大靠垫当莲叶，让手掌小鱼绕着它轻轻游。',pair:'p05'},
  p29:{line:2,word:'燕',little:'张开手臂飞一飞，再抱抱自己安静休息。',ask:'飞着的燕子与休息的鸳鸯，你更想先看谁？',deeper:'动着的画面和静着的画面放在一起，春天变得怎样了？',inside:'家长轻声说飞飞或歇歇，孩子自己决定做哪个动作。',pair:'p01'},
  p30:{line:1,word:'云',little:'用手画一朵云，慢慢挪到另一边，也可以只看家长做。',ask:'如果一座山像朋友一样陪着你，你想和它聊什么？',deeper:'“相看两不厌”把山写成怎样的伙伴？你从哪里感受到的？',inside:'和家人一起安静看看一件喜欢的东西，不要求保持不动。',pair:'p21'},
 };
 function plan({poem,age,poems}){
  const g=entries[poem.id];if(!g)return null;
  const selected=ages.includes(age)?age:'7–9',pair=poems.find(p=>p.id===g.pair);
  const first=selected==='2–3'?g.little:selected==='4–6'?`先读一句，再陪孩子找找“${g.word}”的画面。`:`请孩子从“${g.word}”开始，找一个好奇的细节，再读一读。`;
  const question=selected==='2–3'?`可以指一指、做动作或只听家长读，不要求回答。`:selected==='10–12'?g.deeper:g.ask;
  return{age:selected,word:g.word,quote:poem.lines[g.line],first,question,inside:g.inside,pair:pair?{id:pair.id,title:pair.title}:null};
 }
 function view({poem,age,poems}){
  const p=plan({poem,age,poems});if(!p)return'';
  return `<details id="reading-guide" class="reading-guide" data-poem="${poem.id}"><summary>给陪伴孩子的你 · 分龄陪读锦囊</summary><div class="reading-guide-body"><label for="guide-age">今天，按几岁来聊？ <select id="guide-age">${ages.map(a=>`<option value="${a}" ${a===p.age?'selected':''}>${a} 岁</option>`).join('')}</select></label><small>这里只调整本页提示，不改变学习设置；每一步都可以跳过。</small><blockquote>${esc(p.quote)}</blockquote><section><h3>${p.age==='2–3'?'先感受这一句':'从一个画面开始'}</h3><p>${esc(p.first)}</p></section><section><h3>${p.age==='2–3'?'让孩子自己选择':'换个问法，聊一聊'}</h3><p>${esc(p.question)}</p><small>先听听孩子怎么想，不急着给出标准答案。</small></section><section><h3>不出门，也能玩</h3><p>${esc(p.inside)}</p></section>${p.pair&&['7–9','10–12'].includes(p.age)?`<div class="guide-pair"><p>想多读一点，可以和《${esc(p.pair.title)}》放在一起想一想。</p><button class="text-button" data-open="${p.pair.id}">去读这首诗 ↗</button></div>`:''}<button class="btn secondary" data-guide-paper="${poem.id}">把这份陪读提示带到纸上 ↗</button><p class="guide-note">这是家长陪伴建议，不是年龄能力测评，也不会自动记录为学会或会背。</p></div></details>`;
 }
 const api={ages,entries,plan,view};
 if(typeof module==='object')module.exports=api;else root.PoetryCompanions=api;
})(typeof window==='object'?window:globalThis);
