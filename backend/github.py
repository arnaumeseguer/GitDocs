"""Everything GitDocs reads from the GitHub API."""

import base64

import requests

from config import GITHUB_TOKEN

API_URL = "https://api.github.com"
HEADERS = {"Accept": "application/vnd.github+json"}
if GITHUB_TOKEN:
    HEADERS["Authorization"] = f"Bearer {GITHUB_TOKEN}"


class GitHubError(Exception):
    """`code` is what the frontend translates into a message."""

    def __init__(self, code: str, status: int):
        super().__init__(code)
        self.code = code
        self.status = status


def _get(path: str):
    try:
        response = requests.get(f"{API_URL}{path}", headers=HEADERS, timeout=10)
    except requests.RequestException as exc:
        raise GitHubError("github_unavailable", 502) from exc
    if response.status_code == 404:
        raise GitHubError("repository_not_found", 404)
    if response.status_code in (403, 429):
        raise GitHubError("github_rate_limit", 429)
    if not response.ok:
        raise GitHubError("github_unavailable", 502)
    return response.json()


def _get_optional(path: str, default):
    """For extra details: the README can still be written without them."""
    try:
        return _get(path)
    except GitHubError:
        return default


def get_repository(owner: str, repo: str) -> dict:
    data = _get(f"/repos/{owner}/{repo}")
    if data["private"]:
        # GITHUB_TOKEN may see private repositories, but visitors must not.
        raise GitHubError("repository_not_found", 404)
    return {
        "full_name": data["full_name"],
        "description": data["description"],
        "language": data["language"],
        "stars": data["stargazers_count"],
        "forks": data["forks_count"],
        # GitHub's "watchers_count" repeats the stars; this is the real one.
        "watchers": data["subscribers_count"],
        "issues": data["open_issues_count"],
        "topics": data.get("topics", []),
        "license": (data["license"] or {}).get("name"),
        "created_at": data["created_at"][:10],
        "updated_at": data["updated_at"][:10],
    }


def get_languages(full_name: str) -> dict[str, int]:
    return _get_optional(f"/repos/{full_name}/languages", {})


def get_root_files(full_name: str) -> list[str]:
    contents = _get_optional(f"/repos/{full_name}/contents", [])
    return [item["name"] for item in contents]


def get_readme(full_name: str) -> str:
    data = _get_optional(f"/repos/{full_name}/readme", {})
    return base64.b64decode(data.get("content", "")).decode("utf-8", errors="replace")
