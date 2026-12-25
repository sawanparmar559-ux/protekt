import logging
import os

from google import genai
from google.genai import types

logger = logging.getLogger(__name__)


def summarize_reviews(reviews):
    text = "\n".join(r.comment for r in reviews if r.comment)
    if not text:
        return "No written reviews yet."

    try:
        client = genai.Client(
            http_options=types.HttpOptions(timeout=60000)  # milliseconds
        )
        response = client.models.generate_content(
            model=os.getenv("GEMINI_MODEL"),
            contents=(
                "Summarize these product reviews in 2-3 lines of English. "
                "Use only what the reviews say.\n\n" + text
            ),
        )
        return response.text
    except Exception:
        logger.exception("Review summary failed")
        return "Summary is unavailable right now."