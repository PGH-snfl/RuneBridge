from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json,base64
scripts=['art.js','sim.js','audio.js','online.js','rig.js','battlefield.js','motion.js','game.js']
assets=['badges','cover','faces','grove','keeps']
html=Path('index.html').read_text().replace('<link rel="manifest" href="manifest.webmanifest">','')
html=html.replace('url(Jua.ttf)','url(data:font/ttf;base64,'+base64.b64encode(Path('Jua.ttf').read_bytes()).decode()+')').replace('</head>','<!--'+Path('Jua-OFL.txt').read_text()+'--></head>')
data={k:'data:image/webp;base64,'+base64.b64encode(Path(k+'.webp').read_bytes()).decode() for k in assets}
html=html.replace('<body>','<body><script>window.embedded='+json.dumps(data)+'</script>')
for f in scripts:
    html=html.replace(f'<script src="{f}"></script>','<script>'+Path(f).read_text()+'</script>')
Path('RuneBridge.html').write_text(html)
with ZipFile('RuneBridge.zip','w',ZIP_DEFLATED) as out:
    for pattern in ['*.ttf','*.txt','directions.mp4','heroes.jpg','gameplay.mp4','*.js','*.webp','*.png','*.md','*.html','*.webmanifest','*.py','*.sh','*.cjs','native/**/*']:
        for f in Path('.').glob(pattern):
            if f.is_file() and f.suffix not in ['.apk','.jks']: out.write(f)
