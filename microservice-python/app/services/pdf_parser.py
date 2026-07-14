import asyncio
from concurrent.futures import ThreadPoolExecutor
import io
import PyPDF2
import pdfplumber

# Executor for CPU-bound PDF text extraction tasks
thread_pool = ThreadPoolExecutor(max_workers=4)

def _extract_text_sync(file_bytes: bytes) -> str:
    """Synchronous CPU-heavy extraction using PyPDF2 with a fallback to pdfplumber."""
    extracted_text = ""
    try:
        # First attempt: PyPDF2 (Fast, lightweight)
        pdf_file = io.BytesIO(file_bytes)
        reader = PyPDF2.PdfReader(pdf_file)
        pages_text = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                pages_text.append(text)
        extracted_text = "\n".join(pages_text).strip()
    except Exception as e:
        # Failover or log warning
        pass

    # If PyPDF2 failed or got empty text, fall back to pdfplumber (highly accurate)
    if not extracted_text:
        try:
            pdf_file = io.BytesIO(file_bytes)
            with pdfplumber.open(pdf_file) as pdf:
                pages_text = []
                for page in pdf.pages:
                    text = page.extract_text()
                    if text:
                        pages_text.append(text)
                extracted_text = "\n".join(pages_text).strip()
        except Exception as e:
            raise RuntimeError(f"Failed to parse PDF document: {str(e)}")

    if not extracted_text:
        raise ValueError("PDF contains no readable text or is scanned/encrypted without OCR.")

    return extracted_text

async def extract_text_async(file_bytes: bytes) -> str:
    """Runs the CPU-heavy extraction in a background thread to prevent event loop blocking."""
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(thread_pool, _extract_text_sync, file_bytes)
