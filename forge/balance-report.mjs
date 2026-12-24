import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import './sim.js'
function combine(name){
 const [a,b]=['','-second'].map(s=>JSON.parse(readFileSync('reviews/'+name+s+'.json')))
 assert.deepEqual(a.deck,b.deck)
 assert.equal(a.baseline,b.baseline)
 assert.equal(a.offset+a.rounds,b.offset)
 assert.equal(a.rounds,b.rounds)
 const matrix=a.matrix.map((row,i)=>row.map((n,j)=>n+b.matrix[i][j]))
 const n=a.n+b.n
 const rates=matrix.map(row=>+(100*row.reduce((x,y)=>x+y)/n).toFixed(2))
 // Independent, equally sized batches. The component margins and
 // per-mode rates are stored to two decimals in the raw reports.
 const margin95=a.margin95.map((m,i)=>(Math.hypot(m,b.margin95[i])/2).toFixed(2))
 const modes=a.modes.map((m,k)=>({rates:m.rates.map((r,i)=>(r+b.modes[k].rates[i])/2)}))
 return {...a,rounds:a.rounds*2,n,matrix,rates,margin95,modes,games:a.games+b.games,draws:a.draws+b.draws}
}
const before=combine('before-balance'),after=combine('balance')
assert.equal(before.baseline,true)
assert.equal(after.baseline,false)
assert.deepEqual(before.deck,Rune.v11.deck)
assert.deepEqual(after.deck,Rune.deck)
assert.equal(before.offset,after.offset)
assert.equal(before.rounds,after.rounds)
for(const r of [before,after]){
 assert.equal(r.games,132*r.rounds)
 assert.equal(r.n,22*r.rounds)
 for(const [i,row] of r.matrix.entries()){
  assert.equal(r.rates[i],+(100*row.reduce((a,b)=>a+b)/r.n).toFixed(2))
  row.forEach((v,j)=>assert.equal(v+r.matrix[j][i],i===j?0:r.rounds*2))
 }
}
const fmt=n=>n.toLocaleString('ko-KR')
const range=r=>Math.min(...r.rates).toFixed(2)+'~'+Math.max(...r.rates).toFixed(2)+'%'
const error=r=>(r.rates.reduce((a,v)=>a+Math.abs(v-50),0)/12).toFixed(2)
const lines=[
 '# 룬브릿지 · 영웅별 교체 승률',
 '',
 '같은 7장에 한 장만 바꾼 두 덱을 대결시켰습니다. 기준판과 조정판에 각각 '+fmt(after.games)+'경기씩 동일한 조건을 적용했습니다. 영웅별로 '+fmt(after.n)+'경기가 집계됐습니다.',
 '',
 '| 기본 대전 | 영웅별 범위 | 50%와의 평균 절대 차이 | 무승부 |',
 '|---|---:|---:|---:|',
 ...[before,after].map((r,i)=>'| '+(i?'조정 후':'조정 전')+' | '+range(r)+' | '+error(r)+'%p | '+r.draws+' |'),
 '',
 '| 영웅 | 이전 | 조정 후 | 보통 | 어려움 | 95% 오차 추정 | 체력 | 공격력 |',
 '|---|---:|---:|---:|---:|---:|---:|---:|',
 ...after.deck.map(([name],i)=>{
  const stat=k=>(before.deck[i][k]===after.deck[i][k]?'':before.deck[i][k]+' → ')+after.deck[i][k]
  return '| '+[name,...[before,after,...after.modes].map(r=>r.rates[i].toFixed(2)+'%'),'±'+after.margin95[i]+'%p',stat(2),stat(3)].join(' | ')+' |'
 }),
 '',
 '## 시험 방법',
 '',
 '- 12명 중 2명을 고르는 66개 조합을 모두 시험했습니다. 공통 카드 7장과 나머지 1장의 덱 내 위치를 맞추고, 덱별 카드 순서와 AI의 난수를 고정한 채 진영을 교환했습니다.',
 '- 양쪽에 같은 에너지와 같은 난이도의 기존 AI를 적용했습니다. 보통과 어려움 비율은 1대1입니다. 무승부는 0.5승으로 계산했습니다.',
 '- 난수 구간 '+after.offset+'~'+(after.offset+after.rounds-1)+'은 조정용 구간과 분리했습니다. 오차는 진영을 바꾼 두 경기의 합산 점수에서 상대 영웅별 표본 분산을 구해 추정했습니다.',
 '- 종합 승률은 전체 점수에서 직접 계산했습니다. 난이도별 승률과 오차는 두 구간의 소수점 둘째 자리 자료를 합친 근삿값입니다.',
 '- 교체 승률은 덱 안에 넣었을 때의 효과를 측정합니다. 영웅끼리 일대일로 싸울 때의 승률, 실제 이용자 승률과 선택 규칙은 따로 측정해야 합니다.',
 '',
 '## 조정 과정',
 '',
 '조정용 135,168경기에서 첫 후보는 베른 51.44%, 볼트 48.64%를 기록했습니다. 베른의 공격력을 원래 값인 49로 되돌리고 체력을 333에서 327로 낮췄습니다. 볼트는 체력을 664에서 675로 높였고 에단과 오르칸도 체력을 소폭 보완했습니다.',
 '',
 '같은 조건에서 재조정한 결과는 49.08~50.68%였습니다. 위 최종 표는 수치를 고정한 뒤 새로운 조합으로 다시 측정한 결과입니다. [첫 후보](tuning/balance.md)와 [재조정 자료](tuning/refined.json)를 함께 보관했습니다.',
 '',
 '## 공격 동작',
 '',
 '| 영웅 | 일반 공격 | 준비 | 회복 | 세 번째 공격 |',
 '|---|---|---:|---:|---|',
 ...Rune.basic.map(({name,prepare,recover},i)=>'| '+[Rune.deck[i][0],name,(prepare/30).toFixed(2)+'초',(recover/30).toFixed(2)+'초',Rune.skills[i][0]].join(' | ')+' |'),
 '',
 '공격 준비가 끝나면 근접 피해가 발생하거나 원거리 투사체가 발사됩니다. 공격 간격은 이전과 같습니다. 도감은 동작 확인용으로 느리게 재생합니다.',
 '',
 '## 재현',
 '',
 '~~~sh',
 'cd forge',
 ...['','-second'].flatMap((suffix,i)=>['RB_RULES=11 ',''].map(env=>
  env+'node balance.mjs '+after.rounds/2+' '+(after.offset+i*after.rounds/2)+' > reviews/'+(env?'before-':'')+'balance'+suffix+'.json')),
 'node balance-report.mjs',
 '~~~'
]
writeFileSync('reviews/balance.md',lines.join('\n')+'\n')
console.log(lines.slice(0,22).join('\n'))

const cells=lines.filter(l=>l.startsWith('|')).filter(l=>!l.includes('---')).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()))
const head=cells[3].map(c=>'<th>'+c+'</th>').join('')
const tbody=cells.slice(4,16).map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('\n')
const summary='<div class="table"><table><thead><tr>'+head+'</tr></thead><tbody>'+tbody+'</tbody></table></div>'
const stats='<p>영웅별 교체 승률은 '+range(before)+'에서 '+range(after)+'로 바뀌었습니다. 각 버전에서 '+fmt(after.games)+'경기를 실행했습니다. 공통 카드 7장에 다른 카드 1장을 넣고 진영을 교환했습니다. 보통과 어려움을 동수로 배정하고 무승부는 0.5승으로 계산했습니다.</p>'
const index=readFileSync('reviews/index.html','utf8')
writeFileSync('reviews/index.html',index.replace(/<!--results-->[\s\S]*?<!--end-->/,'<!--results-->'+stats+summary+'<!--end-->'))
