import json, os
from importlib import import_module
from pathlib import Path
from fastapi import FastAPI, Depends, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from io import BytesIO
from .database import Base, engine, get_db
from .models import Investigation
from .schemas import AnalyzeRequest, InvestigationIn
from .rca_graph import run_rca

Base.metadata.create_all(bind=engine)
app=FastAPI(title="AIVOA.AI · AI-assisted RCA", version="1.0.0", description="Decision-support prototype; QA approval remains mandatory.")
origins=os.getenv("CORS_ORIGINS","http://localhost:5173").split(",")
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=True,allow_methods=["*"],allow_headers=["*"])

@app.get("/api/health")
def health(): return {"status":"ok","service":"AIVOA RCA","groq_configured":bool(os.getenv("GROQ_API_KEY"))}

@app.post("/api/extract")
async def extract_document(file: UploadFile=File(...)):
    name=(file.filename or "").lower(); raw=await file.read()
    if len(raw)>8*1024*1024: raise HTTPException(413,"File exceeds 8 MB limit")
    if name.endswith(".pdf"):
        try:
            try:
                PdfReader=import_module("pypdf").PdfReader
            except ModuleNotFoundError:
                PdfReader=import_module("PyPDF2").PdfReader
            reader=PdfReader(BytesIO(raw)); text="\n".join(p.extract_text() or "" for p in reader.pages)
        except ModuleNotFoundError:
            raise HTTPException(503,"PDF extraction is unavailable: install pypdf or PyPDF2")
        except Exception: raise HTTPException(400,"Could not read PDF. Try a text-based PDF or paste the text.")
    elif name.endswith((".txt",".eml",".md")):
        text=raw.decode("utf-8",errors="replace")
    else: raise HTTPException(415,"Supported files: PDF, TXT, EML, MD")
    if len(text.strip())<20: raise HTTPException(400,"No readable text found in the document")
    return {"text":text[:30000],"filename":file.filename}

@app.post("/api/analyze")
def analyze(payload: AnalyzeRequest):
    try: return run_rca(payload.source_text,payload.method)
    except Exception as exc: raise HTTPException(502,f"RCA analysis failed: {str(exc)[:180]}")

@app.post("/api/investigations")
def save_investigation(payload: InvestigationIn, db: Session=Depends(get_db)):
    data=payload.model_dump()
    existing=db.query(Investigation).filter_by(deviation_id=data["deviation_id"]).first()
    if existing: raise HTTPException(409,"Deviation ID already exists. Use a unique ID.")
    row=Investigation(deviation_id=data["deviation_id"],title=data["title"],product=data["product"],batch_number=data["batch_number"],process_step=data["process_step"],event_date=data["event_date"],severity=data["severity"],description=data["description"],immediate_actions=data["immediate_actions"],root_causes_json=json.dumps(data["root_causes"]),evidence_gaps_json=json.dumps(data["evidence_gaps"]),capa_json=json.dumps(data["capa"]),five_whys_json=json.dumps(data["five_whys"]),status=data["status"])
    db.add(row); db.commit(); db.refresh(row)
    return {"id":row.id,"deviation_id":row.deviation_id,"status":row.status,"message":"Investigation saved"}

@app.get("/api/investigations")
def list_investigations(db: Session=Depends(get_db)):
    rows=db.query(Investigation).order_by(Investigation.created_at.desc()).limit(100).all()
    return [{"id":r.id,"deviation_id":r.deviation_id,"title":r.title,"product":r.product,"batch_number":r.batch_number,"severity":r.severity,"status":r.status,"created_at":r.created_at.isoformat()} for r in rows]


# ---- Additive endpoints (existing endpoints above are unchanged) ----
def _full(r):
    j=lambda s: json.loads(s or "[]")
    return {"id":r.id,"deviation_id":r.deviation_id,"title":r.title,"product":r.product,"batch_number":r.batch_number,"process_step":r.process_step,"event_date":r.event_date,"severity":r.severity,"description":r.description,"immediate_actions":r.immediate_actions,"root_causes":j(r.root_causes_json),"evidence_gaps":j(r.evidence_gaps_json),"capa":j(r.capa_json),"five_whys":j(r.five_whys_json),"status":r.status,"created_at":r.created_at.isoformat()}

@app.get("/api/investigations/full")
def list_investigations_full(db: Session=Depends(get_db)):
    return [_full(r) for r in db.query(Investigation).order_by(Investigation.created_at.desc()).limit(200).all()]

@app.get("/api/investigations/{inv_id}")
def get_investigation(inv_id: int, db: Session=Depends(get_db)):
    r=db.get(Investigation,inv_id)
    if not r: raise HTTPException(404,"Investigation not found")
    return _full(r)

@app.put("/api/investigations/{inv_id}")
def update_investigation(inv_id: int, payload: InvestigationIn, db: Session=Depends(get_db)):
    r=db.get(Investigation,inv_id)
    if not r: raise HTTPException(404,"Investigation not found")
    d=payload.model_dump()
    dup=db.query(Investigation).filter(Investigation.deviation_id==d["deviation_id"],Investigation.id!=inv_id).first()
    if dup: raise HTTPException(409,"Deviation ID already exists. Use a unique ID.")
    for k in ["deviation_id","title","product","batch_number","process_step","event_date","severity","description","immediate_actions","status"]: setattr(r,k,d[k])
    r.root_causes_json=json.dumps(d["root_causes"]); r.evidence_gaps_json=json.dumps(d["evidence_gaps"]); r.capa_json=json.dumps(d["capa"]); r.five_whys_json=json.dumps(d["five_whys"])
    db.commit(); db.refresh(r)
    return {"id":r.id,"deviation_id":r.deviation_id,"status":r.status,"message":"Investigation updated"}
