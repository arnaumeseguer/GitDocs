import json
import logging
from collections.abc import Iterator
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException, Path
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

import github
from config import GITHUB_TOKEN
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

    full_name = repository["full_name"]
    languages = github.get_languages(full_name)
    prompt = build_prompt(
        repository,
        languages,
        github.get_root_files(full_name),
        github.get_readme(full_name),
        request.settings,
    )

    order = [request.model, *(name for name in STRATEGIES if name != request.model)]
    configured = [name for name in order if STRATEGIES[name].is_configured]
    for name in configured:
        yield {"type": "trying", "model": name}
        try:
            readme = STRATEGIES[name].generate(prompt)
        except Exception as exc:  # Whatever fails in one AI, the next one gets its chance.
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

    yield {"type": "error", "code": "ai_unavailable" if configured else "ai_not_configured"}


@app.get("/health")
def health():
    configured = {name: strategy.is_configured for name, strategy in STRATEGIES.items()}
    return {"status": "ok", "github_token": bool(GITHUB_TOKEN), **configured}
