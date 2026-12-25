import json
import logging
from collections.abc import Iterator
from typing import Annotated, Literal
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Path, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

import generations
import github
from config import GITHUB_TOKEN, ON_VERCEL
from context import read_repository
from github import GitHubError
from prompt import Settings, build_prompt
from strategies import STRATEGIES

logger = logging.getLogger("uvicorn.error")
app = FastAPI(title="GitDocs API")

OWNER_PATTERN = r"^[A-Za-z0-9_-]+$"
# At least one character that is not a dot, so "." and ".." are rejected.
REPO_PATTERN = r"^\.*[A-Za-z0-9_-][A-Za-z0-9._-]*$"


def get_visitor(request: Request) -> str:
    # Only Vercel's header can be trusted: anywhere else, visitors could write their own.
    forwarded = request.headers.get("x-forwarded-for", "") if ON_VERCEL else ""
    client = request.client.host if request.client else ""
    return generations.visitor_id(forwarded.split(",")[0].strip() or client)


Visitor = Annotated[str, Depends(get_visitor)]


class GenerateRequest(BaseModel):
    # Chosen by the browser, so that it can ask for the README if the connection drops.
    id: UUID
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


@app.get("/api/usage")
def get_usage(visitor: Visitor):
    """How many READMEs the visitor can still generate today."""
    return generations.get_usage(visitor)


@app.get("/api/generations/{generation_id}")
def find_generation(generation_id: UUID):
    """Recover a README whose connection dropped before it arrived."""
    return generations.find(generation_id)


@app.post("/api/generate/stream")
def generate(request: GenerateRequest, visitor: Visitor):
    """Generate the README, reporting each step as a server-sent event."""
    events = (f"data: {json.dumps(event)}\n\n" for event in _generation_events(request, visitor))
    return StreamingResponse(
        events,
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def _generation_events(request: GenerateRequest, visitor: str) -> Iterator[dict]:
    scope = "all_models" if request.fallback else "model"
    models = _models_to_try(request.model, request.fallback)
    if not models:
        yield {"type": "error", "code": f"{scope}_not_configured"}
        return

    try:
        repository = github.get_repository(request.owner, request.repo)
    except GitHubError as exc:
        yield {"type": "error", "code": exc.code}
        return

    languages = github.get_languages(repository["full_name"])
    files, excerpts, current_readme = read_repository(repository)
    prompt = build_prompt(
        repository, languages, files, excerpts, current_readme, request.settings
    )

    # Each `yield` is a point where a lost connection stops this function. There is none
    # between the AI's answer and saving it, so a README already paid for is never lost.
    for position, name in enumerate(models):
        yield {"type": "trying", "model": name}
        if position == 0 and not generations.start(request.id, visitor):
            yield {"type": "error", "code": "daily_limit"}
            return
        try:
            readme = STRATEGIES[name].generate(prompt)
        except Exception as exc:  # Any failure counts: a quota, a timeout, an empty answer...
            logger.warning("%s failed: %s", name, exc)
            continue
        result = {
            "readme": readme,
            "model": name,
            "repository": repository,
            "languages": languages,
        }
        generations.finish(request.id, result)
        yield {"type": "done", **result}
        return

    generations.cancel(request.id)
    yield {"type": "error", "code": f"{scope}_unavailable"}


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
