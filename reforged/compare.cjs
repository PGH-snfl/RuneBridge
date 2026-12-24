// Render release screenshots together at a fixed density without resampling.
const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const page=await b.newPage({viewport:{width:1340,height:1840}})
 const rows=[['0.5','../backup/v5/'],['0.6','./']].map(([v,path])=>`<section><h2>RUNE BRIDGE <b>${v}</b></h2><div>${['preview','deck','battle'].map(key=>`<img src="data:image/png;base64,${fs.readFileSync(path+key+'.png').toString('base64')}">`).join('')}</div></section>`).join('')
 await page.setContent(`<style>body{background:#0c1930;color:white;margin:0 24px;font:700 23px Arial;letter-spacing:3px}h2{margin:0;line-height:78px}b{color:#ffce54}div{display:flex;gap:16px}img{width:420px;height:820px;box-shadow:0 0 0 1px #40628b}</style>${rows}`)
 await page.screenshot({path:'comparison.png'})
 }finally{await b.close()}
})()
