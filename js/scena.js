// Sfondo notturno calcolato dalla scheda grafica (WebGL):
// cielo, stelle, aurora, luna, nuvole, montagne, paese illuminato, colline con abeti, neve.
const FRAG = `
precision highp float;
uniform vec2 R;uniform float T,S;uniform vec2 MOON;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 pal(float k){k=mod(k,4.);return k<1.?vec3(1.,.2,.15):k<2.?vec3(1.,.75,.25):k<3.?vec3(.2,1.,.5):vec3(.3,.6,1.);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hFar(float x){return -.07+.16*fbm(vec2(x*1.1,3.7));}
float hVil(float x){return -.2+.05*fbm3(vec2(x*2.6,7.1));}
float hMid(float x){return -.31+.06*fbm3(vec2(x*2.,11.3));}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/R.y;float px=1.6/R.y;float y=p.y;
 vec3 col=mix(vec3(.07,.17,.34),vec3(.008,.02,.07),smoothstep(-.3,.5,y));
 col+=vec3(.06,.2,.3)*exp(-(y+.15)*(y+.15)*16.);
 vec2 sq=vec2(p.x+S*.01,y)*110.;vec2 c=floor(sq),f=fract(sq)-.5;float h=hash(c);
 if(h>.955){float s=pow(hash(c+7.),4.);float tw=.65+.35*sin(T*(1.5+3.*hash(c+3.))+h*50.);vec2 o=(vec2(hash(c+1.),hash(c+2.))-.5)*.6;float d=length(f-o);
  col+=vec3(.82,.9,1.)*(smoothstep(.13,0.,d)*(.35+1.5*s)+s*.5*exp(-abs(f.x-o.x)*30.)*smoothstep(.5,0.,abs(f.y-o.y))+s*.5*exp(-abs(f.y-o.y)*30.)*smoothstep(.5,0.,abs(f.x-o.x)))*tw*smoothstep(-.12,.2,y);}
 for(int i=0;i<3;i++){float fi=float(i);float x=p.x*1.25+S*.02+fi*.9;
  float cy=.29+.05*sin(x*1.8+fi+T*.08)+.07*(fbm3(vec2(x*1.4,fi+T*.03))-.5)+fi*.028;float dy=y-cy;
  float cu=exp(-max(dy,0.)*8.)*smoothstep(-.012,0.,dy)*(.4+.6*noise(vec2(x*22.,fi*3.+T*.25)));
  col+=mix(vec3(.15,.9,.55),vec3(.25,.45,1.),fi*.5)*cu*.11;}
 vec2 mq=p-MOON;float md=length(mq);float mr=.07;
 col+=vec3(1.,.9,.72)*exp(-md*7.)*.36+vec3(.45,.6,1.)*exp(-md*2.4)*.12;
 col+=vec3(.55,.68,1.)*.06*smoothstep(.018,0.,abs(md-.25));
 float ang=atan(mq.y,mq.x);
 float ray=noise(vec2(ang*7.,T*.05))*noise(vec2(ang*15.+5.,-T*.04));
 col+=vec3(.62,.72,1.)*ray*ray*.8*exp(-md*1.9)*smoothstep(mr,mr+.08,md)*smoothstep(.45,-.25,y);
 vec2 mn=mq/mr;float mz=sqrt(max(0.,1.-dot(mn,mn)));
 vec3 mc=vec3(1.,.96,.86)*(.8+.2*fbm(mq*40.))*(.72+.28*mz)-vec3(.13,.13,.09)*smoothstep(.5,.72,fbm(mq*16.+4.))-vec3(.06)*smoothstep(.55,.7,fbm(mq*70.+9.));
 col=mix(col,mc*1.45,smoothstep(mr+px,mr-px,md));
 for(int k=0;k<2;k++){float fk=float(k);
  vec2 cp=vec2(p.x*(.9+fk*.5)+S*(.04+fk*.05)+T*(.006+fk*.004),y*(3.2+fk*1.5)+fk*7.);
  float d=fbm(cp);
  float band=smoothstep(-.06,.06,y-(.02+fk*.13))*(1.-smoothstep(.2,.45,y-fk*.05));
  float cov=smoothstep(.5,.78,d)*band*(.78-fk*.15);
  float lit=fbm3(cp+vec2(-.12,.06));
  vec3 cc=mix(vec3(.05,.07,.15),vec3(.22,.27,.42),smoothstep(.4,.7,lit));
  cc+=vec3(1.,.92,.75)*exp(-md*3.2)*(1.-smoothstep(.5,.85,d))*1.2;
  col=mix(col,cc,cov);}
 vec3 fogc=vec3(.1,.2,.34);
 float xf=p.x+S*.06;float hf=hFar(xf);
 {float dh=(hFar(xf+.003)-hFar(xf-.003))/.006;
  float sn=smoothstep(0.,.06,y-(hf-.09-.04*noise(vec2(xf*30.,1.))));
  vec3 m=mix(vec3(.07,.11,.2),vec3(.48,.58,.78),sn);
  m*=.72+.6*clamp(-dh*.8+.3,0.,1.);
  m=mix(m,fogc,.5);
  col=mix(col,m,smoothstep(hf+px,hf-px,y));}
 float nb=fbm3(vec2((p.x+S*.1)*2.2+T*.025,y*8.));
 col=mix(col,vec3(.24,.33,.48),nb*.34*smoothstep(.07,-.02,y+.13)*smoothstep(-.28,-.17,y));
 float xv=p.x+S*.15;float hv=hVil(xv);
 col+=vec3(1.,.6,.3)*.09*exp(-max(y-hv,0.)*20.)*smoothstep(-.32,-.2,y);
 {vec3 v=mix(vec3(.1,.16,.28),vec3(.3,.4,.56),smoothstep(hv-.05,hv,y));v=mix(v,fogc,.28);
  vec2 wq=vec2(xv*90.,y*110.);vec2 wc=floor(wq),wf=fract(wq)-.5;
  if(hash(wc)>.83&&y>hv-.05)v+=vec3(1.,.65,.3)*(smoothstep(.3,.12,max(abs(wf.x),abs(wf.y)))*1.2+exp(-length(wf)*3.)*.25);
  col=mix(col,v,smoothstep(hv+px,hv-px,y));}
 {float cw=.32;float cx=(floor(xv/cw)+.5)*cw;
  if(hash(vec2(cx,5.))>.55){float b=hVil(cx)-.01;float dx=abs(xv-cx);float dy=y-b;
   float tw=smoothstep(.009+px,.009-px,dx)*step(0.,dy)*step(dy,.05);float sp=step(0.,dy-.05)*smoothstep(px,-px,dx-(.085-dy)*.25)*step(dy,.085);
   vec3 cc=mix(vec3(.08,.12,.22),fogc,.3);if(abs(dy-.035)<.006&&dx<.004)cc=vec3(1.,.7,.35)*1.3;if(dy>.075)cc=vec3(.55,.65,.8);
   col=mix(col,cc,max(tw,sp));}}
 float nb2=fbm3(vec2((p.x+S*.25)*3.+T*.04,y*9.+3.));
 col=mix(col,vec3(.28,.37,.52),nb2*.32*smoothstep(.06,-.02,y+.26)*smoothstep(-.36,-.27,y));
 float xm=p.x+S*.35;float hm=hMid(xm);
 {float dh=(hMid(xm+.003)-hMid(xm-.003))/.006;
  vec3 m=mix(vec3(.15,.22,.36),vec3(.46,.56,.74),smoothstep(hm-.1,hm,y))*(.9-dh*.4);
  m+=vec3(.9,.95,1.)*step(.985,hash(floor(vec2(xm,y)*400.)))*.5;
  col=mix(col,m,smoothstep(hm+px,hm-px,y));}
 for(int j=-1;j<=1;j++){float cw=.045;float cx=(floor(xm/cw)+float(j)+.5)*cw;float rh=hash(vec2(cx*13.,2.));
  if(rh<.35)continue;
  float b=hMid(cx)-.012;float H=.04+.06*hash(vec2(cx,3.));float dy=y-b;float dx=xm-cx;
  float fr=fract((H-dy)/H*3.5);float w=(H-dy)*.36*(.76+.24*fr);
  float a=smoothstep(px,-px,abs(dx)-w)*step(0.,dy)*step(dy,H);
  if(a>0.){vec3 tc=vec3(.025,.07,.08);tc=mix(tc,vec3(.6,.7,.85),smoothstep(w-.006,w-.002,abs(dx))*.9);if(fr>.88)tc=vec3(.6,.7,.85);
   if(rh>.8){vec2 lq=vec2(xm*160.,y*160.);vec2 lc=floor(lq);vec2 lf=fract(lq)-.5;
    if(hash(lc)>.7){float tl=.6+.4*sin(T*4.+hash(lc)*20.);tc+=pal(floor(hash(lc*3.)*4.))*smoothstep(.35,.05,length(lf))*1.8*tl;}}
   col=mix(col,tc,a);}
  if(rh>.8){vec2 sq2=vec2(xm-cx,y-b-H-.004);float sl=length(sq2);col+=vec3(1.,.82,.4)*(smoothstep(.007,.002,sl)*1.4+exp(-sl*60.)*.35);}}
 for(int k=0;k<2;k++){float fk=float(k);float sc=mix(70.,40.,fk);
  vec2 q=vec2(p.x+S*(.3+fk*.3)+sin(T*.5+fk)*.02,y+T*(.05+fk*.04))*sc;vec2 cc=floor(q),ff=fract(q)-.5;
  if(hash(cc+fk*7.)>.8){vec2 o=(vec2(hash(cc+3.),hash(cc+5.))-.5)*.6;col+=vec3(.85,.9,1.)*smoothstep(.12,0.,length(ff-o))*(.45+fk*.25);}}
 col=aces(col*1.02);
 float l=dot(col,vec3(.299,.587,.114));
 col=mix(col*vec3(.9,1.,1.1),col*vec3(1.06,1.,.93),smoothstep(.15,.7,l));
 col=pow(col,vec3(1.06));
 col+=(hash(gl_FragCoord.xy+fract(T))-.5)*.014;
 gl_FragColor=vec4(col,1.);
}`;

export function creaScena(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (tipo, src) => {
    const o = gl.createShader(tipo); gl.shaderSource(o, src); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const uR = U('R'), uT = U('T'), uS = U('S'), uM = U('MOON');

  const scena = {
    canvas,
    scala: 0.6, // frazione della risoluzione dello schermo (si adatta alla velocità del telefono)
    dimensiona() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(64, Math.round(innerWidth * dpr * this.scala));
      const h = Math.max(64, Math.round(innerHeight * dpr * this.scala));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    },
    disegna(t, s, luna) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, t);
      gl.uniform1f(uS, s);
      gl.uniform2f(uM, luna[0], luna[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  scena.dimensiona();
  return scena;
}
