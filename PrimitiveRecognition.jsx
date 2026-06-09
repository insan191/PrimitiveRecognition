import { useState, useRef, useCallback } from "react";

// ═══════════════════════════════════════════
//  ПРЕДОБРАБОТКА
// ═══════════════════════════════════════════
function toGray(data,w,h){
  const g=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++) g[i]=Math.round(0.299*data[i*4]+0.587*data[i*4+1]+0.114*data[i*4+2]);
  return g;
}
function gaussBlur(src,w,h){
  const k=[1,4,6,4,1,4,16,24,16,4,6,24,36,24,6,4,16,24,16,4,1,4,6,4,1];
  const dst=new Uint8Array(w*h);
  for(let y=2;y<h-2;y++) for(let x=2;x<w-2;x++){
    let s=0;
    for(let ky=-2;ky<=2;ky++) for(let kx=-2;kx<=2;kx++) s+=src[(y+ky)*w+(x+kx)]*k[(ky+2)*5+(kx+2)];
    dst[y*w+x]=s>>8;
  }
  return dst;
}
function otsu(g,w,h){
  const hist=new Int32Array(256);
  for(let i=0;i<w*h;i++) hist[g[i]]++;
  let sum=0; for(let i=0;i<256;i++) sum+=i*hist[i];
  let sB=0,wB=0,best=0,t=128,total=w*h;
  for(let i=0;i<256;i++){
    wB+=hist[i]; if(!wB)continue;
    const wF=total-wB; if(!wF)break;
    sB+=i*hist[i];
    const v=wB*wF*((sB/wB)-(sum-sB)/wF)**2;
    if(v>best){best=v;t=i;}
  }
  return t;
}

// ═══════════════════════════════════════════
//  FLOOD FILL
// ═══════════════════════════════════════════
function findComponents(bin,w,h){
  const vis=new Uint8Array(w*h);
  const res=[];
  for(let sy=1;sy<h-1;sy++) for(let sx=1;sx<w-1;sx++){
    if(bin[sy*w+sx]!==255||vis[sy*w+sx]) continue;
    const stack=[[sx,sy]],pixels=[];
    let mnX=sx,mxX=sx,mnY=sy,mxY=sy;
    while(stack.length){
      const[cx,cy]=stack.pop(),idx=cy*w+cx;
      if(vis[idx]||bin[idx]!==255) continue;
      vis[idx]=1; pixels.push([cx,cy]);
      if(cx<mnX)mnX=cx; if(cx>mxX)mxX=cx;
      if(cy<mnY)mnY=cy; if(cy>mxY)mxY=cy;
      if(cx+1<w-1&&!vis[cy*w+cx+1]&&bin[cy*w+cx+1]===255)   stack.push([cx+1,cy]);
      if(cx-1>0  &&!vis[cy*w+cx-1]&&bin[cy*w+cx-1]===255)   stack.push([cx-1,cy]);
      if(cy+1<h-1&&!vis[(cy+1)*w+cx]&&bin[(cy+1)*w+cx]===255) stack.push([cx,cy+1]);
      if(cy-1>0  &&!vis[(cy-1)*w+cx]&&bin[(cy-1)*w+cx]===255) stack.push([cx,cy-1]);
    }
    if(pixels.length>=150)
      res.push({pixels,area:pixels.length,bbox:{x:mnX,y:mnY,w:mxX-mnX,h:mxY-mnY}});
  }
  return res.sort((a,b)=>b.area-a.area);
}

// ═══════════════════════════════════════════
//  АЛГОРИТМЫ
// ═══════════════════════════════════════════
function convexHull(pts){
  if(pts.length<3) return pts;
  let s=0;
  for(let i=1;i<pts.length;i++)
    if(pts[i][0]<pts[s][0]||(pts[i][0]===pts[s][0]&&pts[i][1]>pts[s][1])) s=i;
  const hull=[]; let cur=s;
  do{
    hull.push(pts[cur]);
    let nxt=(cur+1)%pts.length;
    for(let i=0;i<pts.length;i++){
      const[ax,ay]=pts[cur],[bx,by]=pts[nxt],[cx,cy]=pts[i];
      if((bx-ax)*(cy-ay)-(by-ay)*(cx-ax)<0) nxt=i;
    }
    cur=nxt;
  }while(cur!==s&&hull.length<=pts.length);
  return hull;
}

function dpSimp(pts,eps){
  if(pts.length<3) return pts;
  const[x1,y1]=pts[0],[x2,y2]=pts[pts.length-1],len=Math.hypot(x2-x1,y2-y1);
  let mD=0,mI=1;
  for(let i=1;i<pts.length-1;i++){
    const[px,py]=pts[i];
    const d=len>0?Math.abs((y2-y1)*px-(x2-x1)*py+x2*y1-y2*x1)/len:Math.hypot(px-x1,py-y1);
    if(d>mD){mD=d;mI=i;}
  }
  if(mD>eps){const L=dpSimp(pts.slice(0,mI+1),eps),R=dpSimp(pts.slice(mI),eps);return[...L.slice(0,-1),...R];}
  return[pts[0],pts[pts.length-1]];
}

// ═══════════════════════════════════════════
//  ГЕОМЕТРИЯ
// ═══════════════════════════════════════════
function computeGeometry(comp){
  const{pixels,area,bbox}=comp;
  const{x:bx,y:by,w:bw,h:bh}=bbox;
  const cx=bx+bw/2, cy=by+bh/2;

  // Граничные пиксели
  const pSet=new Set(pixels.map(([px,py])=>py*100000+px));
  const border=pixels.filter(([px,py])=>
    !pSet.has((py-1)*100000+px)||!pSet.has((py+1)*100000+px)||
    !pSet.has(py*100000+px-1) ||!pSet.has(py*100000+px+1));

  const step=Math.max(1,Math.floor(border.length/500));
  const sparse=border.filter((_,i)=>i%step===0);

  // Выпуклая оболочка
  const hull=convexHull(sparse);

  // Периметр и площадь оболочки
  let perim=0,hArea=0;
  for(let i=0;i<hull.length;i++){
    const[x1,y1]=hull[i],[x2,y2]=hull[(i+1)%hull.length];
    perim+=Math.hypot(x2-x1,y2-y1);
    hArea+=x1*y2-x2*y1;
  }
  hArea=Math.abs(hArea)/2;

  // Округлость по ОБОЛОЧКЕ
  const circularity=perim>0?Math.min(1,(4*Math.PI*hArea)/(perim**2)):0;

  // ── ГЛАВНАЯ МЕТРИКА: анализ углов оболочки ──
  // Для окружности: все углы между соседними рёбрами плавные (~180°)
  // Для прямоугольника: 4 острых угла (~90°) и плавные участки между ними
  // Считаем стандартное отклонение длин рёбер оболочки —
  // у окружности все рёбра одинаковые, у многоугольника разные
  // ── Упрощённая оболочка (DP) — основа для всех метрик ──────
  const eps=Math.max(8,0.08*Math.min(bw,bh));
  const simp=dpSimp(hull,eps);
  const nv=simp.length-1;
  const vertices=Math.max(3,nv);

  // edgeCV считаем по SIMP — только значимые рёбра
  const simpEdges=[];
  for(let i=0;i<nv;i++){
    const[x1,y1]=simp[i],[x2,y2]=simp[(i+1)%nv];
    simpEdges.push(Math.hypot(x2-x1,y2-y1));
  }
  const meanEdge=simpEdges.reduce((s,e)=>s+e,0)/(simpEdges.length||1);
  const stdEdge=Math.sqrt(simpEdges.reduce((s,e)=>s+(e-meanEdge)**2,0)/(simpEdges.length||1));
  // Ромб: все 4 ребра равные → edgeCV ≈ 0.01–0.05
  // Прямоугольник: 2 длины + 2 ширины → edgeCV ≈ 0.30–0.55
  // Квадрат: все равные → edgeCV ≈ 0.01–0.08
  const edgeCV=meanEdge>0?stdEdge/meanEdge:1;

  // Углы в вершинах simp
  const angles=[];
  for(let i=0;i<nv;i++){
    const[ax,ay]=simp[i],[bx,by]=simp[(i+1)%nv],[cx2,cy2]=simp[(i+2)%nv];
    const ux=ax-bx,uy=ay-by,vx=cx2-bx,vy=cy2-by;
    const dot=ux*vx+uy*vy;
    const cross=ux*vy-uy*vx;
    const ang=Math.atan2(Math.abs(cross),dot)*180/Math.PI;
    angles.push(ang);
  }
  const meanAngle=angles.reduce((s,a)=>s+a,0)/(angles.length||1);
  // Для окружности meanAngle будет высоким (мало острых углов)
  // Для прямоугольника ~90°, для треугольника ~60°

  // Соотношение сторон bbox
  const aspectRatio=bh>0?bw/bh:1;

  return{area,hullArea:hArea,circularity,vertices,
    aspectRatio,edgeCV,meanAngle,angles,
    hull,simp,bbox,center:{x:cx,y:cy}};
}

// ═══════════════════════════════════════════
//  КЛАССИФИКАТОР
//  Логика:
//  1. Линия → по aspectRatio
//  2. Окружность / Эллипс → circularity высокая И edgeCV низкий (рёбра равные)
//  3. Многоугольники → по числу вершин simp
// ═══════════════════════════════════════════
function classify(g){
  const{vertices:v,circularity:c,aspectRatio:ar,edgeCV,meanAngle,bbox}=g;
  const{w,h}=bbox;

  // Линия
  if(ar>6||ar<0.17) return{type:"LINE",label:"Прямая линия",confidence:0.87};

  // ── КЛЮЧЕВОЙ КРИТЕРИЙ: meanAngle ──────────────────────────────
  // Угол между соседними рёбрами оболочки — самый надёжный признак:
  //   Окружность/Эллипс : meanAngle > 150° (плавные дуги)
  //   Шестиугольник     : meanAngle ≈ 120°
  //   Пятиугольник      : meanAngle ≈ 108°
  //   Прямоугольник     : meanAngle ≈  90°
  //   Треугольник       : meanAngle ≈  60°

  // ── Округлые фигуры ──────────────────────────────────────────
  // Окружность:    v≈8, ma≈135°, ecv≈0.15, circ≈0.99, fillF≈0.77
  // Шестиугольник: v≈8, ma≈135°, ecv≈0.34, circ≈0.95, fillF≈0.76
  // Различаем их по ecv: у окружности рёбра равномернее

  if(meanAngle>125&&v>5){
    // Шестиугольник маскируется под окружность: ecv > 0.26
    // Но если фигура вытянутая (ar < 0.7 или ar > 1.4) — это эллипс
    if(edgeCV>0.26&&c<0.97){
      if(ar<0.70||ar>1.40)
        return{type:"ELLIPSE",label:"Эллипс",confidence:Math.min(0.88,c)};
      return{type:"HEXAGON",label:"Шестиугольник",confidence:0.84};
    }
    // Окружность: ar близкий к 1
    if(ar>0.75&&ar<1.33)
      return{type:"CIRCLE",label:"Окружность",confidence:Math.min(0.93,c*1.05)};
    // Эллипс: вытянутый
    return{type:"ELLIPSE",label:"Эллипс",confidence:Math.min(0.90,c)};
  }

  // Эллипс с меньшим meanAngle но явно вытянутый
  if(meanAngle>110&&v>5&&(ar<0.68||ar>1.48))
    return{type:"ELLIPSE",label:"Эллипс",confidence:Math.min(0.87,c)};

  // ── Треугольник ───────────────────────────────────────────────
  if(v===3||meanAngle<78)
    return{type:"TRIANGLE",label:"Треугольник",confidence:0.91};

  // ── Четырёхугольники — единый блок ──────────────────────────
  // Ромб:           ecv≈0.01,  fillF≈0.50,  ar≈0.8–1.3
  // Квадрат:        fillF≈0.97, ar≈0.88–1.14
  // Прямоугольник:  fillF≈0.97, ar вне [0.88,1.14]
  const _ff=g.hullArea/((w*h)||1);
  const _rr=w/(h||1);
  // Ромб: все стороны равные и площадь ~половина bbox
  if(edgeCV<0.08&&_ff<0.70&&_rr>0.60&&_rr<1.60)
    return{type:"RHOMBUS",label:"Ромб",confidence:0.89};
  // Прямоугольник/квадрат: заполняет почти весь bbox
  if(_ff>0.85&&v<=7&&meanAngle<140){
    return _rr>0.88&&_rr<1.14
      ?{type:"SQUARE",    label:"Квадрат",       confidence:0.89}
      :{type:"RECTANGLE", label:"Прямоугольник", confidence:0.89};
  }

  // ── Треугольник (дублирующая проверка) ───────────────────────
  if(v===3) return{type:"TRIANGLE",label:"Треугольник",confidence:0.91};

  // ── Пятиугольник: v=5, meanAngle ≈ 100–118° ─────────────────
  if(v===5||(meanAngle>=100&&meanAngle<=120&&v>=4&&v<=6))
    return{type:"PENTAGON",label:"Пятиугольник",confidence:0.86};

  // ── Шестиугольник: v=6 или meanAngle ≈ 118–132° ─────────────
  if(v===6||(meanAngle>=115&&meanAngle<=133&&v>=5&&v<=8)){
    const ff6=g.hullArea/((w*h)||1);
    // Если fillF высокий — это прямоугольник с шумом, не шестиугольник
    if(ff6>0.88){
      const r6=w/(h||1);
      return r6>0.88&&r6<1.14
        ?{type:"SQUARE",    label:"Квадрат",       confidence:0.84}
        :{type:"RECTANGLE", label:"Прямоугольник", confidence:0.84};
    }
    return{type:"HEXAGON",label:"Шестиугольник",confidence:0.86};
  }

  // Запасной четырёхугольник
  if(meanAngle>=78&&meanAngle<=108){
    const ratio=w/(h||1);
    return ratio>0.88&&ratio<1.14
      ?{type:"SQUARE",    label:"Квадрат",       confidence:0.83}
      :{type:"RECTANGLE", label:"Прямоугольник", confidence:0.83};
  }

  // Запасные ветки по числу вершин
  if(v===5) return{type:"PENTAGON",  label:"Пятиугольник",  confidence:0.80};
  if(v===6) return{type:"HEXAGON",   label:"Шестиугольник", confidence:0.80};
  if(v>=7&&c>0.72) return{type:"CIRCLE",label:"Окружность",confidence:c*0.82};
  if(v>=7)         return{type:"POLYGON",label:"Многоугольник",confidence:0.65};

  return{type:"UNKNOWN",label:"Неизвестно",confidence:0.30};
}

// ═══════════════════════════════════════════
//  КОНВЕЙЕР
// ═══════════════════════════════════════════
function runPipeline(imageData){
  const t0=performance.now();
  const{data,width:w,height:h}=imageData;
  const stages=[];

  const gray=toGray(data,w,h);           stages.push("GrayscaleConverter");
  const blur=gaussBlur(gray,w,h);        stages.push("GaussianBlur(5×5)");
  const tVal=otsu(blur,w,h);
  const bin=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++) bin[i]=blur[i]<tVal-4?255:0;
                                          stages.push(`OtsuThreshold(t=${tVal})`);
  const dil=new Uint8Array(w*h);
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    let m=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) m=Math.max(m,bin[(y+dy)*w+(x+dx)]);
    dil[y*w+x]=m;
  }
                                          stages.push("Dilate(1px)");
  const comps=findComponents(dil,w,h);   stages.push(`FloodFill → ${comps.length}`);
  // Убираем компоненты занимающие почти весь кадр (рамка изображения)
  const imgArea=w*h;
  const filtered=comps.filter(c=>{
    const bb=c.bbox; return bb.w*bb.h < imgArea*0.80 && bb.w < w*0.95 && bb.h < h*0.95;
  });
  const primitives=filtered.map(comp=>{
    const geom=computeGeometry(comp);
    const cls=classify(geom);
    return{...cls,geom,comp};
  }).filter(p=>p.confidence>=0.30);
  stages.push(`Classify → ${primitives.length} объектов`);

  return{primitives,stages:stages.map(n=>({name:n,ok:true})),totalMs:performance.now()-t0};
}

// ═══════════════════════════════════════════
//  ДЕМО
// ═══════════════════════════════════════════
function drawDemo(canvas){
  canvas.width=860; canvas.height=560;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#e8edf2"; ctx.fillRect(0,0,860,560);
  ctx.strokeStyle="#111"; ctx.lineWidth=3;
  ctx.beginPath(); ctx.arc(110,110,72,0,Math.PI*2); ctx.stroke();
  ctx.strokeRect(228,42,178,138);
  ctx.beginPath(); ctx.moveTo(538,175); ctx.lineTo(448,42); ctx.lineTo(628,42); ctx.closePath(); ctx.stroke();
  ctx.strokeRect(678,42,138,138);
  ctx.beginPath(); ctx.ellipse(118,390,102,54,0,0,Math.PI*2); ctx.stroke();
  ctx.beginPath();
  for(let i=0;i<5;i++){const a=-Math.PI/2+Math.PI*2*i/5;i===0?ctx.moveTo(368+82*Math.cos(a),390+82*Math.sin(a)):ctx.lineTo(368+82*Math.cos(a),390+82*Math.sin(a));}
  ctx.closePath(); ctx.stroke();
  ctx.beginPath();
  for(let i=0;i<6;i++){const a=Math.PI*2*i/6;i===0?ctx.moveTo(582+72*Math.cos(a),390+72*Math.sin(a)):ctx.lineTo(582+72*Math.cos(a),390+72*Math.sin(a));}
  ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(778,308); ctx.lineTo(840,378); ctx.lineTo(778,448); ctx.lineTo(716,378); ctx.closePath(); ctx.stroke();
}

// ═══════════════════════════════════════════
//  UI
// ═══════════════════════════════════════════
const COL={LINE:"#ff7043",CIRCLE:"#26c6da",TRIANGLE:"#66bb6a",RECTANGLE:"#ef5350",SQUARE:"#ab47bc",RHOMBUS:"#f97316",ELLIPSE:"#42a5f5",PENTAGON:"#ffca28",HEXAGON:"#26a69a",POLYGON:"#8d6e63",UNKNOWN:"#bdbdbd"};
const ICO={LINE:"╱",CIRCLE:"◯",TRIANGLE:"△",RECTANGLE:"▭",SQUARE:"□",RHOMBUS:"◇",ELLIPSE:"⬭",PENTAGON:"⬠",HEXAGON:"⬡",POLYGON:"⬟",UNKNOWN:"?"};

function Step({icon,name,desc,state}){
  const bg=state==="active"?"#1a3a5c":state==="done"?"#0d2b1e":"#0f1923";
  const bd=state==="active"?"#3b82f6":state==="done"?"#22c55e":"#1e2d3d";
  const gl=state==="active"?"0 0 14px rgba(59,130,246,0.4)":state==="done"?"0 0 8px rgba(34,197,94,0.2)":"none";
  return(
    <div style={{flex:1,background:bg,border:`1px solid ${bd}`,borderRadius:10,padding:"10px 6px",textAlign:"center",boxShadow:gl,transition:"all 0.4s"}}>
      <div style={{fontSize:20,marginBottom:4}}>{icon}</div>
      <div style={{fontSize:"0.65rem",fontWeight:700,color:state==="done"?"#22c55e":state==="active"?"#93c5fd":"#4a6278",fontFamily:"monospace"}}>{name}</div>
      <div style={{fontSize:"0.55rem",color:"#344a5e",marginTop:2,lineHeight:1.3}}>{desc}</div>
    </div>
  );
}
function Stat({value,label,accent}){
  return(
    <div style={{background:"#0f1923",border:"1px solid #1e2d3d",borderRadius:12,padding:"12px 8px",textAlign:"center",borderTop:`2px solid ${accent}`}}>
      <div style={{fontSize:"1.8rem",fontWeight:800,color:accent,fontFamily:"monospace",lineHeight:1}}>{value}</div>
      <div style={{fontSize:"0.6rem",color:"#4a6278",marginTop:4,textTransform:"uppercase",letterSpacing:"0.08em"}}>{label}</div>
    </div>
  );
}
function Row({p,idx}){
  const color=COL[p.type]||"#bdbdbd",icon=ICO[p.type]||"?";
  const pct=Math.round(p.confidence*100),cc=pct>=80?"#22c55e":pct>=60?"#f59e0b":"#ef4444";
  return(
    <tr style={{borderBottom:"1px solid #0f1923"}}>
      <td style={{padding:"8px 10px",color:"#4a6278",fontSize:"0.72rem"}}>{idx+1}</td>
      <td style={{padding:"8px 10px"}}>
        <span style={{display:"inline-flex",alignItems:"center",gap:6}}>
          <span style={{width:26,height:26,borderRadius:6,background:color+"22",border:`1px solid ${color}55`,display:"inline-flex",alignItems:"center",justifyContent:"center",fontSize:14,color}}>{icon}</span>
          <span style={{fontSize:"0.78rem",color:"#cbd5e1",fontWeight:600}}>{p.label}</span>
        </span>
      </td>
      <td style={{padding:"8px 10px"}}>
        <span style={{background:cc+"22",color:cc,border:`1px solid ${cc}44`,borderRadius:20,padding:"2px 8px",fontSize:"0.67rem",fontWeight:700}}>{pct}%</span>
      </td>
      <td style={{padding:"8px 10px",fontSize:"0.72rem",color:"#4a6278",fontFamily:"monospace"}}>{p.geom.vertices}</td>
      <td style={{padding:"8px 10px",fontSize:"0.72rem",color:"#4a6278",fontFamily:"monospace"}}>{Math.round(p.geom.hullArea||0)}</td>
      <td style={{padding:"8px 10px",fontSize:"0.72rem",color:"#4a6278",fontFamily:"monospace"}}>{p.geom.circularity.toFixed(2)}</td>
      <td style={{padding:"8px 10px",fontSize:"0.72rem",color:"#4a6278",fontFamily:"monospace"}}>{p.geom.edgeCV.toFixed(2)}</td>
      <td style={{padding:"8px 10px",fontSize:"0.72rem",color:"#4a6278",fontFamily:"monospace"}}>{p.geom.bbox.w}×{p.geom.bbox.h}</td>
    </tr>
  );
}

export default function App(){
  const[result,setResult]=useState(null);
  const[ps,setPs]=useState([0,0,0,0,0,0]);
  const[isRun,setIsRun]=useState(false);
  const[logs,setLogs]=useState([{t:"muted",m:"// Ожидание запуска конвейера..."}]);
  const[isDrag,setIsDrag]=useState(false);
  const inR=useRef(null),outR=useRef(null),hidR=useRef(null),fileR=useRef(null);
  const log=(t,m)=>setLogs(p=>[...p.slice(-14),{t,m}]);

  const animate=useCallback((stages,ms)=>{
    setPs([0,0,0,0,0,0]); setLogs([]);
    const msgs=["📥 Загрузка...","⬜ Gray+Blur","⚫ Otsu+Dilate","🔍 FloodFill","📐 Hull+EdgeCV+DP",`📊 Готово ${ms.toFixed(0)}мс`];
    msgs.forEach((m,i)=>setTimeout(()=>{
      setPs(p=>p.map((v,j)=>j<i?2:j===i?1:0));
      log(i===5?"ok":"info",m);
      if(i===3) stages.forEach(s=>log("ok",`   ✓ ${s.name}`));
      if(i===5) setTimeout(()=>setPs([2,2,2,2,2,2]),400);
    },i*380));
  },[]);

  const drawRes=useCallback((src,prims)=>{
    const out=outR.current;
    out.width=src.width; out.height=src.height;
    const ctx=out.getContext("2d");
    ctx.drawImage(src,0,0);
    prims.forEach(p=>{
      const color=COL[p.type]||"#bdbdbd";
      const{x,y,w,h}=p.geom.bbox;
      const hull=p.geom.hull;
      if(hull&&hull.length>2){
        ctx.beginPath(); ctx.moveTo(hull[0][0],hull[0][1]);
        for(let i=1;i<hull.length;i++) ctx.lineTo(hull[i][0],hull[i][1]);
        ctx.closePath();
        ctx.strokeStyle=color; ctx.lineWidth=2.5; ctx.stroke();
        ctx.fillStyle=color+"18"; ctx.fill();
      }
      ctx.strokeStyle=color+"55"; ctx.lineWidth=1;
      ctx.setLineDash([4,3]); ctx.strokeRect(x,y,w,h); ctx.setLineDash([]);
      const lbl=`${ICO[p.type]} ${p.label} ${Math.round(p.confidence*100)}%`;
      ctx.font="bold 12px monospace";
      const tw=ctx.measureText(lbl).width;
      const lx=x,ly=Math.max(y-8,14);
      ctx.fillStyle=color+"ee"; ctx.fillRect(lx-2,ly-13,tw+10,16);
      ctx.fillStyle="#000c"; ctx.fillText(lbl,lx+3,ly);
    });
    ctx.fillStyle="#000b"; ctx.fillRect(0,out.height-26,out.width,26);
    ctx.fillStyle="#22c55e"; ctx.font="bold 12px monospace";
    ctx.fillText(`▸ Найдено: ${prims.length} объектов`,8,out.height-8);
  },[]);

  const run=useCallback(src=>{
    setIsRun(true);
    const hc=hidR.current;
    hc.width=src.width; hc.height=src.height;
    hc.getContext("2d").drawImage(src,0,0);
    const img=hc.getContext("2d").getImageData(0,0,hc.width,hc.height);
    setTimeout(()=>{
      try{const res=runPipeline(img);animate(res.stages,res.totalMs);setTimeout(()=>drawRes(src,res.primitives),380*6+300);setResult(res);}
      catch(e){log("warn","✗ "+e.message);}
      setIsRun(false);
    },30);
  },[animate,drawRes]);

  const runDemo=useCallback(()=>{
    const ic=inR.current; drawDemo(ic);
    const oc=outR.current; oc.width=ic.width; oc.height=ic.height;
    oc.getContext("2d").clearRect(0,0,oc.width,oc.height);
    run(ic);
  },[run]);

  const loadFile=useCallback(file=>{
    if(!file?.type.startsWith("image/"))return;
    const img=new Image();
    img.onload=()=>{
      const ic=inR.current;
      let{width:iw,height:ih}=img;
      const mW=900,mH=600;
      if(iw>mW){ih=ih*mW/iw;iw=mW;} if(ih>mH){iw=iw*mH/ih;ih=mH;}
      ic.width=Math.round(iw); ic.height=Math.round(ih);
      ic.getContext("2d").drawImage(img,0,0,ic.width,ic.height);
      const oc=outR.current; oc.width=ic.width; oc.height=ic.height;
      oc.getContext("2d").clearRect(0,0,oc.width,oc.height);
      run(ic);
    };
    const r=new FileReader(); r.onload=e=>img.src=e.target.result; r.readAsDataURL(file);
  },[run]);

  const avg=result?.primitives.length?Math.round(result.primitives.reduce((s,p)=>s+p.confidence,0)/result.primitives.length*100):0;
  const STEPS=[
    {icon:"📥",name:"INPUT",   desc:"Загрузка"},
    {icon:"🔲",name:"PREPROC", desc:"Gray·Blur"},
    {icon:"⚫",name:"BINARY",  desc:"Otsu·Dil"},
    {icon:"🔍",name:"FILL",    desc:"FloodFill"},
    {icon:"📐",name:"HULL",    desc:"Hull·EdgeCV"},
    {icon:"📊",name:"RESULT",  desc:"Classify"},
  ];

  return(
    <div style={{minHeight:"100vh",background:"#080e18",color:"#cbd5e1",fontFamily:"'Courier New',monospace"}}>
      <div style={{background:"linear-gradient(90deg,#0a1628,#0d1f35)",borderBottom:"1px solid #1e2d3d",padding:"14px 28px",display:"flex",alignItems:"center",gap:14}}>
        <div style={{width:44,height:44,background:"linear-gradient(135deg,#1d4ed8,#0891b2)",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>🔷</div>
        <div style={{flex:1}}>
          <div style={{fontSize:"1.05rem",fontWeight:800,color:"#f1f5f9"}}>Система распознавания примитивных образов</div>
          <div style={{fontSize:"0.64rem",color:"#334155",marginTop:2}}>
            <span style={{color:"#1d4ed8"}}>Pipeline</span> · <span style={{color:"#0891b2"}}>ConvexHull + EdgeCV</span> · <span style={{color:"#059669"}}>D-Peucker + Rule Classifier</span>
          </div>
        </div>
        <div style={{fontSize:"0.6rem",color:"#334155",textAlign:"right",lineHeight:1.8}}>
          <div>КНУ им. Жусупа Баласагына</div>
          <div style={{color:"#1d4ed8"}}>Усайыров И.Н. · ПИ-дот-23</div>
        </div>
      </div>

      <div style={{maxWidth:1280,margin:"0 auto",padding:"22px 20px"}}>
        <div style={{display:"grid",gridTemplateColumns:"290px 1fr",gap:18,marginBottom:18}}>
          <div style={{background:"#0d1623",border:"1px solid #1e2d3d",borderRadius:14,padding:18}}>
            <div style={{fontSize:"0.63rem",fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:14}}>▸ Входные данные</div>
            <div onDragOver={e=>{e.preventDefault();setIsDrag(true);}} onDragLeave={()=>setIsDrag(false)}
              onDrop={e=>{e.preventDefault();setIsDrag(false);loadFile(e.dataTransfer.files[0]);}}
              onClick={()=>fileR.current.click()}
              style={{border:`2px dashed ${isDrag?"#3b82f6":"#1e2d3d"}`,borderRadius:10,padding:"20px 14px",textAlign:"center",cursor:"pointer",background:isDrag?"#0f1e35":"transparent",transition:"all 0.2s",marginBottom:10}}>
              <div style={{fontSize:28,marginBottom:8}}>🖼️</div>
              <div style={{fontSize:"0.73rem",color:"#4a6278"}}>Перетащите изображение</div>
              <div style={{fontSize:"0.6rem",color:"#1e2d3d",marginTop:4}}>PNG / JPG / BMP</div>
            </div>
            <input ref={fileR} type="file" accept="image/*" style={{display:"none"}} onChange={e=>loadFile(e.target.files[0])}/>
            <button onClick={runDemo} disabled={isRun}
              style={{width:"100%",padding:"10px",background:isRun?"#0f1923":"linear-gradient(135deg,#1d4ed8,#0891b2)",border:"none",borderRadius:8,color:"#fff",fontSize:"0.8rem",fontWeight:700,cursor:isRun?"not-allowed":"pointer",fontFamily:"monospace",opacity:isRun?0.5:1,letterSpacing:"0.05em"}}>
              {isRun?"⏳ Обработка...":"▶ ДЕМО-ИЗОБРАЖЕНИЕ"}
            </button>
            {result&&(
              <div style={{marginTop:14,display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                <Stat value={result.primitives.length} label="Объектов" accent="#3b82f6"/>
                <Stat value={`${result.totalMs.toFixed(0)}мс`} label="Время" accent="#0891b2"/>
                <Stat value={`${avg}%`} label="Уверен." accent="#22c55e"/>
                <Stat value={result.stages.length} label="Шагов" accent="#f59e0b"/>
              </div>
            )}
          </div>

          <div style={{background:"#0d1623",border:"1px solid #1e2d3d",borderRadius:14,padding:18,display:"flex",flexDirection:"column",gap:12}}>
            <div style={{fontSize:"0.63rem",fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:"0.1em"}}>⚙️ Конвейер обработки</div>
            <div style={{display:"flex",gap:4,alignItems:"stretch"}}>
              {STEPS.map((s,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",flex:1}}>
                  <Step {...s} state={ps[i]===2?"done":ps[i]===1?"active":"idle"}/>
                  {i<5&&<div style={{color:"#1e2d3d",fontSize:13,padding:"0 2px",flexShrink:0}}>→</div>}
                </div>
              ))}
            </div>
            <div style={{background:"#060c16",border:"1px solid #0f1923",borderRadius:8,padding:"10px 12px",fontFamily:"monospace",fontSize:"0.67rem",overflowY:"auto",maxHeight:130,minHeight:70}}>
              {logs.map((l,i)=><div key={i} style={{color:l.t==="ok"?"#22c55e":l.t==="warn"?"#ef4444":l.t==="muted"?"#1e3a5f":"#3b82f6",marginBottom:1}}>{l.m}</div>)}
            </div>
          </div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
          {[{label:"🖼️ Входное изображение",r:inR},{label:"✅ Результат распознавания",r:outR}].map(({label,r},i)=>(
            <div key={i} style={{background:"#0d1623",border:"1px solid #1e2d3d",borderRadius:14,overflow:"hidden"}}>
              <div style={{padding:"10px 16px",fontSize:"0.63rem",fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:"0.1em",borderBottom:"1px solid #0f1923"}}>{label}</div>
              <div style={{background:"#060c16",minHeight:200,display:"flex",alignItems:"center",justifyContent:"center",padding:4}}>
                <canvas ref={r} style={{maxWidth:"100%",maxHeight:420,borderRadius:4}}/>
              </div>
            </div>
          ))}
        </div>

        <div style={{background:"#0d1623",border:"1px solid #1e2d3d",borderRadius:14,overflow:"hidden"}}>
          <div style={{padding:"12px 18px",fontSize:"0.63rem",fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:"0.1em",borderBottom:"1px solid #0f1923"}}>📋 Распознанные объекты</div>
          {!result||result.primitives.length===0
            ?<div style={{padding:"36px",textAlign:"center",color:"#1e3a5f",fontSize:"0.78rem"}}>Запустите демо или загрузите изображение</div>
            :<div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse"}}>
                <thead><tr style={{background:"#060c16"}}>
                  {["#","Тип","Уверен.","Вершины","Площадь","Округлость","EdgeCV","Размер"].map(h=>(
                    <th key={h} style={{padding:"8px 10px",textAlign:"left",fontSize:"0.61rem",fontWeight:700,color:"#334155",textTransform:"uppercase",letterSpacing:"0.08em",borderBottom:"1px solid #0f1923"}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>{result.primitives.map((p,i)=><Row key={i} p={p} idx={i}/>)}</tbody>
              </table>
            </div>
          }
        </div>
        <div style={{textAlign:"center",marginTop:24,fontSize:"0.58rem",color:"#1e2d3d"}}>
          Архитектура ПС для анализа и распознавания примитивных образов · Усайыров И.Н. · ПИ-дот-23 · 2024
        </div>
      </div>
      <canvas ref={hidR} style={{display:"none"}}/>
    </div>
  );
}
