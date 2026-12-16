import React,{useEffect,useState,useRef,useMemo,useCallback,createContext,useContext}from'react';
import{useDispatch,useSelector}from'react-redux';
import{setSource,setMethod,setAnalysis,setLoading,setError,setSaved,setRecords,setView,setOpenId}from'./store';
import{LayoutDashboard,FilePlus2,History,Microscope,ClipboardCheck,FileBarChart,Settings as Cog,Menu,X,UploadCloud,FileText,Trash2,Plus,Search,BrainCircuit,Loader2,Save,CheckCircle2,AlertTriangle,ShieldCheck,ArrowLeft,ArrowRight,Info,Download,Mail,ClipboardPaste}from'lucide-react';

const API=import.meta.env.VITE_API_URL||'http://localhost:8000/api';
const sample=`Deviation ID: DEV-2026-014\nProduct: Paracetamol API\nBatch Number: PCM-26041\nDate: 2026-10-28\nProcess Step: Final drying\nSeverity: Major\n\nDuring final drying of Paracetamol API batch PCM-26041, the recorded product moisture result was 0.72% w/w against an approved upper limit of 0.50% w/w. The deviation was identified by QC during in-process sampling at 14:20. The batch was placed on QA hold pending investigation. The dryer temperature trend and vacuum trend have not yet been reviewed. Equipment calibration status, filter integrity, material exposure time, and operator entries are pending verification. No confirmed assignable cause is currently established. Similar events have not yet been assessed. The production supervisor notified QA and retained the sample for confirmatory testing.`;
const empty={deviation_id:'',title:'',product:'',batch_number:'',process_step:'',event_date:'',severity:'Major',description:'',immediate_actions:''};
const STEPS=['Incident Information','Investigation Record','Root Cause Assessment','CAPA Recommendations','Review and Save'];
const NAV=[['dashboard','Dashboard',LayoutDashboard],['new','New Investigation',FilePlus2],['history','Investigation History',History],['rca','Root Cause Analysis',Microscope],['capa','CAPA Management',ClipboardCheck],['reports','Reports',FileBarChart],['settings','Settings',Cog]];
const DONE='[collected] ';
const gapDone=g=>g.startsWith(DONE),gapText=g=>g.startsWith(DONE)?g.slice(DONE.length):g;
const capaStatus=c=>c.status||'Proposed';
const isConfirmed=c=>c.evidence_status==='QA confirmed';
const sevClass=s=>({Critical:'crit',Major:'maj',Medium:'med',Minor:'min'}[s]||'med');
const fmt=d=>d?new Date(d).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'}):'—';

async function api(path,opts){const r=await fetch(`${API}${path}`,opts);let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(typeof d.detail==='string'?d.detail:'Request failed ('+r.status+')');return d}
const jsonOpts=(method,body)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});

const Ui=createContext(null);const useUi=()=>useContext(Ui);

function Tip({text,children}){return <span className="tip" data-tip={text}>{children}</span>}
function Empty({icon:I=Info,title,text,action}){return <div className="empty"><I size={28}/><b>{title}</b><span>{text}</span>{action}</div>}
function Skeleton({rows=3}){return <div className="skel-wrap" aria-busy="true">{Array.from({length:rows},(_,i)=><div key={i} className="skel"/>)}</div>}
function Sev({s}){return <span className={`badge ${sevClass(s)}`}>{s||'—'}</span>}

/* ---------- Charts (plain SVG, no dependency) ---------- */
function Donut({data}){const tot=data.reduce((a,d)=>a+d.value,0);let acc=0;const R=52,C=2*Math.PI*R;
  return <div className="donut"><svg viewBox="0 0 140 140" role="img" aria-label="Deviation severity distribution"><circle cx="70" cy="70" r={R} fill="none" stroke="#e8eef3" strokeWidth="18"/>{tot>0&&data.filter(d=>d.value).map(d=>{const len=d.value/tot*C;const el=<circle key={d.label} cx="70" cy="70" r={R} fill="none" stroke={d.color} strokeWidth="18" strokeDasharray={`${len} ${C-len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)"><title>{d.label}: {d.value}</title></circle>;acc+=len;return el})}<text x="70" y="68" textAnchor="middle" className="dn">{tot}</text><text x="70" y="84" textAnchor="middle" className="dl">deviations</text></svg>
  <ul>{data.map(d=><li key={d.label}><i style={{background:d.color}}/>{d.label}<b>{d.value}</b></li>)}</ul></div>}
function Timeline({days}){const max=Math.max(1,...days.map(d=>d.n));const W=560,H=150,bw=W/days.length;
  return <svg className="tl" viewBox={`0 0 ${W} ${H+24}`} role="img" aria-label="Investigations created per day, last 14 days">{[0,.5,1].map(f=><line key={f} x1="0" x2={W} y1={H-f*(H-10)} y2={H-f*(H-10)} stroke="#e8eef3"/>)}{days.map((d,i)=>{const h=d.n/max*(H-10);return <g key={d.key}><rect x={i*bw+6} y={H-h} width={bw-12} height={Math.max(h,d.n?2:0)} rx="4" fill="#0d9488" opacity={d.n?1:.25}><title>{d.label}: {d.n}</title></rect>{i%2===0&&<text x={i*bw+bw/2} y={H+16} textAnchor="middle">{d.label}</text>}</g>})}</svg>}

/* ---------- Dashboard ---------- */
function Dashboard(){const dispatch=useDispatch();const{records,recordsLoading}=useSelector(s=>s.rca);const{go}=useUi();
  const[q,setQ]=useState('');const[sev,setSev]=useState('All');const[st,setSt]=useState('All');
  const stats=useMemo(()=>{const capas=records.flatMap(r=>r.capa||[]);const days=Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(13-i));return{key:d.toDateString(),label:d.toLocaleDateString(undefined,{day:'numeric',month:'short'}),n:0}});
    records.forEach(r=>{const k=new Date(r.created_at).toDateString();const d=days.find(x=>x.key===k);if(d)d.n++});
    const cnt=l=>records.filter(r=>r.severity===l).length;
    return{total:records.length,open:records.filter(r=>r.status!=='Closed').length,critical:records.filter(r=>r.severity==='Critical').length,pending:capas.filter(c=>capaStatus(c)!=='Completed').length,days,
      sevData:[{label:'Critical',value:cnt('Critical'),color:'#c2410c'},{label:'Major',value:cnt('Major'),color:'#0f2f57'},{label:'Medium',value:cnt('Medium'),color:'#0d9488'},{label:'Minor',value:cnt('Minor'),color:'#8aa4bd'}]}},[records]);
  const list=records.filter(r=>(sev==='All'||r.severity===sev)&&(st==='All'||r.status===st)&&(`${r.deviation_id} ${r.title} ${r.product} ${r.batch_number}`.toLowerCase().includes(q.toLowerCase()))).slice(0,8);
  const kpi=[['Total Investigations',stats.total,FileText],['Open Deviations',stats.open,AlertTriangle],['Critical Deviations',stats.critical,ShieldCheck,'crit'],['Pending CAPAs',stats.pending,ClipboardCheck]];
  return <>
    <PageHead eyebrow="Quality Management" title="Dashboard" sub="Live overview of investigations stored in your database."><button className="btn primary" onClick={()=>go('new')}><Plus size={16}/> Create New Investigation</button></PageHead>
    <div className="kpis">{kpi.map(([l,v,I,c])=><div className={`card kpi ${c||''}`} key={l}><div className="ki"><I size={18}/></div><div><small>{l}</small><b>{recordsLoading?'…':v}</b></div></div>)}</div>
    <div className="grid2"><section className="card"><h3>Investigation activity <small>last 14 days</small></h3>{recordsLoading?<Skeleton/>:stats.total?<Timeline days={stats.days}/>:<Empty title="No activity yet" text="Create and save an investigation to see activity."/>}</section>
      <section className="card"><h3>Deviation severity distribution</h3>{recordsLoading?<Skeleton/>:stats.total?<Donut data={stats.sevData}/>:<Empty title="No data" text="Severity appears once investigations are saved."/>}</section></div>
    <section className="card"><div className="rowhead"><h3>Recent investigations</h3><div className="filters"><label className="search"><Search size={15}/><input aria-label="Search investigations" placeholder="Search ID, title, product…" value={q} onChange={e=>setQ(e.target.value)}/></label><select aria-label="Filter severity" value={sev} onChange={e=>setSev(e.target.value)}>{['All','Critical','Major','Medium','Minor'].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Filter status" value={st} onChange={e=>setSt(e.target.value)}>{['All','Open','Under Review','Closed'].map(x=><option key={x}>{x}</option>)}</select></div></div>
      {recordsLoading?<Skeleton rows={4}/>:<RecordTable rows={list} empty={records.length?'No investigations match your filters.':'No saved investigations yet.'}/>}</section></>}

function PageHead({eyebrow,title,sub,children}){return <div className="pagehead"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{sub}</p></div><div>{children}</div></div>}
function RecordTable({rows,empty}){const{open}=useUi();
  if(!rows.length)return <Empty icon={ClipboardCheck} title={empty} text="Start a new investigation to populate this view."/>;
  return <div className="tablewrap"><table className="rt"><thead><tr><th>Deviation ID</th><th>Title</th><th>Product</th><th>Severity</th><th>Status</th><th>Created</th></tr></thead><tbody>{rows.map(r=><tr key={r.id} tabIndex={0} onClick={()=>open(r.id)} onKeyDown={e=>e.key==='Enter'&&open(r.id)}><td data-l="Deviation ID"><b>{r.deviation_id}</b></td><td data-l="Title">{r.title}</td><td data-l="Product">{r.product||'—'}</td><td data-l="Severity"><Sev s={r.severity}/></td><td data-l="Status">{r.status}</td><td data-l="Created">{fmt(r.created_at)}</td></tr>)}</tbody></table></div>}

/* ---------- Workflow pieces ---------- */
function Stepper({step,setStep,maxStep}){return <ol className="stepper" aria-label="Investigation progress">{STEPS.map((s,i)=><li key={s} className={i<step?'done':i===step?'cur':''}><button disabled={i>maxStep} onClick={()=>setStep(i)} aria-current={i===step?'step':undefined}><span>{i<step?<CheckCircle2 size={16}/>:i+1}</span><em>{s}</em></button></li>)}</ol>}
function Field({label,err,children}){return <label className={`field ${err?'bad':''}`}><span>{label}</span>{children}{err&&<small className="err" role="alert">{err}</small>}</label>}

function Intake({onAnalyzed,setFilename,filename}){const dispatch=useDispatch();const{source,method,loading,error}=useSelector(s=>s.rca);const{toast}=useUi();
  const[mode,setMode]=useState('upload');const[drag,setDrag]=useState(false);const[up,setUp]=useState('idle');const[em,setEm]=useState({from:'',subject:''});const ref=useRef();
  async function upload(file){if(!file)return;setUp('uploading');setFilename(file.name);const fd=new FormData();fd.append('file',file);try{const d=await api('/extract',{method:'POST',body:fd});dispatch(setSource(d.text));setUp('done');toast(`Imported ${d.filename}`,'ok')}catch(e){setUp('error');toast(e.message,'err')}}
  function clear(){dispatch(setSource(''));setUp('idle');setFilename('');if(ref.current)ref.current.value=''}
  async function analyze(){dispatch(setLoading(true));dispatch(setError(''));const text=mode==='email'?`From: ${em.from}\nSubject: ${em.subject}\n\n${source}`:source;
    try{const d=await api('/analyze',jsonOpts('POST',{source_text:text.slice(0,30000),method}));dispatch(setAnalysis(d));onAnalyzed(d);toast(d._warning||`Analysis complete · ${d._ai_mode||'AI assistance'}`,d._warning?'warn':'ok')}catch(e){dispatch(setError(e.message));toast(e.message,'err')}finally{dispatch(setLoading(false))}}
  return <div>
    <div className="tabs" role="tablist">{[['upload','Upload PDF',UploadCloud],['paste','Paste Text',ClipboardPaste],['email','Email Content',Mail]].map(([k,l,I])=><button key={k} role="tab" aria-selected={mode===k} className={mode===k?'on':''} onClick={()=>setMode(k)}><I size={15}/>{l}</button>)}</div>
    {mode==='upload'&&<div className={`drop ${drag?'drag':''}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);upload(e.dataTransfer.files[0])}}>
      {up==='idle'||up==='error'?<><UploadCloud size={30}/><b>Drag &amp; drop a document here</b><small>PDF, TXT, EML or MD · max 8 MB</small><button className="btn" onClick={()=>ref.current.click()}>Browse Files</button>{up==='error'&&<small className="err">Upload failed — try again or paste the text.</small>}</>:
      <div className="filecard"><FileText size={26}/><div><b>{filename}</b><small>{up==='uploading'?'Reading document…':`Text extracted · ${source.length.toLocaleString()} characters`}</small>{up==='uploading'&&<div className="bar"><i/></div>}</div>{up==='done'&&<span className="badge ok">Ready</span>}<Tip text="Replace file"><button className="icon" aria-label="Replace file" onClick={()=>ref.current.click()}><UploadCloud size={16}/></button></Tip><Tip text="Clear file"><button className="icon" aria-label="Clear file" onClick={clear}><Trash2 size={16}/></button></Tip></div>}
      <input ref={ref} hidden type="file" accept=".pdf,.txt,.eml,.md" onChange={e=>upload(e.target.files[0])}/></div>}
    {mode==='email'&&<div className="formgrid"><Field label="From"><input value={em.from} onChange={e=>setEm({...em,from:e.target.value})} placeholder="sender@company.com"/></Field><Field label="Subject"><input value={em.subject} onChange={e=>setEm({...em,subject:e.target.value})} placeholder="Deviation report"/></Field></div>}
    {mode!=='upload'&&<><textarea className="source" aria-label="Incident text" rows="9" value={source} onChange={e=>dispatch(setSource(e.target.value))} placeholder={mode==='email'?'Paste the email body…':'Paste deviation report or incident narrative…'}/><div className="srcfoot"><button className="link" onClick={()=>dispatch(setSource(sample))}>Load sample incident</button><span>{source.length.toLocaleString()} / 30,000</span></div></>}
    <div className="airow"><div><b><BrainCircuit size={16}/> AI investigation assistant</b><small>Extracts facts and proposes an investigation structure. Output is advisory.</small></div><select aria-label="Method" value={method} onChange={e=>dispatch(setMethod(e.target.value))}><option>5 Whys</option><option>Fishbone</option></select></div>
    {loading?<div className="ai-load" role="status"><div className="orb"><i/><i/><i/></div><b>Analysing incident…</b><small>Extracting facts, drafting hypotheses and evidence gaps</small></div>:
    <button className="btn primary full" disabled={source.length<20} onClick={analyze}><BrainCircuit size={16}/> Analyse with AI <ArrowRight size={15}/></button>}
    {error&&<p className="err" role="alert">{error}</p>}</div>}

function CausePanel({causes,setCauses,editable=true}){const{confirm}=useUi();const upd=(i,p)=>setCauses(a=>a.map((x,j)=>j===i?{...x,...p}:x));
  const add=()=>setCauses(a=>[...a,{cause:'',category:'Method / Process',rationale:'',evidence_status:'Unverified hypothesis'}]);
  const factors=[...new Set(causes.map(c=>c.category).filter(Boolean))];
  return <div>
    <div className="legend"><span className="badge ai"><BrainCircuit size={12}/> AI suggestion · unverified</span><span className="badge ok"><ShieldCheck size={12}/> QA confirmed</span><small>Only a QA reviewer can mark a cause as confirmed, with supporting evidence.</small></div>
    {!causes.length&&<Empty icon={Microscope} title="No root cause hypotheses" text="Run AI analysis in step 1 or add a hypothesis manually."/>}
    {causes.map((c,i)=>{const ok=isConfirmed(c);return <div key={i} className={`cause ${ok?'confirmed':''}`}><div className="causehead"><input className="cat" aria-label="Category" value={c.category||''} onChange={e=>upd(i,{category:e.target.value})}/>{ok?<span className="badge ok"><ShieldCheck size={12}/> QA confirmed</span>:<span className="badge ai">AI suggestion · unverified</span>}</div>
      <input aria-label="Cause" value={c.cause||''} onChange={e=>upd(i,{cause:e.target.value})} placeholder="Potential cause"/><textarea aria-label="Rationale" rows="2" value={c.rationale||''} onChange={e=>upd(i,{rationale:e.target.value})} placeholder="Rationale"/>
      {ok?<small className="meta">Confirmed by {c.confirmed_by} · evidence: {c.confirmation_evidence}</small>:<input aria-label="Evidence reference" value={c.confirmation_evidence||''} onChange={e=>upd(i,{confirmation_evidence:e.target.value})} placeholder="Evidence reference required for QA confirmation (e.g. BMR p.12, trend report)"/>}
      <div className="actions">{ok?<button className="btn sm" onClick={()=>upd(i,{evidence_status:'Unverified hypothesis',confirmed_by:undefined,confirmed_at:undefined})}>Revert to unverified</button>:<button className="btn sm" onClick={()=>{if(!c.cause||!(c.confirmation_evidence||'').trim())return confirm.toast('Add the cause and an evidence reference first.');confirm.ask({title:'Confirm root cause as QA?',body:'This records the cause as verified by objective evidence. AI suggestions are not conclusions.',label:'Confirm as QA',field:'QA reviewer name',onConfirm:n=>upd(i,{evidence_status:'QA confirmed',confirmed_by:n||'QA',confirmed_at:new Date().toISOString()})})}}><ShieldCheck size={14}/> QA confirm</button>}<button className="btn sm ghost" onClick={()=>confirm.ask({title:'Remove hypothesis?',body:'This removes it from the draft.',label:'Remove',danger:true,onConfirm:()=>setCauses(a=>a.filter((_,j)=>j!==i))})}><Trash2 size={14}/></button></div></div>})}
    <button className="btn sm" onClick={add}><Plus size={14}/> Add hypothesis</button>
    {factors.length>0&&<div className="factors"><b>Contributing factors</b>{factors.map(f=><span className="chip" key={f}>{f} · {causes.filter(c=>c.category===f).length}</span>)}</div>}</div>}

function WhysPanel({whys,setWhys,method}){return <div className="whys">{!whys.length&&<Empty title={`No ${method} entries`} text="Add steps manually or run AI analysis."/>}{whys.map((w,i)=><div className="why" key={i}><span className="wn">{method==='5 Whys'?`Why ${i+1}`:`Point ${i+1}`}</span><textarea aria-label={`${method} ${i+1}`} rows="2" value={w} onChange={e=>setWhys(a=>a.map((x,j)=>j===i?e.target.value:x))}/><button className="icon" aria-label="Remove" onClick={()=>setWhys(a=>a.filter((_,j)=>j!==i))}><X size={15}/></button></div>)}<button className="btn sm" onClick={()=>setWhys(a=>[...a,''])}><Plus size={14}/> Add {method==='5 Whys'?'why':'point'}</button><small className="meta">These are investigation prompts, not verified findings.</small></div>}

function EvidencePanel({gaps,setGaps}){const{confirm}=useUi();const done=gaps.filter(gapDone).length;
  return <div><div className="evhead"><b>Missing evidence &amp; information</b><span className="chip">{done}/{gaps.length} collected</span></div>{gaps.length>0&&<div className="bar solid"><i style={{width:`${done/gaps.length*100}%`}}/></div>}
    {!gaps.length&&<Empty title="No evidence requirements" text="Add the records needed to confirm a cause."/>}
    {gaps.map((g,i)=><div className={`gap ${gapDone(g)?'collected':''}`} key={i}><input type="checkbox" aria-label="Collected" checked={gapDone(g)} onChange={e=>setGaps(a=>a.map((x,j)=>j===i?(e.target.checked?DONE:'')+gapText(x):x))}/><input aria-label="Evidence item" value={gapText(g)} placeholder="Describe the evidence needed" onChange={e=>setGaps(a=>a.map((x,j)=>j===i?(gapDone(x)?DONE:'')+e.target.value:x))}/><span className={`badge ${gapDone(g)?'ok':'med'}`}>{gapDone(g)?'Collected':'Pending'}</span><button className="icon" aria-label="Remove evidence item" onClick={()=>confirm.ask({title:'Remove evidence item?',body:gapText(g)||'This item',label:'Remove',danger:true,onConfirm:()=>setGaps(a=>a.filter((_,j)=>j!==i))})}><Trash2 size={15}/></button></div>)}
    <button className="btn sm" onClick={()=>setGaps(a=>[...a,''])}><Plus size={14}/> Add evidence requirement</button></div>}

function CapaCards({capa,setCapa}){const{confirm}=useUi();const upd=(i,p)=>setCapa(a=>a.map((x,j)=>j===i?{...x,...p}:x));
  return <div>{!capa.length&&<Empty icon={ClipboardCheck} title="No CAPA actions" text="AI proposals appear here as Proposed. Approval is always a manual QA decision."/>}
    <div className="capagrid">{capa.map((c,i)=>{const s=capaStatus(c);return <div className={`card capa ${s.toLowerCase()}`} key={i}><div className="causehead"><span className={`badge ${c.type==='Preventive'?'min':'maj'}`}>{c.type||'Corrective'}</span><span className={`badge st-${s.toLowerCase()}`}>{s}</span></div>
      <Field label="Action"><textarea rows="3" value={c.action||''} onChange={e=>upd(i,{action:e.target.value})}/></Field>
      <div className="formgrid"><Field label="Responsible owner"><input value={c.owner||''} onChange={e=>upd(i,{owner:e.target.value})}/></Field><Field label="Due date"><input type="date" value={c.due_date||''} onChange={e=>upd(i,{due_date:e.target.value})}/></Field></div>
      {c.due_days!=null&&!c.due_date&&<small className="meta">AI suggested ~{c.due_days} days — set an actual due date.</small>}
      <Field label="Effectiveness check"><textarea rows="2" value={c.effectiveness_check||''} onChange={e=>upd(i,{effectiveness_check:e.target.value})}/></Field>
      {s==='Approved'&&<small className="meta">Approved by {c.approved_by}</small>}
      <div className="actions">{s==='Proposed'&&<button className="btn sm" onClick={()=>confirm.ask({title:'Approve this CAPA?',body:'Approval is a QA decision and is recorded with your name.',label:'Approve',field:'Approver name',onConfirm:n=>upd(i,{status:'Approved',approved_by:n||'QA',approved_at:new Date().toISOString()})})}><ShieldCheck size={14}/> Approve</button>}
        {s==='Approved'&&<button className="btn sm" onClick={()=>confirm.ask({title:'Mark CAPA completed?',body:'Confirm the action has been implemented.',label:'Mark completed',onConfirm:()=>upd(i,{status:'Completed',completed_at:new Date().toISOString()})})}><CheckCircle2 size={14}/> Mark completed</button>}
        {s!=='Proposed'&&<button className="btn sm ghost" onClick={()=>upd(i,{status:'Proposed'})}>Reset to proposed</button>}
        <button className="btn sm ghost" aria-label="Remove CAPA" onClick={()=>confirm.ask({title:'Remove CAPA action?',body:'This cannot be undone after saving.',label:'Remove',danger:true,onConfirm:()=>setCapa(a=>a.filter((_,j)=>j!==i))})}><Trash2 size={14}/></button></div></div>})}</div>
    <button className="btn sm" onClick={()=>setCapa(a=>[...a,{type:'Corrective',action:'',owner:'',due_date:'',effectiveness_check:'',status:'Proposed'}])}><Plus size={14}/> Add CAPA action</button></div>}

/* ---------- Workflow (new + edit) ---------- */
function Workflow({record,onSaved}){const dispatch=useDispatch();const{method}=useSelector(s=>s.rca);const{toast,confirm,refresh}=useUi();
  const[step,setStep]=useState(record?1:0);const[maxStep,setMax]=useState(record?4:0);
  const[form,setForm]=useState(record?Object.fromEntries(Object.keys(empty).map(k=>[k,record[k]??''])):empty);
  const[causes,setCauses]=useState(record?.root_causes||[]);const[gaps,setGaps]=useState(record?.evidence_gaps||[]);const[capa,setCapa]=useState(record?.capa||[]);const[whys,setWhys]=useState(record?.five_whys||[]);
  const[status,setStatus]=useState(record?.status||'Open');const[filename,setFilename]=useState('');const[errs,setErrs]=useState({});const[saving,setSaving]=useState(false);const[savedId,setSavedId]=useState(record?.id||null);
  const patch=(k,v)=>setForm(p=>({...p,[k]:v}));
  const goto=i=>{setStep(i);setMax(m=>Math.max(m,i));window.scrollTo({top:0,behavior:'smooth'})};
  function analyzed(d){setForm(p=>({...p,...Object.fromEntries(Object.keys(empty).map(k=>[k,d[k]||p[k]]))}));setCauses((d.root_causes||[]).map(c=>({...c,evidence_status:'Unverified hypothesis'})));setGaps(d.evidence_gaps||[]);setWhys(d.five_whys||[]);setCapa((d.capa||[]).map(c=>({...c,status:'Proposed'})));goto(1)}
  function validate(){const e={};if(step===1){if(!form.deviation_id.trim())e.deviation_id='Deviation ID is required.';if(!form.title.trim())e.title='Title is required.';if(form.event_date&&!/^\d{4}-\d{2}-\d{2}$/.test(form.event_date))e.event_date='Use YYYY-MM-DD.'}
    if(step===3&&capa.some(c=>!(c.action||'').trim()))e.capa='Every CAPA needs an action description.';setErrs(e);return!Object.keys(e).length}
  const next=()=>{if(validate())goto(step+1)};
  async function save(){if(!form.deviation_id.trim()||!form.title.trim()){setStep(1);return validate()}setSaving(true);
    const immediateActions = Array.isArray(form.immediate_actions)
  ? form.immediate_actions.join('\n')
  : String(form.immediate_actions ?? '');

const payload = {
  ...form,
  immediate_actions: immediateActions,
  root_causes: causes,
  evidence_gaps: gaps.filter(g => gapText(g).trim()),
  capa,
  five_whys: whys.filter(w => w.trim()),
  status
};
    try{const d=savedId?await api(`/investigations/${savedId}`,jsonOpts('PUT',payload)):await api('/investigations',jsonOpts('POST',payload));setSavedId(d.id);toast(`${d.message}: ${d.deviation_id}`,'ok');await refresh();onSaved&&onSaved(d)}catch(e){toast(e.message,'err')}finally{setSaving(false)}}
  const f=(label,k,ph,type)=><Field label={label} err={errs[k]}><input type={type||'text'} value={form[k]||''} placeholder={ph} aria-invalid={!!errs[k]} onChange={e=>patch(k,e.target.value)}/></Field>;
  return <div className="card wf"><Stepper step={step} setStep={setStep} maxStep={maxStep}/>
    <div className="stepbody"><h2>Step {step+1}: {STEPS[step]}</h2>
    {step===0&&<><Intake onAnalyzed={analyzed} setFilename={setFilename} filename={filename}/><div className="skip"><button className="link" onClick={()=>goto(1)}>Continue without AI — enter details manually</button></div></>}
    {step===1&&<><div className="formgrid">{f('Deviation ID','deviation_id','e.g. DEV-2026-014')}{f('Investigation title','title','Deviation title')}{f('Product / API','product','API name')}{f('Batch number','batch_number','Batch / lot ID')}{f('Process step','process_step','e.g. Final drying')}{f('Event date','event_date','YYYY-MM-DD')}<Field label="Severity"><select value={form.severity} onChange={e=>patch('severity',e.target.value)}>{['Critical','Major','Medium','Minor'].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="Status"><select value={status} onChange={e=>setStatus(e.target.value)}>{['Open','Under Review','Closed'].map(x=><option key={x}>{x}</option>)}</select></Field></div>
      <Field label="Deviation description"><textarea rows="5" value={form.description} onChange={e=>patch('description',e.target.value)}/></Field><Field label="Immediate containment / actions"><textarea rows="3" value={form.immediate_actions} onChange={e=>patch('immediate_actions',e.target.value)}/></Field></>}
    {step===2&&<div className="grid2 top"><div><h3>Root cause hypotheses</h3><CausePanel causes={causes} setCauses={setCauses}/></div><div><h3>{method==='Fishbone'?'Fishbone':'5 Whys'} investigation</h3><WhysPanel whys={whys} setWhys={setWhys} method={method}/><div className="sp"/><EvidencePanel gaps={gaps} setGaps={setGaps}/></div></div>}
    {step===3&&<><div className="notice"><Info size={15}/> AI recommendations are <b>Proposed</b> only. They become Approved solely through an explicit QA approval.</div>{errs.capa&&<p className="err" role="alert">{errs.capa}</p>}<CapaCards capa={capa} setCapa={setCapa}/></>}
    {step===4&&<div className="review"><div className="rv"><h3>Incident</h3><p><b>{form.deviation_id||'—'}</b> · {form.title||'—'}</p><p>{form.product||'—'} · Batch {form.batch_number||'—'} · <Sev s={form.severity}/></p></div><div className="rv"><h3>Root cause</h3><p>{causes.length} hypotheses · {causes.filter(isConfirmed).length} QA confirmed · {gaps.filter(gapDone).length}/{gaps.length} evidence items collected</p></div><div className="rv"><h3>CAPA</h3><p>{capa.filter(c=>capaStatus(c)==='Proposed').length} proposed · {capa.filter(c=>capaStatus(c)==='Approved').length} approved · {capa.filter(c=>capaStatus(c)==='Completed').length} completed</p></div>
      {savedId&&<div className="notice ok"><CheckCircle2 size={15}/> Saved as record #{savedId}. You can keep editing and save again.</div>}<button className="btn primary" disabled={saving} onClick={save}>{saving?<Loader2 className="spin" size={16}/>:<Save size={16}/>} {savedId?'Save changes':'Save investigation'}</button></div>}
    </div>
    <div className="navbtns"><button className="btn" disabled={step===0} onClick={()=>goto(step-1)}><ArrowLeft size={15}/> Back</button><span className="meta">Step {step+1} of 5</span>{step>0&&step<4&&<button className="btn primary" onClick={next}>Continue <ArrowRight size={15}/></button>}{step===4&&<span/>}{step===0&&<span/>}</div></div>}

/* ---------- Pages ---------- */
function NewPage(){const{go}=useUi();return <><PageHead eyebrow="Investigation workflow" title="New Investigation" sub="Intake, record, root cause, CAPA and review in one guided flow."/><Workflow onSaved={()=>{}}/></>}
function DetailPage(){const{records,openId}=useSelector(s=>s.rca);const{go}=useUi();const r=records.find(x=>x.id===openId);
  if(!r)return <Empty title="Investigation not found" text="It may have been removed or is still loading." action={<button className="btn" onClick={()=>go('history')}>Back to history</button>}/>;
  return <><PageHead eyebrow="Investigation record" title={r.deviation_id} sub={r.title}><button className="btn" onClick={()=>go('history')}><ArrowLeft size={15}/> History</button></PageHead><Workflow key={r.id} record={r}/></>}
function HistoryPage(){const{records,recordsLoading}=useSelector(s=>s.rca);const{go}=useUi();const[q,setQ]=useState('');const[sev,setSev]=useState('All');const[sort,setSort]=useState('new');
  const rows=records.filter(r=>(sev==='All'||r.severity===sev)&&`${r.deviation_id} ${r.title} ${r.product} ${r.batch_number}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>sort==='new'?b.created_at.localeCompare(a.created_at):a.created_at.localeCompare(b.created_at));
  return <><PageHead eyebrow="Quality Management" title="Investigation History" sub="All saved investigations. Select a row to open and edit."><button className="btn primary" onClick={()=>go('new')}><Plus size={16}/> New investigation</button></PageHead>
    <section className="card"><div className="filters wide"><label className="search"><Search size={15}/><input aria-label="Search" placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/></label><select aria-label="Severity" value={sev} onChange={e=>setSev(e.target.value)}>{['All','Critical','Major','Medium','Minor'].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Sort" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option></select></div>{recordsLoading?<Skeleton rows={5}/>:<RecordTable rows={rows} empty={records.length?'No results match.':'No saved investigations yet.'}/>}</section></>}
function RcaPage(){const{records,recordsLoading}=useSelector(s=>s.rca);const{open}=useUi();
  const items=records.flatMap(r=>(r.root_causes||[]).map(c=>({r,c})));
  return <><PageHead eyebrow="AI-assisted analysis" title="Root Cause Analysis" sub="Hypotheses across investigations. AI suggestions stay unverified until QA confirms them."/>
    <section className="card">{recordsLoading?<Skeleton rows={4}/>:!items.length?<Empty icon={Microscope} title="No root cause data yet" text="Save an investigation with root cause hypotheses to review them here."/>:items.map(({r,c},i)=><div className="rcarow" key={i} onClick={()=>open(r.id)} tabIndex={0} onKeyDown={e=>e.key==='Enter'&&open(r.id)}><div><b>{c.cause||'(untitled)'}</b><small>{r.deviation_id} · {c.category||'—'}</small></div>{isConfirmed(c)?<span className="badge ok">QA confirmed</span>:<span className="badge ai">AI suggestion · unverified</span>}<span className="meta">{(r.evidence_gaps||[]).filter(gapDone).length}/{(r.evidence_gaps||[]).length} evidence</span></div>)}</section></>}
function CapaPage(){const{records,recordsLoading}=useSelector(s=>s.rca);const{open}=useUi();const[f,setF]=useState('All');
  const items=records.flatMap(r=>(r.capa||[]).map(c=>({r,c}))).filter(({c})=>f==='All'||capaStatus(c)===f);
  return <><PageHead eyebrow="Corrective & preventive actions" title="CAPA Management" sub="Track proposed, approved and completed actions. Open an investigation to approve or update."><select aria-label="Filter CAPA status" value={f} onChange={e=>setF(e.target.value)}>{['All','Proposed','Approved','Completed'].map(x=><option key={x}>{x}</option>)}</select></PageHead>
    {recordsLoading?<Skeleton rows={4}/>:!items.length?<section className="card"><Empty icon={ClipboardCheck} title="No CAPA actions" text="CAPA actions from saved investigations appear here."/></section>:<div className="capagrid">{items.map(({r,c},i)=><div className={`card capa ${capaStatus(c).toLowerCase()} click`} key={i} onClick={()=>open(r.id)}><div className="causehead"><span className={`badge ${c.type==='Preventive'?'min':'maj'}`}>{c.type}</span><span className={`badge st-${capaStatus(c).toLowerCase()}`}>{capaStatus(c)}</span></div><p>{c.action}</p><small className="meta">{r.deviation_id} · Owner: {c.owner||'—'} · Due: {c.due_date||(c.due_days?`~${c.due_days} days`:'—')}</small></div>)}</div>}</>}
function ReportsPage(){const{records}=useSelector(s=>s.rca);const{toast}=useUi();
  function csv(){const esc=v=>`"${String(v??'').replace(/"/g,'""')}"`;const rows=[['Deviation ID','Title','Product','Batch','Severity','Status','Created','Root causes','QA confirmed','CAPA total','CAPA completed']].concat(records.map(r=>[r.deviation_id,r.title,r.product,r.batch_number,r.severity,r.status,r.created_at,(r.root_causes||[]).length,(r.root_causes||[]).filter(isConfirmed).length,(r.capa||[]).length,(r.capa||[]).filter(c=>capaStatus(c)==='Completed').length]));
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(esc).join(',')).join('\n')],{type:'text/csv'}));a.download='aivoa-investigations.csv';a.click();toast('CSV exported','ok')}
  return <><PageHead eyebrow="Reporting" title="Reports" sub="Export live data from your database."><button className="btn primary" disabled={!records.length} onClick={csv}><Download size={15}/> Export CSV</button> <button className="btn" disabled={!records.length} onClick={()=>window.print()}>Print / Save PDF</button></PageHead>
    <section className="card">{!records.length?<Empty icon={FileBarChart} title="Nothing to report yet" text="Save an investigation to generate reports."/>:<RecordTable rows={records} empty=""/>}</section></>}
function SettingsPage(){const[h,setH]=useState(null);useEffect(()=>{api('/health').then(setH).catch(()=>setH(false))},[]);
  return <><PageHead eyebrow="Workspace" title="Settings" sub="Connection status and safety information."/><section className="card setl"><h3>Backend connection</h3><p><b>API:</b> {API}</p><p><b>Status:</b> {h===null?'Checking…':h?<span className="badge ok">Online</span>:<span className="badge crit">Unreachable</span>}</p><p><b>AI mode:</b> {h?(h.groq_configured?'Groq (key configured on server)':'Rule-based demo fallback (no Groq key configured)'):'—'}</p><small className="meta">API keys are only read by the backend and are never shown here. Override the API URL with VITE_API_URL.</small></section>
    <section className="card setl"><h3>Safety</h3><p>Prototype, not a validated GxP system. AI output is advisory; QA must verify evidence and approve conclusions and CAPA.</p></section></>}

/* ---------- Shell ---------- */
export default function App(){const dispatch=useDispatch();const{view}=useSelector(s=>s.rca);const[toasts,setToasts]=useState([]);const[dlg,setDlg]=useState(null);const[menu,setMenu]=useState(false);
  const toast=useCallback((msg,type='ok')=>{const id=Math.random();setToasts(t=>[...t,{id,msg,type}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),4500)},[]);
  const refresh=useCallback(async()=>{try{const[s,full]=await Promise.all([api('/investigations'),api('/investigations/full')]);dispatch(setSaved(s));dispatch(setRecords(full))}catch{dispatch(setRecords([]))}},[dispatch]);
  useEffect(()=>{refresh();const h=location.hash.slice(1);if(NAV.some(n=>n[0]===h))dispatch(setView(h))},[]);
  const go=useCallback(v=>{dispatch(setView(v));location.hash=v;setMenu(false);window.scrollTo(0,0)},[dispatch]);
  const open=useCallback(id=>{dispatch(setOpenId(id));dispatch(setView('detail'));window.scrollTo(0,0)},[dispatch]);
  const confirm={ask:d=>setDlg(d),toast:m=>toast(m,'warn')};
  const ui={toast,confirm,go,open,refresh};const active=view==='detail'?'history':view;
  return <Ui.Provider value={ui}><div className="app"><a className="skip-link" href="#main">Skip to content</a>
    <aside className={`sidebar ${menu?'open':''}`} aria-label="Primary"><div className="brand"><div className="mark">A</div><div><b>AIVOA<span>.AI</span></b><small>QUALITY INTELLIGENCE</small></div></div>
      <nav>{NAV.map(([k,l,I])=><button key={k} className={`nav ${active===k?'active':''}`} aria-current={active===k?'page':undefined} onClick={()=>go(k)}><I size={17}/>{l}</button>)}</nav>
      <div className="human"><ShieldCheck size={16}/><div><b>Human oversight required</b><small>AI suggestions require QA verification.</small></div></div></aside>
    {menu&&<div className="scrim" onClick={()=>setMenu(false)}/>}
    <main id="main" className="main"><header className="topbar"><button className="icon burger" aria-label="Open menu" onClick={()=>setMenu(true)}><Menu size={20}/></button><span className="crumb">Quality Management / <b>{NAV.find(n=>n[0]===active)?.[1]}</b></span><div className="who"><i className="live"/> Local workspace<div className="avatar">QA</div></div></header>
      <div className="content">{view==='dashboard'&&<Dashboard/>}<div style={{display:view==='new'?'block':'none'}}><NewPage/></div>{view==='detail'&&<DetailPage/>}{view==='history'&&<HistoryPage/>}{view==='rca'&&<RcaPage/>}{view==='capa'&&<CapaPage/>}{view==='reports'&&<ReportsPage/>}{view==='settings'&&<SettingsPage/>}</div>
      <footer>Prototype for demonstration · Not a validated GxP system · AI output is advisory and requires qualified QA review.</footer></main>
    <div className="toasts" aria-live="polite">{toasts.map(t=><div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>)}</div>
    {dlg&&<Dialog d={dlg} close={()=>setDlg(null)}/>}</div></Ui.Provider>}

function Dialog({d,close}){const[v,setV]=useState('');const ref=useRef();useEffect(()=>{ref.current?.focus();const k=e=>e.key==='Escape'&&close();window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)},[]);
  return <div className="modal" onClick={close}><div className="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dt" onClick={e=>e.stopPropagation()}><h3 id="dt">{d.title}</h3><p>{d.body}</p>{d.field&&<input ref={ref} aria-label={d.field} placeholder={d.field} value={v} onChange={e=>setV(e.target.value)}/>}<div className="actions"><button className="btn" onClick={close}>Cancel</button><button ref={d.field?null:ref} className={`btn ${d.danger?'danger':'primary'}`} disabled={!!d.field&&!v.trim()} onClick={()=>{d.onConfirm(v.trim());close()}}>{d.label||'Confirm'}</button></div></div></div>}
