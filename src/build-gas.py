# يحوّل ملفات التطبيق إلى ملفات HtmlService في مجلد gas/
import re,pathlib
R=pathlib.Path(__file__).resolve().parent.parent; G=R/'gas'
idx=(R/'index.html').read_text()
idx=idx.replace('<link rel="stylesheet" href="css/app.css">',"<?!= include('Styles'); ?>")
idx=idx.replace('<script src="js/data.js"></script>',"<?!= include('Data'); ?>")
idx=idx.replace('<script src="js/app.js"></script>',"<?!= include('App'); ?>")
idx=re.sub(r'<meta name="viewport"[^>]*>\n','',idx)  # يضيفه doGet
idx=idx.replace('· التلاوات بصوت الشيخ مشاري العفاسي','· التلاوات بصوت الشيخ مشاري العفاسي من everyayah.com')
(G/'Index.html').write_text(idx)
(G/'Styles.html').write_text('<style>\n'+(R/'css/app.css').read_text()+'\n</style>\n')
for n,f in [('Data','js/data.js'),('App','js/app.js')]:
    t=(R/f).read_text()
    assert '</script' not in t
    (G/(n+'.html')).write_text('<script>\n'+t+'\n</script>\n')
print('ok',[ (p.name,p.stat().st_size) for p in sorted(G.iterdir())])
