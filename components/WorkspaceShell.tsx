"use client";
import WorkspaceInquiries from "./WorkspaceInquiries";
import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Lang="zh"|"en"; type Tab="dashboard"|"projects"|"suppliers"|"rfq"|"inquiries"|"documents"|"integrations"|"ai"; type WorkspaceRow={id?:string;name?:string;company_name?:string;title?:string;product_name?:string;contact_name?:string;status?:string;category?:string;country?:string;quantity?:string|number;email?:string;created_at?:string}; type WorkspaceData={projects:WorkspaceRow[];suppliers:WorkspaceRow[];rfqs:WorkspaceRow[];inquiryCount:number|null}; type ApiPayload=Record<string,unknown>&Partial<WorkspaceData>; type DocumentForm={document_type:string;currency:string;items:Array<{description:string;quantity:number;unit_price:number}>;[key:string]:unknown}; type DocumentRecord={id:string;document_no?:string;document_type?:string;title?:string;customer_name?:string;currency?:string;total?:number}; type IntegrationRecord={id?:string;integration_type?:string;name?:string;status?:string}; type IntegrationPayload=ApiPayload&{mes?:{message?:string};connections?:IntegrationRecord[]}; type ChatMessage={role:"user"|"assistant";content:string};
const copy={
 zh:{dashboard:"仪表盘",projects:"项目",suppliers:"供应商",rfq:"询价 RFQ",inquiries:"客户询盘",documents:"商务文档",integrations:"系统集成",ai:"AI Copilot",news:"公司新闻",refresh:"刷新",online:"系统在线",public:"打开官网",logout:"退出登录",overview:"星玥阳运营总览",hero:"连接客户、产品、订单、生产、质量、文档与智能分析的一体化制造业工作台。",recent:"近期业务活动",empty:"暂无记录",newDoc:"新建文档",quotation:"报价单",contract:"合同",po:"采购订单",report:"报告",mes:"MES / ERP 集成接口",reserved:"标准连接器已预留，企业实施团队可接入实际 MES / ERP / WMS。",ask:"询问项目、供应商、RFQ、文档或数据库状态…"},
 en:{dashboard:"Dashboard",projects:"Projects",suppliers:"Suppliers",rfq:"RFQ",inquiries:"Inquiries",documents:"Documents",integrations:"Integrations",ai:"AI Copilot",news:"Company News",refresh:"Refresh",online:"Systems online",public:"Open website",logout:"Sign out",overview:"Xingyueyang Operations Overview",hero:"One workspace from inquiries and sourcing to documents and system integrations.",recent:"Recent business activity",empty:"No records yet.",newDoc:"New document",quotation:"Quotation",contract:"Contract",po:"Purchase Order",report:"Report",mes:"MES / ERP Integration",reserved:"Standard adapters are reserved for enterprise MES / ERP / WMS implementation.",ask:"Ask about projects, suppliers, RFQs, documents or database status…"}
};

export default function WorkspaceShell(){
 const [key,setKey]=useState(""); const [draft,setDraft]=useState(""); const [lang,setLang]=useState<Lang>("zh");
 const [tab,setTab]=useState<Tab>("dashboard"); const [mobile,setMobile]=useState(false);
 const [data,setData]=useState<WorkspaceData>({projects:[],suppliers:[],rfqs:[],inquiryCount:null}); const [error,setError]=useState(""); const [loading,setLoading]=useState(false);
 const t=copy[lang];
 const [refresh, setRefresh] = useState(0);
 const expire = useCallback(() => {
   setKey("");
   setMobile(false);
   setData({projects:[],suppliers:[],rfqs:[],inquiryCount:null});
 }, []);
 useEffect(() => {
  let cancelled = false;

  const timer = window.setTimeout(() => {
    setLang(
      (localStorage.getItem(
        "bluewhale_workspace_lang"
      ) as Lang) || "zh"
    );

    void fetch("/api/workspace/auth", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = await response
          .json()
          .catch(() => ({}));

        if (cancelled) return;

        if (
          response.ok &&
          payload.authenticated === true
        ) {
          /*
           * This is only an in-memory authentication flag.
           * The actual credential lives in the HttpOnly cookie.
           */
          setKey("session");
        }
      })
      .catch(() => {
        // Remain on the login screen.
      });
  }, 0);

  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}, []);
 useEffect(() => {
  if (!mobile) return;

  const previousOverflow = document.body.style.overflow;

  document.body.style.overflow = "hidden";

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      setMobile(false);
    }
  }

  window.addEventListener("keydown", onKeyDown);

  return () => {
    document.body.style.overflow = previousOverflow;
    window.removeEventListener("keydown", onKeyDown);
  };
}, [mobile]);

 const request=useCallback(async function request(path:string,init:RequestInit={}):Promise<ApiPayload>{
  const h=new Headers(init.headers); if(init.body)h.set("Content-Type","application/json");
  const r=await fetch(path,{...init,headers:h,credentials:"same-origin",cache:"no-store"}); const p=await r.json().catch(()=>({}));
  if(r.status===401){expire();throw new Error("Workspace session expired.");}
  if(!r.ok)throw new Error(p.error||`Request failed (${r.status})`); return p;
  }, [expire]);
 const load=useCallback(async function load(){setLoading(true);setError("");try{const p=await request("/api/workspace");setData({projects:p.projects||[],suppliers:p.suppliers||[],rfqs:p.rfqs||[],inquiryCount:p.inquiryCount??null})}catch(e:unknown){setError(e instanceof Error?e.message:"Request failed")}finally{setLoading(false)}}, [request]);
 useEffect(()=>{if(!key)return;const timer=window.setTimeout(()=>void load(),0);return()=>window.clearTimeout(timer)},[key,load]);
 async function unlock(e:FormEvent){
  e.preventDefault();
  const x=draft.trim();
  if(!x||loading)return;

  setLoading(true);
  setError("");

  try{
   const response=await fetch("/api/workspace/auth",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({key:x}),
    credentials:"same-origin",
    cache:"no-store",
   });
   const payload=await response.json().catch(()=>({}));

   if(!response.ok||payload.authenticated!==true){
    setError(typeof payload.error==="string"?payload.error:"Authentication failed.");
    return;
   }

  setDraft("");
  setKey("session");
  }catch{
   setError("Workspace authentication temporarily unavailable.");
  }finally{
   setLoading(false);
  }
 }
 function switchLang(x:Lang){setLang(x);localStorage.setItem("bluewhale_workspace_lang",x)}
 async function logout(){
  setError("");

  try{
   await fetch("/api/workspace/auth",{method:"DELETE",credentials:"same-origin",cache:"no-store"});
  }catch{
   /* Local UI state is cleared even if the network request fails. */
  }finally{
   /* Clean credential residue left by pre-hardening versions. */
   sessionStorage.removeItem("bluewhale_admin_key");
   expire();
   setDraft("");
  }
 }
 if(!key)return <main className="xy-workspace relative grid min-h-screen place-items-center overflow-hidden p-5"><div className="pointer-events-none absolute left-[10%] top-[8%] h-72 w-72 rounded-full bg-blue-300/10 blur-[100px]"/><div className="pointer-events-none absolute bottom-[5%] right-[8%] h-72 w-72 rounded-full bg-amber-300/10 blur-[100px]"/><form onSubmit={unlock} className="xy-workspace-panel relative w-full max-w-[440px] rounded-[32px] p-7 sm:p-9"><div><div className="text-sm font-semibold">江苏星玥阳科技有限公司</div><div className="mt-0.5 text-[9px] font-bold tracking-[.18em] text-slate-400">UNIVERSE TECH</div></div><div className="mt-10 text-[9px] font-bold tracking-[.2em] text-amber-600">ENTERPRISE WORKSPACE</div><h1 className="mt-2 text-3xl font-semibold tracking-[-.04em]">Industrial OS</h1><p className="mt-3 text-sm leading-6 text-slate-500">企业运营、内容管理与工业数据工作台</p><input className="xy-cms-field mt-8 px-4 py-3.5" type="password" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Workspace admin key"/><button disabled={loading} className="xy-cms-primary mt-3 w-full rounded-2xl py-3.5 text-sm font-semibold">{loading?"验证中…":"进入工作台"}</button>{error&&<p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}<div className="mt-6 flex items-center justify-between border-t border-slate-200/50 pt-5 text-[10px] text-slate-400"><span>XINGYUEYANG INDUSTRIAL OS</span><span>X0.44</span></div></form></main>;
 const nav:[Tab|string,string,string][]=[["dashboard",t.dashboard,"DB"],["news",t.news,"NW"],["productcms",lang==="zh"?"设备管理":"Product CMS","PD"],["casecms",lang==="zh"?"工程案例":"Case CMS","CS"],["projects",t.projects,"PR"],["suppliers",t.suppliers,"SP"],["rfq",t.rfq,"RQ"],["inquiries",t.inquiries,"IN"],["documents",t.documents,"DC"],["integrations",t.integrations,"IX"],["ai",t.ai,"AI"]];
  
  return <div className="xy-workspace min-h-screen text-slate-950">
  
  <button
  type="button"
  aria-label="关闭工作台菜单"
  onClick={() => setMobile(false)}
  className={`fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-[3px] transition-opacity duration-300 lg:hidden ${
    mobile
      ? "pointer-events-auto opacity-100"
      : "pointer-events-none opacity-0"
  }`}
/>
  <aside
    className={`xy-workspace-sidebar fixed inset-y-0 left-0 z-50 w-[260px] text-white transition-transform duration-300 lg:translate-x-0 ${
      mobile ? "translate-x-0" : "-translate-x-full"
    }`}
  >
   <div className="flex h-full flex-col"><div className="border-b border-white/10 p-5">
  <div className="flex items-center gap-3">
    <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-white/10 bg-white/5">
      <Image
       fill
  src="/xingyueyang-logo.png"
  alt=""
  sizes="40px"
  className="object-contain p-1"
/>
    </div>

    <div>
      <div className="text-[14px] font-semibold text-white">
        Xingyueyang
      </div>

      <div className="mt-0.5 text-[9px] font-semibold tracking-[.18em] text-slate-500">
        INDUSTRIAL OS
      </div>
    </div>
  </div>

  <div className="mt-5 flex items-center justify-between rounded-xl border border-white/8 bg-white/[.035] px-3 py-2.5">
    <span className="text-[10px] text-slate-500">
      SYSTEM
    </span>

    <span className="flex items-center gap-1.5 text-[10px] text-slate-300">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.5)]" />
      ONLINE
    </span>
  </div>
</div>
  <nav className="flex-1 space-y-1 overflow-y-auto p-3">{nav.map(([id,label,short])=>id==="news"?<Link key={id} href="/workspace/news" onClick={() => setMobile(false)} className="xy-workspace-nav flex gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"><b className="w-7 text-[10px]">{short}</b>{label}</Link>:id==="productcms"?<Link key={id} href="/workspace/products" onClick={() => setMobile(false)} className="xy-workspace-nav flex gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"><b className="w-7 text-[10px]">{short}</b>{label}</Link>:id==="casecms"?<Link key={id} href="/workspace/cases" onClick={() => setMobile(false)} className="xy-workspace-nav flex gap-3 rounded-xl px-3 py-3 text-sm text-slate-400"><b className="w-7 text-[10px]">{short}</b>{label}</Link>:<button key={id} onClick={()=>{setTab(id as Tab);setMobile(false)}} className={`xy-workspace-nav flex w-full gap-3 rounded-xl px-3 py-3 text-left text-sm ${tab===id?"xy-workspace-nav-active":"text-slate-400"}`}><b className="w-7 text-[10px]">{short}</b>{label}</button>)}</nav>
  <div className="border-t border-white/10 p-3"><Link href="/" className="block px-3 py-2 text-xs text-slate-400">{t.public} ↗</Link><button type="button" onClick={()=>void logout()} className="px-3 py-2 text-xs text-slate-500">{t.logout}</button></div></div>
  </aside>
    <div className="lg:pl-[260px]"><header className="sticky top-0 z-30 px-3 pt-3 lg:px-6 lg:pt-4"><div className="xy-workspace-topbar flex min-h-16 items-center justify-between rounded-2xl px-4 lg:px-5"><div className="flex min-w-0 items-center gap-3"><button onClick={()=>setMobile(!mobile)} className="xy-glass-button rounded-xl px-3 py-2 text-xs lg:hidden">MENU</button><div className="min-w-0"><div className="truncate text-[9px] font-semibold tracking-[.15em] text-slate-400 sm:text-[10px]">JIANGSU XINGYUEYANG TECHNOLOGY</div><div className="mt-0.5 truncate text-sm font-semibold text-slate-900">{nav.find(x=>x[0]===tab)?.[1]}</div></div></div><div className="flex shrink-0 gap-2"><button onClick={()=>switchLang(lang==="zh"?"en":"zh")} className="xy-glass-button rounded-full px-3 py-2 text-xs">{lang==="zh"?"EN":"中文"}</button><button onClick={tab==="inquiries"?()=>setRefresh(n=>n+1):load} className="xy-glass-button hidden rounded-full px-3 py-2 text-xs sm:block">{t.refresh}</button></div></div></header>
  <main className="p-3 pt-5 sm:p-4 sm:pt-6 lg:px-6 lg:pb-8 lg:pt-6">{error&&tab!=="inquiries"&&<div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm">{error}</div>}
   {tab==="dashboard"&&<Dashboard t={t} data={data} loading={loading}/>}
   {tab==="inquiries"&&<WorkspaceInquiries lang={lang} refresh={refresh} onExpired={expire}/>}
   {(tab==="projects"||tab==="suppliers"||tab==="rfq")&&<TableModule title={nav.find(x=>x[0]===tab)?.[1]||tab} rows={data[tab==="rfq"?"rfqs":tab]||[]} t={t}/>}
   {tab==="documents"&&<Documents request={request} t={t}/>}
   {tab==="integrations"&&<Integrations request={request} t={t}/>}
   {tab==="ai"&&<Copilot request={request} t={t}/>}
  </main></div>
 </div>
}

function Dashboard({t,data,loading}:{t:typeof copy[Lang];data:WorkspaceData;loading:boolean}){const cards=[["Projects",data.projects.length],["Suppliers",data.suppliers.length],["RFQ",data.rfqs.length],[t.inquiries,data.inquiryCount??"—"]];return <><section className="xy-glass-dark xy-liquid overflow-hidden rounded-[2rem] p-6 text-white sm:p-7 lg:p-10"><p className="text-xs tracking-[.2em] text-cyan-400">{t.overview}</p><h2 className="mt-4 max-w-4xl text-3xl font-semibold tracking-[-.04em] sm:text-4xl lg:text-5xl">{t.hero}</h2><div className="mt-8 flex flex-wrap gap-2"><Link href="/workspace/news" className="rounded-full border border-white/10 bg-white/[.07] px-4 py-2 text-xs !text-white backdrop-blur-xl transition hover:bg-white/[.12]">{t.news}</Link><Link href="/" className="rounded-full border border-white/10 bg-white/[.07] px-4 py-2 text-xs !text-white backdrop-blur-xl transition hover:bg-white/[.12]">{t.public}</Link></div></section><section className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">{cards.map(([x,n])=><div key={x} className="xy-workspace-kpi rounded-3xl p-5 sm:p-6"><div className="text-[10px] font-semibold uppercase tracking-[.14em] text-slate-400">{x}</div><div className="mt-5 text-4xl font-semibold tracking-[-.04em] text-slate-950">{loading?"…":n}</div><div className="mt-5 h-px bg-gradient-to-r from-slate-200/70 to-transparent"/><div className="mt-3 text-[10px] text-slate-400">LIVE DATA</div></div>)}</section><section className="mt-5 grid gap-4 lg:grid-cols-3">{[["Documents","Quotation · Contract · PO · Report"],["Integrations","MES · ERP · WMS · Webhook"],["AI Copilot","Intent routing · compact context · token control"]].map(x=><div key={x[0]} className="xy-workspace-panel rounded-3xl p-6"><b>{x[0]}</b><p className="mt-2 text-sm text-slate-500">{x[1]}</p></div>)}</section></>}
function TableModule({title,rows,t}:{title:string;rows:WorkspaceRow[];t:typeof copy[Lang]}){return <section><h2 className="text-3xl font-semibold">{title}</h2><div className="xy-workspace-table mt-5 overflow-x-auto rounded-3xl"><table className="min-w-[760px] w-full text-sm"><thead className="text-left text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400"><tr><th className="p-4">Name</th><th className="p-4">Status</th><th className="p-4">Detail</th><th className="p-4">Date</th></tr></thead><tbody>{rows.map((r:WorkspaceRow,i:number)=><tr key={r.id||i}><td className="p-4 font-medium">{r.name||r.company_name||r.title||r.product_name||r.contact_name||"—"}</td><td className="p-4">{r.status||r.category||"—"}</td><td className="p-4">{r.country||r.quantity||r.email||"—"}</td><td className="p-4">{r.created_at?new Date(r.created_at).toLocaleDateString():"—"}</td></tr>)}{!rows.length&&<tr><td colSpan={4} className="p-10 text-center text-slate-400">{t.empty}</td></tr>}</tbody></table></div></section>}
function Documents({request,t}:{request:(path:string,init?:RequestInit)=>Promise<ApiPayload>;t:typeof copy[Lang]}){const [docs,setDocs]=useState<DocumentRecord[]>([]);const [show,setShow]=useState(false);const [form,setForm]=useState<DocumentForm>({document_type:"quotation",currency:"USD",items:[{description:"",quantity:1,unit_price:0}]});const load=useCallback(async function load(){const p=await request("/api/workspace/documents");setDocs((p.documents as DocumentRecord[])||[])}, [request]);useEffect(()=>{const timer=window.setTimeout(()=>void load(),0);return()=>window.clearTimeout(timer)},[load]);async function create(e:FormEvent){e.preventDefault();await request("/api/workspace/documents",{method:"POST",body:JSON.stringify(form)});setShow(false);load()}return <section><div className="flex justify-between items-end"><div><h2 className="text-3xl font-semibold">{t.documents}</h2><p className="mt-2 text-sm text-slate-500">Quotation · Contract · Purchase Order · Report</p></div><button onClick={()=>setShow(!show)} className="rounded-xl bg-slate-950 px-4 py-3 text-xs text-white">{t.newDoc}</button></div>{show&&<form onSubmit={create} className="mt-5 rounded-3xl border bg-white p-5 grid gap-3 md:grid-cols-2"><select className="field" value={form.document_type} onChange={e=>setForm({...form,document_type:e.target.value})}><option value="quotation">{t.quotation}</option><option value="contract">{t.contract}</option><option value="purchase_order">{t.po}</option><option value="report">{t.report}</option></select><input className="field" required placeholder="Title" onChange={e=>setForm({...form,title:e.target.value})}/><input className="field" placeholder="Customer / Company" onChange={e=>setForm({...form,customer_name:e.target.value})}/><input className="field" placeholder="Email" onChange={e=>setForm({...form,customer_email:e.target.value})}/><input className="field" placeholder="Item description" onChange={e=>setForm({...form,items:[{...form.items[0],description:e.target.value}]})}/><div className="grid grid-cols-2 gap-2"><input className="field" type="number" placeholder="Qty" onChange={e=>setForm({...form,items:[{...form.items[0],quantity:Number(e.target.value)}]})}/><input className="field" type="number" placeholder="Unit price" onChange={e=>setForm({...form,items:[{...form.items[0],unit_price:Number(e.target.value)}]})}/></div><textarea className="field md:col-span-2" placeholder="Terms / Notes" onChange={e=>setForm({...form,terms:e.target.value})}/><button className="rounded-xl bg-cyan-700 px-4 py-3 text-xs text-white">Create Draft</button></form>}<div className="mt-5 grid gap-3">{docs.map(d=><div key={d.id} className="rounded-2xl border bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"><div><div className="text-xs text-cyan-700">{d.document_no} · {d.document_type}</div><b>{d.title}</b><div className="text-sm text-slate-500">{d.customer_name||"—"} · {d.currency} {d.total}</div></div><div className="flex gap-2"><a target="_blank" href={`/api/workspace/documents/${d.id}/export?format=html`} className="rounded-lg border px-3 py-2 text-xs">PDF / Print</a><a href={`/api/workspace/documents/${d.id}/export?format=excel`} className="rounded-lg border px-3 py-2 text-xs">Excel</a></div></div>)}</div></section>}
function Integrations({request,t}:{request:(path:string,init?:RequestInit)=>Promise<ApiPayload>;t:typeof copy[Lang]}){const [x,setX]=useState<IntegrationPayload|null>(null);useEffect(()=>{const timer=window.setTimeout(()=>{void request("/api/workspace/integrations").then(setX).catch(()=>{})},0);return()=>window.clearTimeout(timer)},[request]);return <section><h2 className="text-3xl font-semibold">{t.integrations}</h2><p className="mt-2 text-sm text-slate-500">{t.reserved}</p><div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3"><div className="rounded-3xl bg-slate-950 text-white p-6"><div className="text-xs text-cyan-400">STANDARD ADAPTER</div><h3 className="mt-3 text-xl font-semibold">{t.mes}</h3><p className="mt-3 text-sm text-slate-400">{x?.mes?.message||"Checking…"}</p></div>{(x?.connections||[]).map((c:IntegrationRecord)=><div key={c.id} className="rounded-3xl border bg-white p-6"><div className="text-xs text-slate-400">{c.integration_type?.toUpperCase()}</div><b className="mt-2 block">{c.name}</b><div className="mt-4 text-sm">{c.status}</div></div>)}</div></section>}
function Copilot({request,t}:{request:(path:string,init?:RequestInit)=>Promise<ApiPayload>;t:typeof copy[Lang]}){const [m,setM]=useState<ChatMessage[]>([{role:"assistant",content:"星玥阳企业 Copilot 已就绪。"}]);const [input,setInput]=useState("");const [busy,setBusy]=useState(false);async function send(e:FormEvent){e.preventDefault();const q=input.trim();if(!q||busy)return;const h:ChatMessage[]=[...m,{role:"user",content:q}];setM(h);setInput("");setBusy(true);try{const p=await request("/api/agent",{method:"POST",body:JSON.stringify({message:q,history:h.slice(-6)})});setM(v=>[...v,{role:"assistant",content:String(p.reply||"")}])}catch(e:unknown){setM(v=>[...v,{role:"assistant",content:e instanceof Error?e.message:"Request failed"}])}finally{setBusy(false)}}return <section className="max-w-5xl mx-auto"><h2 className="text-3xl font-semibold">{t.ai}</h2><p className="mt-2 text-sm text-slate-500">Compact-context enterprise analysis. Database records are loaded by intent instead of dumped into every prompt.</p><div className="mt-5 rounded-3xl border bg-white overflow-hidden"><div className="h-[58vh] overflow-y-auto p-5 space-y-3">{m.map((x,i)=><div key={i} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${x.role==="user"?"ml-auto bg-slate-950 text-white":"bg-slate-100"}`}>{x.content}</div>)}</div><form onSubmit={send} className="border-t p-4 flex gap-2"><input className="field" value={input} onChange={e=>setInput(e.target.value)} placeholder={t.ask}/><button className="rounded-xl bg-slate-950 px-5 text-white text-xs">{busy?"…":"Send"}</button></form></div></section>}
