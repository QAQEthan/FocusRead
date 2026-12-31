from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
base=Path(__file__).parent
ext=base/'extension'
json.loads((ext/'manifest.json').read_text())
html=(base/'demo.html').read_text().replace('/*READER*/',(ext/'reader.js').read_text())
(base/'FocusRead.html').write_text(html)
(base/'docs').mkdir(exist_ok=True)
(base/'docs/index.html').write_text(html)
with ZipFile(base/'FocusRead.zip','w',ZIP_DEFLATED) as f:
    for name in ['manifest.json','background.js','reader.js','focus.svg','book.svg']:f.write(ext/name,name)
