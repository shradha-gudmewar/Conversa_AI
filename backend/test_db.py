
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from app.core.config import get_settings


async def test_connection():
    settings = get_settings()

    engine = create_async_engine(settings.database_url)

    try:
        async with engine.connect() as connection:
            result = await connection.execute(text("SELECT 1"))
            print("POSTGRES_CONNECTED")
            print("Database test result:", result.scalar())

    except Exception as error:
        print("CONNECTION_FAILED")
        print(type(error).__name__, str(error))

    finally:
        await engine.dispose()


asyncio.run(test_connection())
