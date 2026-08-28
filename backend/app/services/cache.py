import json
import logging
from typing import Optional
import redis.asyncio as redis
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger("pos.cache")

_redis_client: Optional[redis.Redis] = None


async def get_redis() -> redis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis_client


async def cache_get(key: str) -> Optional[dict]:
    """Get value from cache. Returns None on miss."""
    r = await get_redis()
    try:
        value = await r.get(key)
        if value:
            logger.info(f"CACHE HIT: {key}")
            return json.loads(value)
        logger.info(f"CACHE MISS: {key}")
        return None
    except Exception as e:
        logger.error(f"Redis GET error: {e}")
        return None


async def cache_set(key: str, value: dict, ttl: int = None):
    """Set value in cache with TTL."""
    r = await get_redis()
    ttl = ttl or settings.CACHE_TTL_SECONDS
    try:
        await r.setex(key, ttl, json.dumps(value, default=str))
        logger.info(f"CACHE SET: {key} (TTL={ttl}s)")
    except Exception as e:
        logger.error(f"Redis SET error: {e}")


async def cache_invalidate(pattern: str):
    """Invalidate all cache keys matching pattern."""
    r = await get_redis()
    try:
        keys = []
        async for key in r.scan_iter(match=pattern):
            keys.append(key)
        if keys:
            await r.delete(*keys)
            logger.info(f"CACHE INVALIDATED: {pattern} ({len(keys)} keys)")
    except Exception as e:
        logger.error(f"Redis INVALIDATE error: {e}")


async def invalidate_outlet_cache(outlet_id: int):
    """Invalidate all cache entries for a specific outlet."""
    await cache_invalidate(f"products:outlet:{outlet_id}*")
    await cache_invalidate(f"stock:outlet:{outlet_id}*")
    await cache_invalidate(f"report:*")


async def close_redis():
    global _redis_client
    if _redis_client:
        await _redis_client.close()
        _redis_client = None
