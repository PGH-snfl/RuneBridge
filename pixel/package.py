from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json,base64
scripts=['art.js','sim.js','audio.js','online.js','atlas.js','classic.js','rig.js','battlefield.js','motion.js','game.js']
assets=['hero8','hero9','hero10','hero11','classic', 'pass0', 'pass4', 'unit0', 'unit1', 'unit2', 'unit3', 'unit4', 'unit5', 'unit6', 'unit7', 'diag0', 'diag2', 'diag4', 'diag6']+['badges','cover','faces','meadow','oak','props']
html=Path('index.html').read_text().replace('<link rel="manifest" href="manifest.webmanifest">','')
html=html.replace('url(Jua.ttf)','url(data:font/ttf;base64,'+base64.b64encode(Path('Jua.ttf').read_bytes()).decode()+')').replace('</head>','<!--'+Path('Jua-OFL.txt').read_text()+'--></head>')
data={k:'data:image/webp;base64,'+base64.b64encode(Path(k+'.webp').read_bytes()).decode() for k in assets}
for k in ('Muradin','Muradin-steps'):
    data[k]='data:image/png;base64,'+base64.b64encode(Path(k+'.png').read_bytes()).decode()
html=html.replace('<body>','<body><script>window.embedded='+json.dumps(data)+'</script>')
for f in scripts:
    html=html.replace(f'<script src="{f}"></script>','<script>'+Path(f).read_text()+'</script>')
Path('RuneBridge.html').write_text(html)
Path('Muradin.html').write_text(html)
with ZipFile('RuneBridge.zip','w',ZIP_DEFLATED) as out:
    for pattern in ['Muradin-walk.gif','reviews/**/*','*.ttf','*.txt','directions.mp4','heroes.jpg','gameplay.mp4','*.js','*.webp','*.png','*.md','*.html','*.webmanifest','*.py','*.sh','*.cjs','native/**/*']:
        for f in Path('.').glob(pattern):
            if f.is_file() and f.suffix not in ['.apk','.jks']: out.write(f)
