import json, os, re
from typing import TypedDict, Any
from langgraph.graph import StateGraph, END

class RCAState(TypedDict, total=False):
    source_text: str
    method: str
    result: dict[str, Any]
    ai_mode: str

SYSTEM = """You are an assistant supporting a pharmaceutical API manufacturer's quality investigation. Analyze only facts in the supplied incident narrative. Never invent measurements, batch history, people, dates, or proof. Separate observed facts from hypotheses. Root causes are suggestions, not conclusions. Recommend QA review and evidence-based confirmation. Return valid JSON only with keys: deviation_id, title, product, batch_number, process_step, event_date, severity, description, immediate_actions, five_whys (array of strings), root_causes (array of objects with cause, category, rationale, evidence_status), evidence_gaps (array of strings), capa (array of objects with type, action, rationale, owner, due_days, effectiveness_check). Severity must be Critical, Major, or Minor. If absent use empty string or state unknown in description. CAPA should be proposed, not approved."""

def fallback(text: str, method: str) -> dict:
    lower = text.lower()
    severity = "Major" if any(x in lower for x in ["out of specification", "oos", "contamination", "failed assay"]) else "Medium"
    # Conservative keyword extraction; never treats a hypothesis as proven.
    patterns = {
      "deviation_id": r"(?:deviation|incident)\s*(?:id|no\.?|#)?\s*[:\-]?\s*([A-Z0-9\-/]+)",
      "batch_number": r"batch\s*(?:no\.?|number|#)?\s*[:\-]?\s*([A-Z0-9\-/]+)",
      "product": r"(?:product|api)\s*[:\-]?\s*([A-Za-z0-9 _-]{2,50})"
    }
    found={k:(re.search(v,text,re.I).group(1).strip() if re.search(v,text,re.I) else "") for k,v in patterns.items()}
    return {**found,"title":"API manufacturing quality deviation investigation","process_step":"","event_date":"","severity":severity,
      "description":text[:2500],"immediate_actions":"Confirm batch status and maintain QA-approved hold/quarantine where required; preserve records and samples. Verify actual actions in the batch record.",
      "five_whys":["What was observed? Record the confirmed event.","What process condition immediately preceded it? Verify against batch records.","Which equipment, material, method, or personnel factors may be relevant? Gather evidence.","What system control may have failed? Confirm through records and interviews.","What systemic cause is supported by objective evidence? Do not conclude until verified."],
      "root_causes":[{"cause":"Potential process-parameter excursion or execution issue","category":"Method / Process","rationale":"A possibility to investigate; the narrative alone does not establish causality.","evidence_status":"Unverified hypothesis"}],
      "evidence_gaps":["Approved batch manufacturing record and executed entries","Actual critical process parameter trends and alarm/event logs","Equipment calibration, maintenance and qualification status","Raw-material / solvent lot CoAs and dispensing records","Relevant in-process and QC chromatograms / test results","Operator training and contemporaneous interview records","Assessment of other potentially affected batches"],
      "capa":[{"type":"Corrective","action":"Complete a documented, QA-led investigation and determine batch impact before disposition.","rationale":"Ensures immediate containment and evidence-based assessment.","owner":"Quality Assurance","due_days":5,"effectiveness_check":"QA verifies investigation completeness and documented batch-impact rationale."},{"type":"Preventive","action":"If a systemic cause is confirmed, update the relevant SOP, control, maintenance or training measure through change control.","rationale":"Prevents recurrence only after the cause is established.","owner":"QA / Process Owner","due_days":30,"effectiveness_check":"Trend the next 3 applicable batches or a QA-defined period for recurrence."}],"_ai_mode":"Rule-based demo fallback"}

def call_groq(text: str, method: str) -> dict:
    from groq import Groq
    client=Groq(api_key=os.environ["GROQ_API_KEY"])
    model=os.getenv("GROQ_MODEL","llama-3.3-70b-versatile")
    response=client.chat.completions.create(model=model,temperature=0.1,response_format={"type":"json_object"},messages=[{"role":"system","content":SYSTEM+f" Use {method} as the investigation structure."},{"role":"user","content":text}])
    data=json.loads(response.choices[0].message.content)
    data["_ai_mode"]=f"Groq · {model}"
    return data

def extract_node(state: RCAState):
    if os.getenv("GROQ_API_KEY"):
        try: return {"result":call_groq(state["source_text"],state.get("method","5 Whys")),"ai_mode":"Groq LLM"}
        except Exception as exc:
            data=fallback(state["source_text"],state.get("method","5 Whys")); data["_warning"]=f"Groq request failed; used demo fallback ({type(exc).__name__})."
            return {"result":data,"ai_mode":"Fallback"}
    return {"result":fallback(state["source_text"],state.get("method","5 Whys")),"ai_mode":"Fallback"}

graph=StateGraph(RCAState)
graph.add_node("analyze_incident",extract_node)
graph.set_entry_point("analyze_incident")
graph.add_edge("analyze_incident",END)
rca_app=graph.compile()

def run_rca(text: str, method: str):
    result=rca_app.invoke({"source_text":text,"method":method})
    return result["result"]
