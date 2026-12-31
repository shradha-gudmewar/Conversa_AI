from typing import Any


class AppException(Exception):
    def __init__(
        self,
        message: str,
        code: str = "app_error",
        status_code: int = 400,
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or []


class NotFoundError(AppException):
    def __init__(self, message: str = "Resource not found", code: str = "not_found") -> None:
        super().__init__(message=message, code=code, status_code=404)


class UnauthorizedError(AppException):
    def __init__(self, message: str = "Authentication required", code: str = "unauthorized") -> None:
        super().__init__(message=message, code=code, status_code=401)


class ForbiddenError(AppException):
    def __init__(self, message: str = "Access denied", code: str = "forbidden") -> None:
        super().__init__(message=message, code=code, status_code=403)


class ConflictError(AppException):
    def __init__(self, message: str = "Resource already exists", code: str = "conflict") -> None:
        super().__init__(message=message, code=code, status_code=409)
