const fs=require('node:fs'),assert=require('node:assert/strict')
const d=require('./reviews/balance/final.json'),base=require('./reviews/balance/base.json')
const rules=require('./sim')
assert.deepEqual(d.deck,rules.v9.deck)
assert.deepEqual(base.deck,rules.legacy.deck)
const names=d.deck.map(c=>c[0])
const fmt=n=>n.toLocaleString('ko-KR')
const rows=names.map((name,i)=>{
 const row=d.matrix[i]
 row.forEach((v,j)=>assert.equal(v+d.matrix[j][i],i===j?0:d.rounds*2))
 assert.equal(+(100*row.reduce((a,b)=>a+b)/d.n).toFixed(2),d.rates[i])
 const stats=d.deck[i].slice(2,6).map((v,j)=>{
   const a=base.deck[i][j+2]
   return '<td>'+(a===v?v:'<small>'+a+' → </small>'+v)+'</td>'
 }).join('')
 return '<tr><th>'+name+'</th><td>'+base.rates[i].toFixed(2)+'%</td><td><b>'+d.rates[i].toFixed(2)+'%</b></td>'+stats+'</tr>'
})
const cells=d.matrix.map((row,i)=>'<tr><th>'+names[i]+'</th>'+row.map((score,j)=>{
 if(i===j)return '<td>—</td>'
 const v=score*100/(2*d.rounds),bg=v>=50?'72,227,187':'255,135,104'
 return '<td style="background:rgba('+bg+','+Math.min(.6,.04+Math.abs(v-50)*.11)+')">'+v.toFixed(2)+'</td>'
}).join('')+'</tr>')
const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>룬브릿지 0.9 대전 분석</title>
<style>
body{background:#081425;color:#f2f7ff;font:16px/1.6 system-ui;margin:28px auto;max-width:920px;padding:0 16px}p,small{color:#acc2d9}h1,h2{line-height:1.3}h2{margin-top:40px}b{color:#7dfad4}strong{color:#ffcd76}div{overflow:auto}table{border-spacing:3px;font-variant-numeric:tabular-nums;width:100%;white-space:nowrap;font-size:14px}td,th{text-align:center;padding:7px;background:#122844;border-radius:5px}th{background:#1e3857;position:sticky;left:0}img{width:48%;max-width:420px;border-radius:14px}details{padding:12px 0}summary{cursor:pointer;color:#92dcff}
</style>
<strong>RUNE BRIDGE　/　0.9</strong><h1>영웅별 밸런스 검증</h1>
<p>최종 AI 대전 ${fmt(d.games)}판에서 영웅별 승률은 <b>${Math.min(...d.rates)}~${Math.max(...d.rates)}%</b>였습니다. 1진영 ${fmt(d.seat0)}승, 2진영 ${fmt(d.games-d.seat0-d.draws)}승, 무승부 ${d.draws}판입니다.</p>
<h2>카드 한 장을 교체했을 때의 승률</h2>
<p>두 덱의 공통 카드 7장을 유지하고 남은 한 자리만 바꿨습니다. 해당 영웅이 한쪽에만 포함된 경기에서 승리하면 1점, 비기면 0.5점으로 계산했습니다. 초기 ${fmt(base.games)}판과 최종 검증은 같은 AI 정책과 서로 다른 난수 구간을 사용했습니다.</p>
<div><table><tr><th>영웅</th><th>초기</th><th>최종</th><th>체력</th><th>공격</th><th>사거리</th><th>이동 속도</th></tr>${rows.join('')}</table></div>
<h2>영웅 조합별 승률 (%)</h2>
<p>행의 영웅을 선택한 덱이 열의 영웅을 선택한 덱을 상대했을 때의 결과입니다. 각 조합은 ${fmt(2*d.rounds)}판입니다. 녹색은 50% 이상, 주황색은 50% 미만입니다.</p>
<div><table><tr><th>행 ↓</th>${names.map(n=>'<th>'+n+'</th>').join('')}</tr>${cells.join('')}</table></div>
<details open><summary>측정 조건과 한계</summary>
<p>보통·어려움 AI의 카드 선택 전략을 절반씩 사용했습니다. 양쪽 모두 에너지 6으로 시작해 동일한 속도로 충전합니다. 36가지 대진에서 카드 순서와 AI 난수 흐름을 유지한 채 진영을 교환했습니다. 영웅당 ${fmt(d.n)}판입니다. 전체 덱 경기의 결과이므로 영웅끼리 단독으로 싸운 승률이나 실제 이용자 승률과는 다릅니다.</p>
<p>pixel 폴더에서 <code>node balance.cjs ${d.rounds} ${d.offset}</code> 명령으로 재현할 수 있습니다.</p></details>
<h2>전투 화면 변경 전과 후</h2>
<img alt="이전" src="reviews/balance/before-select.png"> <img alt="개선" src="reviews/balance/after-select.png">
<h2>브라우저 플레이</h2>
<img alt="스킬" src="reviews/balance/match-skill.png"> <img alt="결과" src="reviews/balance/match-result.png">
</html>`
fs.writeFileSync('Balance.html',html)
