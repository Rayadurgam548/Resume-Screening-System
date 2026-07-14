import os
import re
import json
import math
import urllib.request
import io
from http.server import BaseHTTPRequestHandler, HTTPServer
import PyPDF2

PORT = 8000
HOST = "127.0.0.1"

# Load environment variables manually
if os.path.exists(".env"):
    with open(".env", "r") as f:
        for line in f:
            if "=" in line and not line.strip().startswith("#"):
                key, val = line.strip().split("=", 1)
                os.environ[key] = val

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# Pure Python TF-IDF and Cosine Similarity
def preprocess_text(text: str) -> list:
    text = text.lower()
    text = re.sub(r'[^\w\s]', ' ', text)
    return text.split()

def calculate_similarity(resume_text: str, job_description: str) -> float:
    if not resume_text or not job_description:
        return 0.0
    resume_tokens = preprocess_text(resume_text)
    jd_tokens = preprocess_text(job_description)
    if not resume_tokens or not jd_tokens:
        return 0.0
    vocabulary = set(resume_tokens + jd_tokens)
    df = {}
    for word in vocabulary:
        count = 0
        if word in resume_tokens:
            count += 1
        if word in jd_tokens:
            count += 1
        df[word] = count
    idf = {}
    for word, count in df.items():
        idf[word] = math.log(2.0 / count) + 1.0

    def get_tf_vector(tokens: list) -> dict:
        tf = {}
        for token in tokens:
            tf[token] = tf.get(token, 0) + 1
        length = len(tokens)
        for token in tf:
            tf[token] = tf[token] / length
        return tf

    tf_jd = get_tf_vector(jd_tokens)
    tf_resume = get_tf_vector(resume_tokens)
    tfidf_jd = {word: tf_jd.get(word, 0.0) * idf[word] for word in vocabulary}
    tfidf_resume = {word: tf_resume.get(word, 0.0) * idf[word] for word in vocabulary}
    dot_product = sum(tfidf_jd[word] * tfidf_resume[word] for word in vocabulary)
    norm_jd = math.sqrt(sum(val ** 2 for val in tfidf_jd.values()))
    norm_resume = math.sqrt(sum(val ** 2 for val in tfidf_resume.values()))
    if norm_jd == 0.0 or norm_resume == 0.0:
        return 0.0
    return round((dot_product / (norm_jd * norm_resume)) * 100.0, 2)

# PDF parsing
def extract_text_from_pdf(file_bytes: bytes) -> str:
    try:
        pdf_file = io.BytesIO(file_bytes)
        reader = PyPDF2.PdfReader(pdf_file)
        pages_text = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                pages_text.append(text)
        return "\n".join(pages_text).strip()
    except Exception as e:
        raise RuntimeError(f"Failed parsing PDF bytes: {str(e)}")

# Direct Gemini REST API caller (Pure Python)
def analyze_resume_gemini(resume_text: str, job_description: str) -> dict:
    if not GEMINI_API_KEY:
        return {
            "match_justification": "Mock Match. Configure GEMINI_API_KEY in microservice-python/.env.",
            "swot": {
                "strengths": ["Extracted text matches key baseline qualifications."],
                "weaknesses": ["Deep AI SWOT details unavailable due to empty API Key."],
                "opportunities": ["Schedule candidate for manual recruiter verification."],
                "threats": ["No API key present."]
            },
            "missing_skills": [],
            "suggested_role_level": "Undetermined",
            "recommendation_status": "Review"
        }

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
    prompt = f"""
You are an expert technical recruiter. Analyze the Candidate's Resume against the Job Description.
Provide a complete SWOT analysis, list exact missing technical skills, suggest the seniority level, and make a recruitment recommendation.

Return your response strictly as a JSON object matching this schema:
{{
  "match_justification": "Detailed narrative justification string",
  "swot": {{
    "strengths": ["strength1", "strength2"],
    "weaknesses": ["weakness1", "weakness2"],
    "opportunities": ["opportunity1"],
    "threats": ["threat1"]
  }},
  "missing_skills": ["skill1", "skill2"],
  "suggested_role_level": "Junior | Mid | Senior | Lead",
  "recommendation_status": "Shortlist | Interview | Reject | Review"
}}

Job Description:
{job_description}

Candidate Resume:
{resume_text}
"""
    headers = {"Content-Type": "application/json"}
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json"
        }
    }

    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")
        with urllib.request.urlopen(req) as res:
            response_data = json.loads(res.read().decode("utf-8"))
            text_response = response_data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text_response.strip())
    except Exception as e:
        return {
            "match_justification": f"Gemini direct API call failed: {str(e)}",
            "swot": {"strengths": [], "weaknesses": ["API error"], "opportunities": [], "threats": []},
            "missing_skills": [],
            "suggested_role_level": "Undetermined",
            "recommendation_status": "Review"
        }

# Pure Python HTTP Server Handler
class PipelineHTTPHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps({"status": "healthy", "service": "python-pure-worker"}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path in ("/analyze-pipeline", "/parse-resume"):
            content_type = self.headers.get("Content-Type", "")
            if not content_type.startswith("multipart/form-data"):
                self.send_response(400)
                self.end_headers()
                return

            content_length = int(self.headers.get("Content-Length", 0))
            body_bytes = self.rfile.read(content_length)

            boundary = content_type.split("boundary=")[1].encode("utf-8")
            parts = body_bytes.split(b"--" + boundary)

            file_bytes = b""
            job_description = ""
            filename = "document.pdf"

            for part in parts:
                if b'name="file"' in part or b'name="resume"' in part:
                    headers_part, data_part = part.split(b"\r\n\r\n", 1)
                    if data_part.endswith(b"\r\n"):
                        data_part = data_part[:-2]
                    file_bytes = data_part
                    fn_match = re.search(rb'filename="([^"]+)"', headers_part)
                    if fn_match:
                        filename = fn_match.group(1).decode("utf-8")
                elif b'name="job_description"' in part:
                    headers_part, data_part = part.split(b"\r\n\r\n", 1)
                    if data_part.endswith(b"\r\n"):
                        data_part = data_part[:-2]
                    job_description = data_part.decode("utf-8")

            if not file_bytes:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"error": "No PDF file found in request"}).encode("utf-8"))
                return

            try:
                # 1. Parse PDF
                extracted_text = extract_text_from_pdf(file_bytes)

                # If the endpoint is just parsing text, return early
                if self.path == "/parse-resume":
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.end_headers()
                    self.wfile.write(json.dumps({"filename": filename, "extracted_text": extracted_text}).encode("utf-8"))
                    return

                # 2. Similarity Metric
                baseline_score = calculate_similarity(extracted_text, job_description)
                # 3. Gemini evaluation
                semantic_report = analyze_resume_gemini(extracted_text, job_description)

                response_payload = {
                    "success": True,
                    "filename": filename,
                    "extracted_text": extracted_text,
                    "scores": {
                        "baseline_similarity": baseline_score,
                    },
                    "semantic_report": semantic_report
                }

                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps(response_payload).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.send_header("Content-Type", "application/json")
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

def run_server():
    server_address = (HOST, PORT)
    httpd = HTTPServer(server_address, PipelineHTTPHandler)
    print(f"Python Pure Worker Executing on http://{HOST}:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()

if __name__ == "__main__":
    run_server()
