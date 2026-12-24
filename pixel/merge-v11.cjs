// Merge the non-overlapping trials, never averaging rounded win rates
// for the overall metric. Each matrix entry contains exact half-points.
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir=__dirname+'/reviews/v11/'
const blocks=Array.from({length:6},(_,k)=>{
 const offset=31000+k*300
 const d=JSON.parse(fs.readFileSync(dir+'blocks/'+offset+'.json'))
 assert.equal(d.offset,offset)
 assert.equal(d.rounds,300)
 assert.equal(d.games,39600)
 assert.deepEqual(d.deck,require('./sim').deck)
 assert.deepEqual(d.combat,require('./sim').combat)
 return d
})
const sum=fn=>blocks.reduce((a,b)=>a+fn(b),0)
const n=sum(b=>b.n)
const {deck,combat,offset}=blocks[0]
const matrix=deck.map((_,i)=>deck.map((_,j)=>sum(b=>b.matrix[i][j])))
const rates=matrix.map(row=>+(100*row.reduce((a,b)=>a+b)/n).toFixed(2))
const modes=blocks[0].modes.map(({name},m)=>{
 const count=sum(b=>b.modes[m].count)
 return {name,count,rates:deck.map((_,i)=>+(sum(b=>b.modes[m].rates[i]*b.modes[m].count)/count).toFixed(1))}
})
// An upper bound on the standard error if each mirrored pair is one
// independent observation in [0,1], with variance at most 1/4.
const margin95=deck.map(()=>Math.ceil(9800/Math.sqrt(n/2))/100)
const merged={modes,margin95,combat,rounds:sum(d=>d.rounds),offset,games:sum(d=>d.games),draws:sum(d=>d.draws),seat0:sum(d=>d.seat0),n,rates,deck,matrix}
fs.writeFileSync(dir+'validation.json',JSON.stringify(merged,null,2))
console.log(merged.games,merged.rates)
