"""Standard workflow role errors."""

from __future__ import annotations


RETRYABLE = {"provider_timeout", "provider_unavailable", "invalid_output"}
NON_RETRYABLE = {"budget_exceeded", "cancelled"}


class RoleError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message

    @property
    def retryable(self) -> bool:
        return self.code in RETRYABLE
