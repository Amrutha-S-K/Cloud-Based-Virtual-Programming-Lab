
from google import genai
from flask import current_app


def generate_code_feedback(source_code, question_description, execution_status):
    """
    Generate AI feedback for a student's submitted code.
    """

    api_key = current_app.config.get("GEMINI_API_KEY", "")

    if not api_key:
        raise ValueError("Gemini API key is not configured")

    client = genai.Client(api_key=api_key)

    prompt = f"""
You are an AI programming tutor in a Virtual Programming Lab.

Analyse the student's Python code and provide beginner-friendly feedback.

Question:
{question_description}

Execution status:
{execution_status}

Student code:
{source_code}

Provide feedback using these sections:

1. Code Understanding
2. What Is Correct
3. Errors or Improvements
4. Suggestions for Better Code
5. Learning Tip

Important:
- Explain in simple language.
- Do not invent errors.
- If the code is correct, clearly say so.
- Do not execute the code.
- Focus on helping the student learn.
"""

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    feedback = response.text

    if not feedback:
        raise ValueError("Gemini returned an empty response")

    client.close()

    return feedback
