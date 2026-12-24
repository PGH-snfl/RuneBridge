// Measure transparent gutters on each sheet. Store source rectangles only.
const {execFileSync:run}=require('child_process')
const fs=require('fs')
function scan(name){
 const diag=name.startsWith('diag'),nrows=diag?4:3,columns=diag?5:name.startsWith('pass')?4:6
 const [w,h]=run('identify',['-format','%w %h',name]).toString().split(' ').map(Number)
 const data=run('convert',[name,'-alpha','extract','-depth','8','gray:-'],{maxBuffer:16000000})
 function seam(mid,pad,cost){
 let best=1e9,idx
 for(let j=Math.round(mid-pad);j<=mid+pad;j++){
 let n=cost(j)+Math.abs(mid-j)*.075
 if(n<best){best=n;idx=j}}
 return idx
 }
 const weight=k=>data[k]>125?1:0
 const rows=Array.from({length:nrows+1},(_,i)=>i).map(r=>r===0?0:r===nrows?h:seam(r*h/nrows,h*.061,y=>{
 let n=0;for(let x=0;x<w;x++)n+=weight(y*w+x);return n}))
 console.log(name,rows)
 return rows.slice(0,-1).map((_,r)=>{
 const y0=rows[r],y1=rows[r+1]
 const cols=Array.from({length:columns+1},(_,p)=>p===0?0:p===columns?w:seam(p*w/columns,w*.045,x=>{
 let n=0;for(let y=y0;y<y1;y++)n+=weight(y*w+x);return n}))
 console.log(cols.join(' '))
 return cols.slice(0,columns).map((x0,p)=>{
 let x1=cols[p+1],bottom=y0,top=y1,sum=0,count=0
 for(let y=y0;y<y1;y++){
 let hits=0
 for(let x=x0;x<x1;x++)if(weight(y*w+x)){
 hits++
 if(y>y0+.33*(y1-y0)&&y<y0+.7*(y1-y0)){sum+=x;count++}
 }
 if(hits>10){bottom=y;top=Math.min(top,y)}
 }
 if(!count||bottom-top<.48*h/nrows)throw Error('check frame '+[name,r,p])
 return [x0,y0,x1-x0,y1-y0,Math.round(sum/count)-x0,bottom-y0,bottom-top+1]
 })
 })
}
const sheets=process.argv.slice(2)
const bounds=(sheets.length?sheets:Array.from({length:8},(_,i)=>'unit'+i+'.png')).map(scan)
if(!sheets.length)fs.writeFileSync('atlas.js','const frames='+JSON.stringify(bounds)+'\nconst passing='+JSON.stringify(['pass0.png','pass4.png'].map(scan))+'\n')
if(!sheets.length)fs.appendFileSync('atlas.js','const diagonal='+JSON.stringify([0,2,4,6].map(n=>scan('diag'+n+'.png')))+'\n')
