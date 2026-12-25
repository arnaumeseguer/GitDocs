"""Every README requested: the daily limit and the copy to recover if the connection drops.

A README in progress takes up one of the visitor's daily uses for a few minutes. If it
finishes, the use is spent. If it fails or is interrupted, the use comes back by itself.
"""

import hashlib
import hmac
import ipaddress
import logging
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from threading import Lock
from uuid import UUID

import psycopg
from psycopg.types.json import Jsonb

from config import DAILY_LIMIT, DATABASE_URL

logger = logging.getLogger("uvicorn.error")

# Longer than the slowest generation: two AIs with 60 seconds each.
MAX_DURATION = timedelta(minutes=3)
KEEP_RESULTS = timedelta(days=1)

CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS generations (
    id uuid PRIMARY KEY,
    visitor text NOT NULL,
    created_at timestamptz NOT NULL,
    result jsonb
)
"""
# Two requests from the same visitor wait for each other, so both can't take the last use.
LOCK_VISITOR = "SELECT pg_advisory_xact_lock(hashtextextended(%(visitor)s, 0))"
DELETE_OLD = "DELETE FROM generations WHERE created_at < %(expired)s"
COUNT_USED = """
SELECT count(*) FROM generations
WHERE visitor = %(visitor)s AND created_at >= %(today)s
AND (result IS NOT NULL OR created_at > %(in_progress)s)
"""
INSERT = """
INSERT INTO generations (id, visitor, created_at) VALUES (%(id)s, %(visitor)s, %(now)s)
ON CONFLICT DO NOTHING RETURNING id
"""


@dataclass
class _Generation:
    visitor: str
    created_at: datetime
    result: dict | None = None


# Used when there is no database or it doesn't answer. It empties on every restart.
_memory: dict[UUID, _Generation] = {}
_memory_lock = Lock()

_table_ready = False


def visitor_id(ip: str) -> str:
    """Identify a visitor without storing their IP address."""
    try:
        if ipaddress.ip_address(ip).version == 6:
            # One home connection has millions of IPv6 addresses: count them as one.
            ip = str(ipaddress.ip_network(f"{ip}/64", strict=False))
    except ValueError:
        pass
    return hmac.new(DATABASE_URL.encode(), ip.encode(), hashlib.sha256).hexdigest()


def start(generation_id: UUID, visitor: str) -> bool:
    """Take up one use. Returns False if the visitor has none left today."""
    now = datetime.now(UTC)
    try:
        with _connect() as connection:
            connection.execute(LOCK_VISITOR, {"visitor": visitor})
            connection.execute(DELETE_OLD, {"expired": now - KEEP_RESULTS})
            if _count_used(connection, visitor, now) >= DAILY_LIMIT:
                return False
            values = {"id": generation_id, "visitor": visitor, "now": now}
            return connection.execute(INSERT, values).fetchone() is not None
    except psycopg.Error as exc:
        _warn(exc)
    with _memory_lock:
        if _count_used_in_memory(visitor, now) >= DAILY_LIMIT or generation_id in _memory:
            return False
        _memory[generation_id] = _Generation(visitor, now)
        return True


def finish(generation_id: UUID, result: dict) -> None:
    """Keep the README, in case the visitor is no longer connected to receive it."""
    if generation_id in _memory:
        _memory[generation_id].result = result
        return
    try:
        with _connect() as connection:
            connection.execute(
                "UPDATE generations SET result = %s WHERE id = %s", (Jsonb(result), generation_id)
            )
    except psycopg.Error as exc:
        _warn(exc)


def cancel(generation_id: UUID) -> None:
    """Give the use back, because no README could be generated."""
    if _memory.pop(generation_id, None):
        return
    try:
        with _connect() as connection:
            connection.execute("DELETE FROM generations WHERE id = %s", (generation_id,))
    except psycopg.Error as exc:
        _warn(exc)


def find(generation_id: UUID) -> dict:
    """The state of a generation, with the README if it is already finished."""
    created_at, result = None, None
    if generation := _memory.get(generation_id):
        created_at, result = generation.created_at, generation.result
    else:
        try:
            with _connect() as connection:
                query = "SELECT created_at, result FROM generations WHERE id = %s"
                row = connection.execute(query, (generation_id,)).fetchone()
                created_at, result = row or (None, None)
        except psycopg.Error as exc:
            _warn(exc)
    if result:
        return {"status": "done", **result}
    in_progress = created_at is not None and created_at > datetime.now(UTC) - MAX_DURATION
    return {"status": "in_progress" if in_progress else "missing"}


def get_usage(visitor: str) -> dict[str, int]:
    now = datetime.now(UTC)
    try:
        with _connect() as connection:
            used = _count_used(connection, visitor, now)
    except psycopg.Error as exc:
        _warn(exc)
        used = _count_used_in_memory(visitor, now)
    return {"limit": DAILY_LIMIT, "remaining": max(0, DAILY_LIMIT - used)}


def _count_used(connection: psycopg.Connection, visitor: str, now: datetime) -> int:
    values = {"visitor": visitor, "today": _midnight(now), "in_progress": now - MAX_DURATION}
    return connection.execute(COUNT_USED, values).fetchone()[0]


def _count_used_in_memory(visitor: str, now: datetime) -> int:
    return sum(
        generation.visitor == visitor
        and generation.created_at >= _midnight(now)
        and (generation.result is not None or generation.created_at > now - MAX_DURATION)
        for generation in _memory.values()
    )


def _midnight(now: datetime) -> datetime:
    return now.replace(hour=0, minute=0, second=0, microsecond=0)


def _connect() -> psycopg.Connection:
    if not DATABASE_URL:
        raise psycopg.OperationalError("DATABASE_URL is not set")
    # Neon's pooled connections don't keep prepared statements.
    connection = psycopg.connect(DATABASE_URL, connect_timeout=5, prepare_threshold=None)
    _create_table(connection)
    return connection


def _create_table(connection: psycopg.Connection) -> None:
    """Create the table the first time this process connects."""
    global _table_ready
    if _table_ready:
        return
    # PostgreSQL fails if two connections create the same table at once: take turns.
    connection.execute("SELECT pg_advisory_xact_lock(1)")
    connection.execute(CREATE_TABLE)
    connection.commit()
    _table_ready = True


def _warn(exc: psycopg.Error) -> None:
    logger.warning("The database is not available: %s", exc)
