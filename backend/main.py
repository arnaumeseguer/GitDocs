import json
import logging
from collections.abc import Iterator
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Path
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

import github
from config import GITHUB_TOKEN
from context import read_repository
from github import GitHubError
from prompt import Settings, build_prompt
from strategies import STRATEGIES

logger = logging.getLogger("uvicorn.error")
app = FastAPI(title="GitDocs API")

OWNER_PATTERN = r"^[A-Za-z0-9_-]+$"
# At least one character that is not a dot, so "." and ".." are rejected.
REPO_PATTERN = r"^\.*[A-Za-z0-9_-][A-Za-z0-9._-]*$"


class GenerateRequest(BaseModel):
    owner: str = Field(pattern=OWNER_PATTERN, max_length=100)
    repo: str = Field(pattern=REPO_PATTERN, max_length=100)
    model: Literal["groq", "gemini"] = "groq"
    fallback: bool = False
    settings: Settings = Settings()


@app.get("/github/repo/{owner}/{repo}")
def preview_repository(
    owner: Annotated[str, Path(pattern=OWNER_PATTERN, max_length=100)],
    repo: Annotated[str, Path(pattern=REPO_PATTERN, max_length=100)],
):
    """Data shown when a URL is pasted, before generating anything."""
    try:
        return github.get_repository(owner, repo)
    except GitHubError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.code) from exc


@app.post("/api/generate/stream")
def generate(request: GenerateRequest):
    """Generate the README, reporting each step as a server-sent event."""
    events = (f"data: {json.dumps(event)}\n\n" for event in _generation_events(request))
    return StreamingResponse(
        events,
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def _generation_events(request: GenerateRequest) -> Iterator[dict]:
    try:
        repository = github.get_repository(request.owner, request.repo)
    except GitHubError as exc:
        yield {"type": "error", "code": exc.code}
        return

    languages = github.get_languages(repository["full_name"])
    files, excerpts = read_repository(repository)
    prompt = build_prompt(
        repository,
        languages,
        files,
        excerpts,
        request.settings,
    )

    models = _models_to_try(request.model, request.fallback)
    for name in models:
        yield {"type": "trying", "model": name}
        try:
            readme = STRATEGIES[name].generate(prompt)
        except Exception as exc:  # Any failure counts: a quota, a timeout, an empty answer...
            logger.warning("%s failed: %s", name, exc)
            continue
        yield {
            "type": "done",
            "readme": readme,
            "model": name,
            "repository": repository,
            "languages": languages,
        }
        return

    scope = "all_models" if request.fallback else "model"
    yield {"type": "error", "code": f"{scope}_{'unavailable' if models else 'not_configured'}"}


def _models_to_try(chosen: str, fallback: bool) -> list[str]:
    """The chosen AI and, only if the visitor allows it, the others in order."""
    models = [chosen]
    if fallback:
        models += [name for name in STRATEGIES if name != chosen]
    return [name for name in models if STRATEGIES[name].is_configured]


@app.get("/health")
def health():
    configured = {name: strategy.is_configured for name, strategy in STRATEGIES.items()}
    return {"status": "ok", "github_token": bool(GITHUB_TOKEN), **configured}
