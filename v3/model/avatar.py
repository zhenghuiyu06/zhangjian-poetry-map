import asyncio,functools,threading,http.server
from playwright.async_api import async_playwright
import base64
async def main():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory='.')); threading.Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=await b.new_page(); g.on('pageerror',lambda e:print('ERR',e)); await g.goto(f'http://127.0.0.1:{s.server_port}/t/i.html?w=100&h=100&cols=1&v=rest@0&glb=../out/xiaotong.glb'); await g.wait_for_function('document.title!==""',timeout=180000)
        for name,clip,o,U,cx,cy,az,el,px in (('avatar','idle',{},5.2,0,-.15+2.6,None,None,960),('head','idle',{},2.55,.10,3.62,-16,2,512)):
            u=await g.evaluate('''([clip,o,U,cx,cy,az,el,px])=>{const {T,sc,m}=S; m.set(clip,0.4,o); const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); R.setSize(px,px); R.setClearColor(0,0); R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.12; R.shadowMap.enabled=true; const h=U/2,c=new T.OrthographicCamera(-h,h,h,-h,.1,60); if(az===null){c.position.set(-10,cy+2.4,17);c.lookAt(0,cy,.12)}else{const A=az*Math.PI/180,E=el*Math.PI/180;c.position.set(cx+Math.sin(A)*Math.cos(E)*20,cy+Math.sin(E)*20,Math.cos(A)*Math.cos(E)*20);c.lookAt(cx,cy,0)} R.render(sc,c); return R.domElement.toDataURL('image/png')}''',[clip,o,U,cx,cy,az,el,px]); open(f'out/{name}.png','wb').write(base64.b64decode(u.split(',')[1]))
        await b.close()
asyncio.run(main())
from PIL import Image,ImageDraw,ImageFilter
R='/home/claude/zhenghuiyu06/zhangjian-poetry-map/v3/assets/'
a=Image.open('out/avatar.png').convert('RGBA'); sh=Image.new('RGBA',a.size,0); d=ImageDraw.Draw(sh); W=a.width; k=W/5.2; y=W-.15*k; cy=W-.15*k-.05*k; d.ellipse([W/2-.92*k,cy-.12*k,W/2+.90*k,cy+.12*k],fill=(22,42,50,150)); sh=sh.filter(ImageFilter.GaussianBlur(W*.016)); sh.alpha_composite(a); sh.resize((320,320),Image.LANCZOS).save(R+'xiaotong-wolf-avatar.webp',quality=88,method=6)
Image.open('out/head.png').convert('RGBA').resize((192,192),Image.LANCZOS).save(R+'xiaotong-head.webp',quality=88,method=6)
import os; print([(f,os.path.getsize(R+f)) for f in('xiaotong-wolf-avatar.webp','xiaotong-head.webp')])
