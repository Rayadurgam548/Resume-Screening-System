import re
import math
from typing import List, Dict

def preprocess_text(text: str) -> List[str]:
    """Lowercase, remove special characters, and tokenize."""
    text = text.lower()
    text = re.sub(r'[^\w\s]', ' ', text)
    return text.split()

def calculate_similarity(resume_text: str, job_description: str) -> float:
    """
    Computes a baseline match score between resume and job description using pure-Python TF-IDF + Cosine Similarity.
    Avoids native build tool requirements (scikit-learn Meson build errors).
    """
    if not resume_text or not job_description:
        return 0.0

    resume_tokens = preprocess_text(resume_text)
    jd_tokens = preprocess_text(job_description)

    if not resume_tokens or not jd_tokens:
        return 0.0

    # Build vocabulary
    vocabulary = set(resume_tokens + jd_tokens)

    # Document frequency of terms (Total docs = 2)
    df = {}
    for word in vocabulary:
        count = 0
        if word in resume_tokens:
            count += 1
        if word in jd_tokens:
            count += 1
        df[word] = count

    # Compute IDF values
    idf = {}
    for word, count in df.items():
        idf[word] = math.log(2.0 / count) + 1.0

    # Term Frequency generator helper
    def get_tf_vector(tokens: List[str]) -> Dict[str, float]:
        tf = {}
        for token in tokens:
            tf[token] = tf.get(token, 0) + 1
        length = len(tokens)
        for token in tf:
            tf[token] = tf[token] / length
        return tf

    tf_jd = get_tf_vector(jd_tokens)
    tf_resume = get_tf_vector(resume_tokens)

    # Calculate TF-IDF weights
    tfidf_jd = {word: tf_jd.get(word, 0.0) * idf[word] for word in vocabulary}
    tfidf_resume = {word: tf_resume.get(word, 0.0) * idf[word] for word in vocabulary}

    # Cosine Similarity Calculation
    dot_product = sum(tfidf_jd[word] * tfidf_resume[word] for word in vocabulary)
    norm_jd = math.sqrt(sum(val ** 2 for val in tfidf_jd.values()))
    norm_resume = math.sqrt(sum(val ** 2 for val in tfidf_resume.values()))

    if norm_jd == 0.0 or norm_resume == 0.0:
        return 0.0

    score = (dot_product / (norm_jd * norm_resume)) * 100.0
    return round(score, 2)
