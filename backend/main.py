import os
import io
import sqlite3
import json
import hashlib
import time
import re
from typing import Optional
from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from docx import Document
import httpx
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="MatchLens API — Abu Dhabi (JSearch Edition)", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

RAPIDAPI_KEY = os.getenv("RAPIDAPI_KEY", "").strip()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
CACHE_TTL_SECONDS = int(os.getenv("CACHE_HOURS", "24")) * 3600

# ---------------------------------------------------------------------------
# Lightweight SQLite Database (Job Cache + Saved Jobs)
# ---------------------------------------------------------------------------
conn = sqlite3.connect("matchlens.db", check_same_thread=False)
conn.row_factory = sqlite3.Row
conn.execute("""
    CREATE TABLE IF NOT EXISTS job_cache (
        query_key TEXT PRIMARY KEY,
        data TEXT,
        created_at REAL
    )
""")
conn.execute("""
    CREATE TABLE IF NOT EXISTS saved_jobs (
        id TEXT PRIMARY KEY,
        job_json TEXT,
        saved_at REAL
    )
""")
conn.commit()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def is_configured(key: str) -> bool:
    return bool(key and "PASTE_" not in key)


def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(file_bytes))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if lower.endswith(".docx"):
        doc = Document(io.BytesIO(file_bytes))
        return "\n".join(p.text for p in doc.paragraphs)
    return file_bytes.decode("utf-8", errors="ignore")


def compute_match(skills: list[str], job: dict) -> dict:
    """Fast keyword match scorer between candidate skills and job posting."""
    if not skills:
        return {"score": 0, "matched_skills": [], "missing_skills": []}

    haystack = f"{job.get('title', '')} {job.get('description', '')}".lower()
    matched, missing = [], []
    for skill in skills:
        s = skill.strip()
        if not s:
            continue
        pattern = r"\b" + re.escape(s.lower()) + r"\b"
        if re.search(pattern, haystack) or s.lower() in haystack:
            matched.append(s)
        else:
            missing.append(s)

    score = min(100, max(0, round((len(matched) / max(len(skills), 1)) * 100)))
    return {
        "score": score,
        "matched_skills": matched,
        "missing_skills": missing[:8],
    }


def dedupe_jobs(jobs: list[dict]) -> list[dict]:
    """Removes duplicate postings returned across multiple aggregators by JSearch."""
    seen = set()
    unique = []
    for j in jobs:
        sig = f"{(j.get('title') or '').strip().lower()}|{(j.get('company') or '').strip().lower()}"
        if sig not in seen:
            seen.add(sig)
            unique.append(j)
    return unique


async def call_gemini_json(prompt: str) -> dict:
    if not is_configured(GEMINI_API_KEY):
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is missing in .env")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    async with httpx.AsyncClient(timeout=25) as client:
        res = await client.post(
            url,
            headers={"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"},
            json={"contents": [{"parts": [{"text": prompt}]}]},
        )
        if res.status_code != 200:
            raise HTTPException(status_code=res.status_code, detail=f"Gemini error: {res.text}")
        raw = res.json()["candidates"][0]["content"]["parts"][0]["text"]

    clean = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    return json.loads(clean)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    cached_count = conn.execute("SELECT COUNT(*) FROM job_cache").fetchone()[0]
    saved_count = conn.execute("SELECT COUNT(*) FROM saved_jobs").fetchone()[0]
    return {
        "status": "ok",
        "provider": "jsearch",
        "region": "Abu Dhabi & UAE (country=ae)",
        "jsearch_configured": is_configured(RAPIDAPI_KEY),
        "gemini_configured": is_configured(GEMINI_API_KEY),
        "gemini_model": GEMINI_MODEL,
        "cached_queries": cached_count,
        "saved_jobs": saved_count,
    }


@app.post("/api/parse-resume")
async def parse_resume(file: UploadFile = File(...)):
    content = await file.read()
    text = extract_text_from_file(content, file.filename or "resume.txt")
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from uploaded file.")

    prompt = (
        "You are a universal resume parser covering ALL industries (Sales, Receptionist, "
        "HR, Hospitality, Culinary, Healthcare, Finance, Admin, Retail, Operations, IT, etc.). "
        "Return ONLY valid JSON with these exact keys:\n"
        '{"name": "candidate name or empty string", '
        '"industry": "primary industry", '
        '"experience_summary": "1 concise sentence", '
        '"skills": [12 to 20 concise hard and soft skills], '
        '"suggested_roles": [3 best-fit job titles for Abu Dhabi market]}\n\n'
        f"Resume:\n{text[:6000]}"
    )
    parsed = await call_gemini_json(prompt)
    return {"raw_text": text[:2000], **parsed}


class ParseTextRequest(BaseModel):
    text: str


@app.post("/api/parse-resume-text")
async def parse_resume_text(req: ParseTextRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Resume text is empty.")

    prompt = (
        "You are a universal resume parser covering ALL industries. "
        "Return ONLY valid JSON with these exact keys:\n"
        '{"name": "candidate name or empty string", '
        '"industry": "primary industry", '
        '"experience_summary": "1 concise sentence", '
        '"skills": [12 to 20 concise hard and soft skills], '
        '"suggested_roles": [3 best-fit job titles]}\n\n'
        f"Resume:\n{req.text[:6000]}"
    )
    parsed = await call_gemini_json(prompt)
    return {"raw_text": req.text[:2000], **parsed}


@app.get("/api/jobs")
async def search_jobs(
    query: str = Query(..., min_length=2),
    location: str = Query("Abu Dhabi"),
    date_posted: str = Query("week", description="all | today | 3days | week | month"),
    employment_type: Optional[str] = Query(None, description="FULLTIME | PARTTIME | CONTRACTOR | INTERN"),
    remote_only: bool = Query(False),
    skills: Optional[str] = Query(None, description="Comma-separated skills for match scoring"),
    refresh: bool = Query(False),
):
    if not is_configured(RAPIDAPI_KEY):
        raise HTTPException(status_code=500, detail="RAPIDAPI_KEY is missing in .env")

    cache_sig = f"{query}|{location}|{date_posted}|{employment_type or ''}|{remote_only}".lower()
    cache_key = hashlib.md5(cache_sig.encode()).hexdigest()

    jobs = None
    source_used = "cache"

    if not refresh:
        row = conn.execute(
            "SELECT data, created_at FROM job_cache WHERE query_key = ?", (cache_key,)
        ).fetchone()
        if row and (time.time() - row["created_at"]) < CACHE_TTL_SECONDS:
            jobs = json.loads(row["data"])

    if jobs is None:
        url = "https://jsearch.p.rapidapi.com/search-v2"
        headers = {
            "X-RapidAPI-Key": RAPIDAPI_KEY,
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
        }
        params = {
            "query": f"{query} in {location}",
            "country": "ae",            # Restricts results to UAE
            "date_posted": date_posted,
            "num_pages": "1",           # 1 page = up to 10 results = 1 credit
        }
        if remote_only:
            params["remote_jobs_only"] = "true"
        if employment_type:
            params["employment_types"] = employment_type

        async with httpx.AsyncClient(timeout=25) as client:
            res = await client.get(url, headers=headers, params=params)
            if res.status_code != 200:
                raise HTTPException(status_code=res.status_code, detail=f"JSearch error: {res.text}")
        
        payload = res.json()
        raw_data = payload.get("data", [])
        if isinstance(raw_data, dict):
            data = (
                raw_data.get("jobs")
                or raw_data.get("results")
                or raw_data.get("listings")
                or []
            )
            if not isinstance(data, list) or not data:
                return {"raw_jsearch_v2_response": payload}
        else:
            data = raw_data

        normalized = []
        for j in data:
            if not isinstance(j, dict):
                continue
            min_s, max_s = j.get("job_min_salary"), j.get("job_max_salary")
            curr = j.get("job_salary_currency") or "AED"
            salary = f"{curr} {min_s} - {max_s}".strip() if (min_s or max_s) else "Not disclosed"

            normalized.append({
                "id": j.get("job_id"),
                "title": j.get("job_title") or "Untitled Role",
                "company": j.get("employer_name") or "Employer",
                "location": j.get("job_city") or location,
                "platform": j.get("job_publisher") or "Web",
                "employment_type": j.get("job_employment_type") or "FULLTIME",
                "is_remote": bool(j.get("job_is_remote")),
                "apply_link": j.get("job_apply_link") or "",
                "description": (j.get("job_description") or "")[:900],
                "posted": (j.get("job_posted_at_datetime_utc") or "")[:10],
                "salary": salary,
            })

        jobs = dedupe_jobs(normalized)
        source_used = "jsearch"
        conn.execute(
            "INSERT OR REPLACE INTO job_cache (query_key, data, created_at) VALUES (?, ?, ?)",
            (cache_key, json.dumps(jobs), time.time()),
        )
        conn.commit()

    if skills:
        skill_list = [s.strip() for s in skills.split(",") if s.strip()]
        enriched = [{**j, **compute_match(skill_list, j)} for j in jobs]
        enriched.sort(key=lambda x: x["score"], reverse=True)
        jobs = enriched

    return {
        "query": query,
        "location": location,
        "source": source_used,
        "count": len(jobs),
        "jobs": jobs,
    }


class TailorRequest(BaseModel):
    skills: list[str]
    job_title: str
    job_description: str


@app.post("/api/tailor-tips")
async def tailor_tips(req: TailorRequest):
    prompt = (
        f"Candidate skills: {', '.join(req.skills[:20])}\n"
        f"Target job: {req.job_title}\n"
        f"Job description: {req.job_description[:1200]}\n\n"
        "Return ONLY valid JSON with:\n"
        '{"tips": [3 short, practical resume-tailoring tips for this exact role]}'
    )
    return await call_gemini_json(prompt)


@app.get("/api/saved")
def list_saved_jobs():
    rows = conn.execute("SELECT job_json FROM saved_jobs ORDER BY saved_at DESC").fetchall()
    return [json.loads(r["job_json"]) for r in rows]


@app.post("/api/saved")
def save_job(job: dict):
    job_id = str(job.get("id") or "")
    if not job_id:
        raise HTTPException(status_code=400, detail="Job must include an 'id' field.")
    conn.execute(
        "INSERT OR REPLACE INTO saved_jobs (id, job_json, saved_at) VALUES (?, ?, ?)",
        (job_id, json.dumps(job), time.time()),
    )
    conn.commit()
    return {"saved": True, "id": job_id}


@app.delete("/api/saved/{job_id}")
def delete_saved_job(job_id: str):
    conn.execute("DELETE FROM saved_jobs WHERE id = ?", (job_id,))
    conn.commit()
    return {"deleted": True, "id": job_id}


@app.delete("/api/cache")
def clear_cache():
    conn.execute("DELETE FROM job_cache")
    conn.commit()
    return {"cleared": True}