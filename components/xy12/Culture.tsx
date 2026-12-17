import Link from "next/link";
import "./studio.css";

const ideas=[
 ["格物","先看现场","一段管道有几个弯头，皮带上的煤层有多厚？在讨论仪器之前，我们先问清楚样品从哪里来，怎样经过测点。"],
 ["求证","让数据有来处","一张光谱，要能找到对应的样品、工况与参照结果。遇到偏差，沿着采样、测量和分析的顺序逐项核对。"],
 ["共作","把结果交给用它的人","操作员关心哪里发生变化，工程师关心变化的原因。让不同岗位看懂同一组数据，是设计界面时要回答的问题。"]
];
function Moon(){
 return <svg aria-hidden viewBox="0 0 800 480" className="ut-moon">
 <defs>
 <linearGradient id="ut-dusk" x2="0" y2="1"><stop stopColor="#201b35"/><stop offset="1" stopColor="#725279"/></linearGradient>
 <radialGradient id="ut-copper"><stop stopColor="#ffebbb"/><stop offset="1" stopColor="#d59163"/></radialGradient>
 </defs>
 <rect width="800" height="480" fill="url(#ut-dusk)"/>
 <g stroke="#ffe5ba" fill="none">
 <circle cx="480" cy="201" r="169" strokeDasharray="1 7" strokeWidth="7"/>
 <circle cx="480" cy="201" r="144" opacity=".6"/>
 <circle cx="480" cy="201" r="114" fill="url(#ut-copper)"/>
 <g className="ut-dial">
 {Array.from({length:24},(_,i)=><path key={i} transform={"rotate("+i*15+" 480 201)"} d="M480 45v12m-4-8h8"/>)}
 <ellipse cx="480" cy="201" rx="281" ry="79" transform="rotate(-28 480 201)"/>
 <circle cx="728" cy="69" r="5" fill="#fff3ca"/>
 </g>
 <path d="M32 201H768M480 14V383" opacity=".4" strokeDasharray="4 9"/>
 </g>
 {[0,1,2].map(k=><g key={k} fill={["#51405e","#302840","#181625"][k]}>
 {Array.from({length:27},(_,i)=>{
 const y=260+k*68+i*3.6;
 return <path key={i} stroke={i===0?"#ebbc8b":"#aa8da8"} strokeOpacity={i===0?1:.47} strokeWidth=".8"
 d={`M-8 ${y+8} Q120 ${y-133+k*85+i*1.8} 227 ${y-57+k*23} T427 ${y+14-k*22} Q551 ${y+32-i} 648 ${y-74+k*31} T810 ${y-42} V490H-8Z`}/>
 })}
 </g>)}
 <rect x="47" y="42" width="36" height="78" fill="#a6372b"/>
 <text x="65" y="73" fill="#fff5d8" fontSize="21" textAnchor="middle" fontFamily="serif">星<tspan x="65" dy="29">玥</tspan></text>
 </svg>
}
export default function Culture({full=false}:{full?:boolean}){
 return <section className="ut-culture" aria-labelledby="ut-values">
  <div className="ux-wrap">
   <div className="ut-manifest">
    <div><div className="ux-eyebrow">UNIVERSE TECH　/　企业文化</div>
    <h2 id="ut-values">格物于微<br/>见远于实</h2>
    <p>在苏州，我们从一束光出发，研究煤粉、油液和原料里的细微变化。把仪器带进工厂，也把现场的问题带回实验室。</p>
    <Link prefetch={false} href={full?"/technology":"/about#ut-values"}>{full?"走进技术中心":"了解星玥阳"}　↗</Link></div>
    <Moon/>
   </div>
   {full&&<div className="ut-ideas">{ideas.map(([title,name,text],i)=><article key={title}>
    <small>0{i+1}　/　{title}</small><h3>{name}</h3><p>{text}</p></article>)}</div>}
  </div>
 </section>
}

