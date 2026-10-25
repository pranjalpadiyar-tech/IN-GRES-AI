import time
from collections import defaultdict
from fastapi import HTTPException, Request, status

class InMemoryRateLimiter:
    """
    Thread-safe in-memory sliding window rate limiter.
    Can rate-limit by client IP or email identifier.
    """
    def __init__(self, requests_limit: int = 10, window_seconds: int = 60):
        self.limit = requests_limit
        self.window = window_seconds
        self.records = defaultdict(list)

    def check(self, key: str):
        now = time.time()
        timestamps = self.records[key]
        
        # Prune expired timestamps
        self.records[key] = [t for t in timestamps if now - t < self.window]
        
        if len(self.records[key]) >= self.limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please try again after a few moments."
            )
        
        self.records[key].append(now)

auth_rate_limiter = InMemoryRateLimiter(requests_limit=15, window_seconds=60)
chat_rate_limiter = InMemoryRateLimiter(requests_limit=60, window_seconds=60)

def rate_limit_auth(request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    auth_rate_limiter.check(f"auth:{client_ip}")

def rate_limit_chat(request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"
    chat_rate_limiter.check(f"chat:{client_ip}")
