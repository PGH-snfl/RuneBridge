const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1324,height:831}})
 const panel=(name,path)=>`<section><div>${name}</div><img src="data:image/${path.endsWith('jpg')?'jpeg':'png'};base64,${fs.readFileSync(path).toString('base64')}"></section>`
 const html=panel('0.6　변경 전','reviews/before/action420.png')+panel('사용자 제공 레퍼런스',process.argv[2]||'reviews/reference.jpg')+panel('0.7　최종 렌더링','reviews/final/action420.png')
 await page.setContent(`<style>body{margin:16px;display:flex;gap:16px;background:#121e29;color:white;font:700 20px sans-serif}div{height:52px;line-height:48px}section:last-child{color:#ffd875}img{display:block;width:420px;height:747px}</style>${html}`)
 await page.screenshot({path:'comparison.png'})
 }finally{await browser.close()}
})()
