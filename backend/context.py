"""Chooses what the AI reads of a repository, within the size it can accept."""

from pathlib import PurePosixPath

import github

MAX_TREE_CHARS = 2500
MAX_README_CHARS = 2500
MAX_FILE_CHARS = 1300
MAX_TOTAL_CHARS = 7000

# They say how the project is installed and run.
MANIFESTS = {
    "package.json",
    "pubspec.yaml",
    "pyproject.toml",
    "requirements.txt",
    "pom.xml",
    "build.gradle",
    "build.gradle.kts",
    "Cargo.toml",
    "go.mod",
    "composer.json",
    "Gemfile",
    "Dockerfile",
    "docker-compose.yml",
    "compose.yaml",
    "Makefile",
}
# They usually show what the project does.
ENTRY_POINTS = {"main", "app", "index", "server", "cli", "program", "application"}
CODE_EXTENSIONS = set(
    ".py .js .jsx .ts .tsx .dart .java .kt .go .rs .rb .php .cs .c .cpp .swift .vue .html .sh".split()
)
IGNORED_FOLDERS = {"node_modules", "vendor", "dist", "build", "target", "test", "tests"}


def read_repository(repository: dict) -> tuple[str, str]:
    """Return the list of files and the text of the most useful ones."""
    paths = [path for path in github.get_files(repository) if not _is_ignored(path)]
    paths.sort(key=lambda path: (path.count("/"), path))

    excerpts = []
    remaining = MAX_TOTAL_CHARS
    for path, limit in _files_to_read(paths):
        text = github.get_file(repository, path)[: min(limit, remaining)].strip()
        if text:
            excerpts.append(f"--- {path} ---\n{text}")
            remaining -= len(text)
        if remaining <= 0:
            break
    return _file_list(paths), "\n\n".join(excerpts)


def _files_to_read(paths: list[str]) -> list[tuple[str, int]]:
    """README first, then up to three manifests and three entry points."""
    readmes = [path for path in paths if path.lower() in ("readme.md", "readme.rst", "readme")]
    manifests = [path for path in paths if PurePosixPath(path).name in MANIFESTS]
    entry_points = [path for path in paths if _is_entry_point(PurePosixPath(path))]
    return [(path, MAX_README_CHARS) for path in readmes[:1]] + [
        (path, MAX_FILE_CHARS) for path in manifests[:3] + entry_points[:3]
    ]


def _is_entry_point(path: PurePosixPath) -> bool:
    return path.stem.lower() in ENTRY_POINTS and path.suffix in CODE_EXTENSIONS


def _is_ignored(path: str) -> bool:
    return not IGNORED_FOLDERS.isdisjoint(PurePosixPath(path).parts[:-1])


def _file_list(paths: list[str]) -> str:
    text = "\n".join(paths)
    if len(text) <= MAX_TREE_CHARS:
        return text
    shown = text[:MAX_TREE_CHARS].rsplit("\n", 1)[0]
    return f"{shown}\n(and more files not listed here)"
