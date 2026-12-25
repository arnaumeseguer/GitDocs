"""Strategy pattern: every AI offers the same `generate(prompt)` method."""

import re
from abc import ABC, abstractmethod

from google import genai
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY


class ReadmeStrategy(ABC):
    def __init__(self, api_key: str):
        self._api_key = api_key

    @property
    def is_configured(self) -> bool:
        return bool(self._api_key)

    def generate(self, prompt: str) -> str:
        readme = _remove_outer_fence(self._ask(prompt))
        if not readme:
            raise RuntimeError("The AI returned an empty answer")
        return readme

    @abstractmethod
    def _ask(self, prompt: str) -> str:
        """Send the prompt to the AI and return its answer."""


class GroqStrategy(ReadmeStrategy):
    MODEL = "openai/gpt-oss-120b"
    # The free plan allows 8,000 tokens a minute, counting prompt and answer.
    MAX_ANSWER_TOKENS = 5000

    def _ask(self, prompt: str) -> str:
        completion = Groq(api_key=self._api_key, timeout=60, max_retries=0).chat.completions.create(
            model=self.MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=self.MAX_ANSWER_TOKENS,
            reasoning_effort="low",
        )
        choice = completion.choices[0]
        if choice.finish_reason == "length":
            raise RuntimeError("The answer was cut because it was too long")
        return choice.message.content or ""


class GeminiStrategy(ReadmeStrategy):
    MODEL = "gemini-3.5-flash-lite"

    def _ask(self, prompt: str) -> str:
        with genai.Client(api_key=self._api_key, http_options={"timeout": 60_000}) as client:
            response = client.models.generate_content(model=self.MODEL, contents=prompt)
        return response.text or ""


def _remove_outer_fence(text: str) -> str:
    """Some answers arrive wrapped in a ```markdown block."""
    text = text.strip()
    match = re.fullmatch(r"```(?:markdown|md)\s*\n(.*)\n```", text, re.DOTALL)
    return match.group(1).strip() if match else text


# The order in which they are tried when the visitor allows using another AI.
STRATEGIES: dict[str, ReadmeStrategy] = {
    "groq": GroqStrategy(GROQ_API_KEY),
    "gemini": GeminiStrategy(GEMINI_API_KEY),
}
