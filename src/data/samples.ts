import type { Essay } from '../domain/types'

function sample(id: string, title: string, tags: string[], lines: [string, string][]): Essay {
  const date = '2026-12-12T00:00:00.000Z'
  return {
    id,
    revision: 1,
    title,
    tags,
    createdAt: date,
    updatedAt: date,
    sentences: lines.map(([enMarked, zh], index) => ({ id: id + '-' + index, enMarked, zh })),
  }
}

export const samples = [
  sample(
    'borrowed-garden',
    'A Borrowed Garden',
    ['美文', '生活随笔'],
    [
      [
        'When I moved into the flat above the bakery, the only green thing I owned was a chipped cup.',
        '搬进面包店楼上的公寓时，我所有的东西里，只有一只磕了口的杯子是绿色的。',
      ],
      [
        'One April morning, my neighbour left a pot of mint on the landing with a note: “Water me while I am away.”',
        '四月的一个清晨，邻居把一盆薄荷放在楼梯平台上，留了张字条：“我出门这段日子，记得给我浇水。”',
      ],
      [
        'For a week I measured out the water as carefully as if I were **keeping a promise** to a stranger.',
        '整整一星期，我每次都仔细量好浇水的分量，仿佛在信守对某个陌生人的承诺。',
      ],
      [
        'By the second week, I could tell from the weight of the pot whether the soil was dry.',
        '到了第二个星期，掂一掂花盆，我就知道泥土干了没有。',
      ],
      [
        'My neighbour came home with a jar of honey and told me to **keep a cutting** for myself.',
        '邻居回来时带了一罐蜂蜜，还让我剪一枝薄荷留给自己扦插。',
      ],
      [
        'The cup sits on my windowsill now, its chipped edge half hidden by new leaves.',
        '如今那只杯子就摆在窗台上，新叶已经遮住了一半缺口。',
      ],
    ],
  ),
  sample(
    'margin-for-doubt',
    'A Margin for Doubt',
    ['雅思', '议论文'],
    [
      [
        'At our school, a longer library day looked like **an obvious solution** to the shortage of quiet places to study.',
        '学校里安静的自习场所不够，延长图书馆开放时间似乎是个显而易见的办法。',
      ],
      [
        'Yet when the doors stayed open until ten, most of the extra seats stood empty.',
        '可当图书馆真的开放到晚上十点，延时开放的那段时间里，大部分座位却空着。',
      ],
      [
        'The last bus left at eight, a detail none of us had thought to check.',
        '末班公交八点就走了，我们谁都没想到要先查一查这个细节。',
      ],
      [
        'A small trial had given us something a confident argument could not: a chance to **revise our assumptions**.',
        '一次小规模试行给了我们再笃定的论证也给不了的东西：重新审视原先假设的机会。',
      ],
      [
        'We moved the extra hours to Saturday mornings, and students began arriving before the librarian.',
        '我们把增加的开放时间调到周六上午，渐渐地，有学生来得比图书管理员还早。',
      ],
      [
        'Public decisions improve when the people who make them **leave room for doubt** and listen to those who live with the result.',
        '制定公共决策的人若肯留一分疑问，听一听切身承受其影响的人怎么说，决策就能做得更好。',
      ],
    ],
  ),
]
