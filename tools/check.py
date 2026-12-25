"""Cut-off check at every settled beat: digits, clock, family and text stay on screen and out from under the nav;
text never sits on an object; body text is big enough. python tools/check.py URL"""
import sys,os,json
from playwright.sync_api import sync_playwright
U=sys.argv[1]
TXT='''()=>{const o=[],vis=e=>{for(let q=e;q&&q!==document.body;q=q.parentElement){const c=getComputedStyle(q);if(c.visibility=='hidden'||c.display=='none'||+c.opacity<.5||c.clipPath!='none')return false}return true};
const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!n.data.trim()||e.closest('script,footer')||!vis(e))continue;const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects())o.push([n.data.trim().slice(0,28),b.left,b.top,b.right,b.bottom,parseFloat(getComputedStyle(e).fontSize),!!e.closest('header,.banner')])}return o}'''
hit=lambda a,b,p=0:a[0]<b[2]-p and b[0]<a[2]-p and a[1]<b[3]-p and b[1]<a[3]-p
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=gl-egl','--ignore-gpu-blocklist'],env={**os.environ,'__EGL_VENDOR_LIBRARY_FILENAMES':'/usr/share/glvnd/egl_vendor.d/10_nvidia.json'})
    for W,H in [(1513,784),(1366,650),(1100,600),(1920,1080),(390,844),(844,390)]:
        m=min(W,H)<500;c=b.new_context(viewport={'width':W,'height':H},has_touch=m,is_mobile=m);g=c.new_page();er=[]
        g.on('console',lambda x:er.append(x.text[:300]) if x.type in('error','warning') and 'ReadPixels' not in x.text else None);g.on('pageerror',lambda e:er.append(str(e)[:300]))
        g.goto(U);g.wait_for_function('window.__d');g.wait_for_timeout(2000);out=[]
        for v in g.evaluate('__d.beats()'):
            g.evaluate(f'__d.set({v})');g.wait_for_timeout(200);T=g.evaluate(TXT);D=g.evaluate('__d.digits()');B=g.evaluate('__d.body()');F=g.evaluate('__d.fam()');f=[]
            navs=g.evaluate("[...document.querySelectorAll('.top a')].map(a=>{const r=a.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]})");ban=g.evaluate("document.querySelector('.banner').getBoundingClientRect().bottom")
            O=[['digit']+x for x in D]+[['clock']+B]+F
            for o in O:
                r=o[1:]
                if r[0]<2 or r[2]>W-2 or (r[1]<ban and not(o[0]=='fan' or abs(v-4.55)<.01)) or r[3]>H:f.append(('cut',o[0],[round(z) for z in r]))
                if o[0] in('digit','clock') and any(hit(r,n,3) for n in navs):f.append(('under nav',o[0],[round(z) for z in r]))
            for t in T:
                r=t[1:5]
                if r[0]<8 or r[2]>W-8 or r[1]<0 or r[3]>H-2:f.append(('text off',t))
                if not t[6]:
                    if t[5]<(16 if m else 18)-.1:f.append(('small',t))
                    for o in O:
                        if o[0]!='digit' and hit(r,o[1:],6) or o[0]=='digit' and hit(r,o[1:],10):f.append(('text on '+o[0],t[0],[round(z) for z in r],[round(z) for z in o[1:]]))
            if f:out.append((v,f[:4]))
        # 45 stops down the whole page: numerals stay in frame, and a readable face agrees with them
        n=rd=0
        for i in range(45):
            v=round(i/44*8.98,3);g.evaluate(f'__d.set({v})');D=g.evaluate('__d.digits()');F=g.evaluate('__d.face()');f=[]
            for r in D:
                if r[0]<0 or r[2]>W or r[1]<0 or r[3]>H:f.append(('digit out',[round(z) for z in r]))
            if F['read']:
                rd+=1
                if F['hour']>4 or F['min']>8:f.append(('hands',F))
            if f:out.append((v,f[:3]))
            n+=1
        print('  ',n,'stops,',rd,'with a readable face');sw=g.evaluate('document.documentElement.scrollWidth');bad+=len(out)+len(er)+(sw>W);print(f'{W}x{H}','PASS' if not out else '',er[:2],'' if sw<=W else 'SIDE SCROLL');[print('  ',json.dumps(o)[:420]) for o in out];c.close()
    b.close()
print('ALL PASS' if not bad else f'{bad} problems');sys.exit(bool(bad))
