"""load size, frame rate over a 20 s real-time scroll, and the winding toy: python tools/play.py URL"""
import sys,os,math
from playwright.sync_api import sync_playwright
U=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=gl-egl','--ignore-gpu-blocklist'],env={**os.environ,'__EGL_VENDOR_LIBRARY_FILENAMES':'/usr/share/glvnd/egl_vendor.d/10_nvidia.json'})
    for W,H,m in((1513,784,0),(1920,1080,0),(390,844,1)):
        c=b.new_context(viewport={'width':W,'height':H},is_mobile=bool(m),has_touch=bool(m),device_scale_factor=2 if m else 1);g=c.new_page();er=[];sz=[0]
        g.on('console',lambda x:er.append(x.text[:200]) if x.type in('error','warning') else None);g.on('pageerror',lambda e:er.append(str(e)[:200]))
        cd=c.new_cdp_session(g);cd.send('Network.enable');cd.on('Network.loadingFinished',lambda e:sz.__setitem__(0,sz[0]+e['encodedDataLength']))
        g.goto(U);g.wait_for_function("document.documentElement.classList.contains('go')");g.wait_for_timeout(1500)
        r=g.evaluate('''()=>new Promise(d=>{const e=document.documentElement,T=20000,H=e.scrollHeight-innerHeight,F=[],n0=__stat.n;let t0=performance.now(),l=t0;(function f(t){F.push(t-l);l=t;const k=(t-t0)/T;scrollTo(0,H*Math.min(k,1));k<1?requestAnimationFrame(f):(F.sort((a,b)=>a-b),d({fps:Math.round(F.length/((l-t0)/1000)),drawn:__stat.n-n0,frames:F.length,p99:F[F.length*.99|0].toFixed(1),max:F.at(-1).toFixed(1),buf:document.querySelector('#gl').width}))})(t0)})''')
        gpu=g.evaluate("(()=>{const x=document.createElement('canvas').getContext('webgl');const i=x.getExtension('WEBGL_debug_renderer_info');return x.getParameter(i.UNMASKED_RENDERER_WEBGL)})()")
        print(W,H,f'{sz[0]/1024:.0f}KB',r,gpu[:60],er[:3])
        if not m:
            now=lambda:g.evaluate("now.textContent")
            g.evaluate('__go(7.55)');g.wait_for_timeout(1800);q=g.evaluate("(()=>{const r=pad.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width/2]})()");t0=now()
            g.mouse.move(q[0],q[1]-q[2]*.7);g.mouse.down()
            for i in range(1,41):
                a=i/40*math.tau*1.5;g.mouse.move(q[0]+math.sin(a)*q[2]*.7,q[1]-math.cos(a)*q[2]*.7);g.wait_for_timeout(12)
            g.wait_for_timeout(200);t1=now();g.mouse.up();g.click('#mine');g.wait_for_timeout(2600);t2=g.evaluate("now.textContent+' vs '+new Date().toLocaleTimeString()");g.click('#run');g.wait_for_timeout(3000);t3=now();g.click('#run');print('  wound 1.5 turns:',t0,'->',t1,'| my time',t2,'| run 3s',t3)
        c.close()
    b.close()
