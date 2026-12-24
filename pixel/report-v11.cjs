const fs=require('node:fs'),assert=require('node:assert/strict')
const rules=require('./sim'),{v10:before}=rules
const base=require('./reviews/v11/control.json'),d=require('./reviews/v11/validation.json')
const names=d.deck.map(a=>a[0])
const fmt=n=>n.toLocaleString('ko-KR')
assert.deepEqual(base.deck,before.deck)
assert.deepEqual(d.deck,rules.deck)
assert.deepEqual(d.combat,rules.combat)
assert.equal(d.games,d.n*names.length/2)
const percent=n=>n.toFixed(2)+'%'
const stat=(a,b)=>a===b?a:'<del>'+a+'</del> <b>'+b+'</b>'
const changed=names.map((_,i)=>[2,3,4,5,6].map(j=>{
 const round=value=>j===6?(Math.round(30*value)/30).toFixed(2):value
 return '<td>'+stat(round(base.deck[i][j]),round(d.deck[i][j]))+'</td>'
}).join(''))
const rows=names.map((name,i)=>{
 const row=d.matrix[i]
 row.forEach((v,j)=>assert.equal(v+d.matrix[j][i],i===j?0:d.rounds*2))
 assert.equal(+(100*row.reduce((a,b)=>a+b)/d.n).toFixed(2),d.rates[i])
 const delta=d.rates[i]-50
 const x=Math.max(0,Math.min(100,50+delta*10))
 return '<tr><th>'+name+'</th><td>'+percent(base.rates[i])+'</td><td><b>'+percent(d.rates[i])+'</b></td><td><div class="track"><i style="left:'+x+'%"></i></div></td><td>±'+d.margin95[i].toFixed(2)+'</td>'+d.modes.map(m=>'<td>'+m.rates[i].toFixed(1)+"%"+'</td>').join('')+'</tr>'
})
const cards=names.map((name,i)=>'<tr><th>'+name+'</th><td>'+d.deck[i][1]+'</td>'+changed[i]+'<td>'+rules.skills[i][0]+'<br>'+stat(before.heroicText(i),rules.heroicText(i))+'</td></tr>')
const matrix=d.matrix.map((row,i)=>'<tr><th>'+names[i]+'</th>'+row.map((score,j)=>{
 if(i===j)return '<td>—</td>'
 const v=score*100/(2*d.rounds),bg=v>=50?'72,227,187':'255,135,104'
 return '<td title="'+names[i]+' vs '+names[j]+'" style="background:rgba('+bg+','+Math.min(.6,.04+Math.abs(v-50)*.10)+')">'+v.toFixed(2)+'</td>'
}).join('')+'</tr>')
const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>룬브릿지 0.11 • 영웅 밸런스</title>
<style>
*{box-sizing:border-box}body{background:#071324;color:#f2f7ff;font:15px/1.65 system-ui;margin:32px auto;max-width:1080px;padding:0 16px}p,small{color:#b3c8db}h1,h2{line-height:1.35}h1{margin:8px 0}h2{margin-top:40px}b{color:#7dfad4}strong{color:#ffcd76}section{overflow:auto}table{border-spacing:3px;font-variant-numeric:tabular-nums;width:100%;white-space:nowrap;font-size:14px}td,th{text-align:center;padding:7px;background:#122844;border-radius:5px}th{background:#1e3857}th:first-child{position:sticky;left:0;z-index:1}tr:hover td{box-shadow:inset 0 0 0 1px #68a3b0}.track{position:relative;height:4px;background:#324662;width:160px;margin:auto}.track:before{position:absolute;content:'';width:2px;height:20px;left:50%;top:-8px;background:#ffcf7d}i{position:absolute;width:10px;height:10px;border-radius:50%;background:#7dfad4;transform:translate(-5px,-3px)}del{color:#9aaebf}summary{cursor:pointer;color:#92dcff}code{white-space:pre-wrap}
</style>
<strong>RUNE BRIDGE　/　0.11</strong>
<h1>영웅별 승률과 전투 수치</h1>
<p>최종 ${fmt(d.games)}판 · 영웅당 ${fmt(d.n)}판 · 범위 <b>${percent(Math.min(...d.rates))} ~ ${percent(Math.max(...d.rates))}</b> · 무승부 ${d.draws}판</p>
<section><table><tr><th>영웅</th><th>0.10</th><th>0.11</th><th>45%　│　50%　│　55%</th><th>95% 오차폭 (%p)</th><th>보통</th><th>어려움</th></tr>${rows.join('')}</table></section>
<p>0.10은 ${fmt(base.games)}판, 0.11은 조정에 쓰지 않은 별도 난수 구간입니다. 양쪽의 에너지 회복 속도와 시작 자원은 같고 보통·어려움의 카드 선택 정책을 절반씩 적용했습니다. 실제 플레이어의 승률과는 다를 수 있습니다.</p>
<details open><summary>영웅별 승률을 계산한 방법</summary>
<p>두 덱에 공통 카드 7장을 넣고 마지막 한 자리만 서로 다른 영웅으로 채웠습니다. 카드 순서와 AI의 난수 흐름을 덱에 고정하고 진영을 바꿔 두 번 대전했습니다. 한쪽에만 든 영웅에게 승리 1점, 무승부 0.5점, 패배 0점을 부여했습니다. 표의 오차폭은 진영 교환 두 판을 하나의 관측으로 묶고 독립적인 대전 쌍의 분산 상한 0.25를 적용한 보수적인 근사치입니다. 난이도별 값은 여섯 묶음의 반올림된 통계로 계산한 근삿값입니다. 열두 명 전체에 대한 동시 신뢰구간은 아닙니다.</p>
<p>재현 명령은 pixel 폴더에서 <code>node balance.cjs ${d.rounds} ${d.offset}</code>입니다. 이전 규칙은 <code>RB_RULES=10 node balance.cjs ${base.rounds} ${base.offset}</code>로 재현합니다.</p></details>
<h2>영웅별 능력치</h2><p>취소선은 이전 값입니다. 공격 간격은 전투에서 1/30초 단위로 반올림한 기본 대기 시간입니다. 실바는 한 명 기준입니다. 세 번째 공격이 궁극기입니다.</p>
<section><table><tr><th>영웅</th><th>비용</th><th>체력</th><th>공격</th><th>사거리</th><th>이동 속도</th><th>간격 (초)</th><th>궁극기</th></tr>${cards.join('')}</table></section>
<h2>66개 대진별 승률 (%)</h2>
<p>왼쪽 영웅의 덱이 위쪽 영웅의 덱을 상대했을 때의 승률입니다. 대진당 ${fmt(2*d.rounds)}판이며 초록색은 50% 이상, 주황색은 50% 미만입니다.</p>
<section><table><tr><th>행 ↓</th>${names.map(n=>'<th>'+n+'</th>').join('')}</tr>${matrix.join('')}</table></section></html>`
fs.writeFileSync('Balance-0.11.html',html)
