const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage()
 await page.route('**/poses.html',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
 await page.goto('http://127.0.0.1:8084/poses.html')
 const out=await page.evaluate(async()=>{
  const {hero,loadArt,stride,missile,flight}=await import('./units.js'),{T}=await import('./shapes.js')
  await loadArt()
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setSize(2048,1536)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-40,40,30,-30,1,230)
  cam.position.set(0,16,105);cam.lookAt(0,0,0)
  const key=new T.DirectionalLight('#fff1cf',2.32);key.position.set(-28,44,39)
  scene.add(key,new T.HemisphereLight('#fff9ec','#d7adc0',1.23))
  renderer.setClearColor('#1a2c42');renderer.clear();renderer.autoClear=false
  for(let i=0;i<12;i++){
   for(let j=0;j<4;j++){
    const m=hero(i,0,true)
    scene.add(m.root);m.root.position.set((i%2*4+j-3.5)*9.3-.7,(2.5-Math.floor(i/2))*10-3.4,0)
    m.root.scale.setScalar(.175)
    m.heading=[0,2,4,1][j]*Math.PI/4
    m.pose(0,null,0,j===3?.87:0,j===3)
   }
  }
  renderer.render(scene,cam)
  const data=renderer.domElement.toDataURL()
  for(let i=0;i<12;i++){
   const m=hero(i),mesh=m.root.children[0].children[0],point=new T.Vector3()
   const inputs=[[null],[stride[i]*.5],[stride[i]],[null,.5],[null,0,.8],[null,.75,0,true],[null,0,.8,true],
    [null,0,0,false,false,.17,.8],[null,0,0,false,false,.17,0,1,1],
    [null,0,.8,false,false,.17,0,1,0,1]]
   for(let dir=0;dir<8;dir++){
    m.heading=dir*Math.PI/4
    const samples=new Set()
    for(const args of inputs){
     m.pose(1,...args)
     m.root.updateMatrixWorld(true)
     const {position,skinWeight}=mesh.geometry.attributes
     for(let k=0;k<position.count;k++){
      if(Math.abs(skinWeight.getX(k)+skinWeight.getY(k)-1)>1e-6)throw Error('invalid weights')
      mesh.getVertexPosition(k,point).applyMatrix4(mesh.matrixWorld)
      if(!Number.isFinite(point.lengthSq()))throw Error('invalid joint transform '+[i,dir,args])
     }
     samples.add([mesh.geometry.id,...mesh.skeleton.bones[2].matrixWorld.elements].join(','))
    }
    if(samples.size!==inputs.length)throw Error('repeated poses '+[i,dir,samples.size])
    if([1,2,6,10].includes(i)){
     const shot=missile(i),x=90*Math.sin(m.heading),z=90*Math.cos(m.heading)
     for(const p of [0,.3,.65,1]){
      flight(shot,i,p,x,z,-8)
      if(!shot.quaternion.toArray().every(Number.isFinite))throw Error('invalid shot')
     }
     if(shot.position.distanceTo(new T.Vector3(x,-8,z))>1e-5)throw Error('missed target')
    }
    m.pose(1,null)
    if(mesh.rotation.z!==0||mesh.position.y!==0)throw Error('motion did not reset')
   }
   m.dispose()
  }
  return data
 })
 fs.writeFileSync('reviews/poses.png',Buffer.from(out.split(',')[1],'base64'));console.log('12 x 8 x 10 and 4 projectile paths PASS')
 }finally{await b.close()}
})()
