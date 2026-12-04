"""Real TCP client for the QGIS MCP Plugin socket server (localhost:9876).

Implements the exact 4-byte big-endian uint32 length-prefixed JSON wire protocol
defined in nkarasiak/qgis-mcp (`qgis_mcp_plugin/wire.py`).
Security: Bound to localhost by default; never exposed directly to browser clients.
"""

from __future__ import annotations

import json
import socket
import struct
from typing import Any

from app.config import settings

HEADER_STRUCT = struct.Struct(">I")


class QgisMCPError(RuntimeError):
    """Raised when QGIS MCP is unreachable or returns an error payload."""


class QgisMCPClient:
    """Synchronous length-prefixed TCP client for QGIS MCP."""

    def __init__(
        self,
        host: str | None = None,
        port: int | None = None,
        token: str | None = None,
        timeout: float = 15.0,
    ) -> None:
        self.host = host or settings.QGIS_MCP_HOST
        self.port = port or settings.QGIS_MCP_PORT
        self.token = token if token is not None else settings.QGIS_MCP_TOKEN
        self.timeout = timeout

    def send(self, cmd_type: str, params: dict[str, Any] | None = None, timeout: float | None = None) -> dict[str, Any]:
        """Send a command to QGIS MCP and return the parsed JSON response."""
        req: dict[str, Any] = {"type": cmd_type, "params": params or {}}
        if self.token:
            req["token"] = self.token

        payload = json.dumps(req).encode("utf-8")
        frame = HEADER_STRUCT.pack(len(payload)) + payload

        try:
            with socket.create_connection((self.host, self.port), timeout=timeout or self.timeout) as sock:
                sock.settimeout(timeout or self.timeout)
                sock.sendall(frame)
                hdr = self._recv_exact(sock, 4)
                length = HEADER_STRUCT.unpack(hdr)[0]
                if length > 64 * 1024 * 1024:
                    raise QgisMCPError(f"Response frame too large: {length} bytes")
                body = self._recv_exact(sock, length)
        except OSError as exc:
            raise QgisMCPError(f"Cannot connect to QGIS MCP at {self.host}:{self.port}: {exc}") from exc

        resp = json.loads(body.decode("utf-8"))
        if resp.get("status") == "error":
            raise QgisMCPError(resp.get("message", "Unknown QGIS MCP error"))
        return resp

    @staticmethod
    def _recv_exact(sock: socket.socket, n: int) -> bytes:
        buf = bytearray()
        while len(buf) < n:
            chunk = sock.recv(n - len(buf))
            if not chunk:
                raise QgisMCPError("QGIS MCP socket closed prematurely")
            buf.extend(chunk)
        return bytes(buf)

    def ping(self) -> dict[str, Any]:
        return self.send("ping")["result"]

    def get_qgis_info(self) -> dict[str, Any]:
        return self.send("get_qgis_info")["result"]

    def get_project_info(self) -> dict[str, Any]:
        return self.send("get_project_info")["result"]

    def get_layers(self, offset: int = 0, limit: int = 50) -> dict[str, Any]:
        return self.send("get_layers", {"offset": offset, "limit": limit})["result"]

    def execute_processing(self, algorithm: str, parameters: dict[str, Any]) -> dict[str, Any]:
        return self.send("execute_processing", {"algorithm": algorithm, "parameters": parameters}, timeout=120.0)["result"]

    def save_project(self, path: str) -> dict[str, Any]:
        return self.send("save_project", {"path": path})["result"]

    def list_connections(self) -> dict[str, Any]:
        return self.send("list_connections")["result"]

    def get_canvas_screenshot(self) -> dict[str, Any]:
        return self.send("get_canvas_screenshot")["result"]

    def list_processing_algorithms(self, provider: str | None = None, filter_text: str | None = None) -> dict[str, Any]:
        params: dict[str, Any] = {}
        if provider:
            params["provider"] = provider
        if filter_text:
            params["filter"] = filter_text
        return self.send("list_processing_algorithms", params)["result"]


qgis_client = QgisMCPClient()
