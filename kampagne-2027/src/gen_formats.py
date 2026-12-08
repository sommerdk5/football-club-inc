# Generates format layouts from the approved key visual (concept J).
HEAD='<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="base.css"><style>html,body{background:transparent}</style></head><body>\n'
ART='../assets/art_J_3x.png'
CREDIT='Foto: Mackenhauer Foto · Benjamin Christensen Foto · Dronefoto: Kim Sommer · Arkivfoto: arkiv.dk'
BG='radial-gradient(80% 60% at 50% 40%,#0f4a2f 0%,#072b1b 50%,#03140c 100%)'

def text(cx,top,s,w):
    L=cx-w/2
    def line(t,css): return f' <div class="abs" style="left:{L}px;width:{w}px;top:{t}px;text-align:center;{css}">'
    return (line(top,f'font-size:{150*s}px;text-shadow:0 8px 30px rgba(0,0,0,.6)').replace('class="abs"','class="abs disp"')+'Fodboldopstart</div>\n'
     +f' <div class="abs" style="left:{L}px;width:{w}px;top:{top+126*s}px;display:flex;justify-content:center;align-items:center;gap:{26*s}px"><div class="rule" style="width:{90*s}px"></div><div class="disp" style="font-size:{96*s}px;color:var(--clubhi)">2027</div><div class="rule" style="width:{90*s}px"></div></div>\n'
     +line(top+214*s,f'font-size:{24*s}px;letter-spacing:.22em;color:var(--gold)').replace('class="abs"','class="abs lbl"')+'Lørdag 30. januar · Kl. 13.00 · Skals Hallen</div>\n'
     +line(top+248*s,f'font-size:{17*s}px;letter-spacing:.3em;color:rgba(255,255,255,.8)').replace('class="abs"','class="abs lbl"')+'Med arrangement bagefter</div>\n'
     +line(top+278*s,f'font-family:Playfair Display,serif;font-style:italic;font-size:{28*s}px;color:var(--cream)')+'Skals FF – Stolthed gennem generationer</div>\n')

def page(name,W,H,art,txt,credit_css,bg=BG,with_text=True,transparent=False,with_art=True):
    c=f'<div class="c" style="width:{W}px;height:{H}px;background:{"transparent" if transparent else bg}">\n'
    if with_art: c+=art
    if not transparent: c+=' <div class="grain"></div>\n'
    if with_text: c+=txt+f' <div class="credit" style="{credit_css}">{CREDIT}</div>\n'
    open(name,'w').write(HEAD+c+'</div></body></html>')

def art(x,y,w,mask):
    return f' <img class="abs" src="{ART}" style="left:{x}px;top:{y}px;width:{w}px;-webkit-mask-image:{mask};mask-image:{mask}">\n'

# Square 1080x1080
m='linear-gradient(to right,transparent 0,#000 9%,#000 91%,transparent 100%)'
page('fmt_kvadrat.html',1080,1080,art(108,0,864,m),text(540,800,.8,1080),'right:24px;bottom:10px')
# Story 1080x1920
m='linear-gradient(to bottom,transparent 0,#000 7%,#000 88%,transparent 100%)'
SB='radial-gradient(90% 45% at 50% 40%,#0f4a2f 0%,#072b1b 50%,#03140c 100%)'
st=art(0,250,1080,m)
page('fmt_story.html',1080,1920,st,text(540,1250,1,1080),'left:0;right:0;text-align:center;bottom:270px',bg=SB)
page('bg_story.html',1080,1920,st,'','',with_text=False,bg=SB)
# Facebook cover 1640x624
m='linear-gradient(to right,transparent 0,#000 14%,#000 92%,transparent 100%)'
page('fmt_fbcover.html',1640,624,art(900,-10,674,m),text(560,214,.62,700),'left:210px;width:700px;text-align:center;bottom:14px;font-size:10px')
# Website banner 1920x600
m='linear-gradient(to right,transparent 0,#000 14%,#000 92%,transparent 100%)'
page('fmt_banner.html',1920,600,art(1170,-10,648,m),text(640,170,.8,900),'left:190px;width:900px;text-align:center;bottom:16px;font-size:11px')
# Print A-series portrait (1:1.4142) -> base 1080x1527
m='linear-gradient(to bottom,transparent 0,#000 5%,#000 100%)'
page('fmt_print.html',1080,1527,art(0,60,1080,m),text(540,1062,1,1080),'left:0;right:0;text-align:center;bottom:18px')
# Feed 4:5 layers: background only, text only (transparent)
page('bg_feed.html',1080,1350,art(0,0,1080,'none'),'','',with_text=False)
page('lag_tekst_feed.html',1080,1350,'',text(540,1000,1,1080),'right:24px;bottom:16px',transparent=True,with_art=False)
