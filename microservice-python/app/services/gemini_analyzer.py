import json
import logging
from pydantic import BaseModel, Field
from typing import List
import google.generativeai as genai
from app.core.config import settings

logger = logging.getLogger(__name__)

# Pydantic Schemas for Gemini Structured JSON Output
class SWOTAnalysis(BaseModel):
    strengths: List[str] = Field(description="Key strengths matching the job requirements.")
    weaknesses: List[str] = Field(description="Weaknesses, gaps, or areas lacking depth.")
    opportunities: List[str] = Field(description="Areas where the candidate can grow or make an impact.")
    threats: List[str] = Field(description="Potential risks, red flags, or lack of critical credentials.")

class SemanticScreeningResult(BaseModel):
    match_justification: str = Field(description="Detailed narrative explaining the fit.")
    swot: SWOTAnalysis = Field(description="Strengths, Weaknesses, Opportunities, Threats analysis matrix.")
    missing_skills: List[str] = Field(description="Exact technical skills or tools mentioned in JD but missing in resume.")
    suggested_role_level: str = Field(description="Suggested seniority level (Junior, Mid, Senior, Lead).")
    recommendation_status: str = Field(description="Recommended action: Shortlist, Interview, or Reject.")

def analyze_resume_gemini(resume_text: str, job_description: str) -> dict:
    """
    Leverages Google Gemini API to perform deep semantic SWOT analysis and skill gap analysis.
    Returns a validated dictionary matching the SemanticScreeningResult structure.
    """
    if not settings.GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY not configured. Returning fallback mock semantic evaluation.")
        return get_fallback_result(resume_text, job_description)

    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel('gemini-1.5-flash')

        prompt = f"""
You are an expert technical recruiter. Analyze the Candidate's Resume against the Job Description.
Provide a complete SWOT analysis, list exact missing technical skills, suggest the seniority level, and make a recruitment recommendation.

Job Description:
\"\"\"{job_description}\"\"\"

Candidate Resume:
\"\"\"{resume_text}\"\"\"
"""

        # Call Gemini requesting structured JSON output conforming to the Pydantic model
        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
                response_schema=SemanticScreeningResult
            )
        )

        result_json = json.loads(response.text)
        return result_json

    except Exception as e:
        logger.error(f"Gemini API analysis failed: {str(e)}")
        # Provide a safe fallback response so the pipeline doesn't break entirely
        return get_fallback_result(resume_text, job_description, error=str(e))


def get_fallback_result(resume_text: str, job_description: str, error: str = None) -> dict:
    """Generates a structured fallback schema in case API call fails or API Key is missing."""
    return {
        "match_justification": f"Baseline fallback match. Analysis encountered a configuration or API error: {error or 'No API Key configured'}.",
        "swot": {
            "strengths": ["Parsed resume text successfully extracted."],
            "weaknesses": ["Deep AI SWOT details unavailable due to service fallback."],
            "opportunities": ["Review resume manually to assess technical fit."],
            "threats": ["API key setup verified or system logs must be reviewed."]
        },
        "missing_skills": [],
        "suggested_role_level": "Undetermined",
        "recommendation_status": "Review"
    }
