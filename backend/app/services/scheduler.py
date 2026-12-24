"""Background scheduler for notifications, credit expiry, and scheduled email campaigns.

Runs periodic loops:
- Notification cycles and credit expiry sweep every INTERVAL_SECONDS (default 30m)
- Email campaign scheduling check every 60 seconds
"""

import asyncio
import logging
import os

from app.database import AsyncSessionLocal
from app.routers.notifications import run_notification_cycle
from app.routers.credits import expire_old_credits
from app.services.email_service import process_scheduled_campaigns

logger = logging.getLogger("sgs.scheduler")

INTERVAL_SECONDS = int(os.getenv("NOTIFY_INTERVAL_MINUTES", "30")) * 60


async def _notification_loop() -> None:
    # Initial delay so app finishes booting
    await asyncio.sleep(20)
    while True:
        try:
            async with AsyncSessionLocal() as session:
                count = await run_notification_cycle(session)
                if count:
                    logger.info("Notification cycle generated %d items", count)
                expired = await expire_old_credits(current_user=None, db=session)
                logger.info("Credit expiry sweep completed")
        except Exception:
            logger.exception("Notification cycle failed")
        await asyncio.sleep(INTERVAL_SECONDS)


async def _campaign_loop() -> None:
    # Campaign dispatcher check every 60 seconds
    await asyncio.sleep(15)
    while True:
        try:
            await process_scheduled_campaigns()
        except Exception:
            logger.exception("Campaign scheduler check failed")
        await asyncio.sleep(60)


def start_scheduler() -> list:
    return [
        asyncio.ensure_future(_notification_loop()),
        asyncio.ensure_future(_campaign_loop()),
    ]
