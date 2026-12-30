from pathlib import Path
from urllib.parse import quote
s=Path('dist/index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+Path('dist/style.css').read_text()+'</style>')
for f in ('engine.js','app.js'):s=s.replace('<script src="'+f+'"></script>','<script>'+Path('dist/'+f).read_text()+'</script>')
s=s.replace('href="audit.sql" download','href="data:text/plain;charset=utf-8,'+quote(Path('dist/audit.sql').read_text())+'" download="audit.sql"').replace('<a href="FG-Reconcile.html" download>Offline app</a>','')
assert '<script src=' not in s
Path('dist/FG-Reconcile.html').write_text(s)
