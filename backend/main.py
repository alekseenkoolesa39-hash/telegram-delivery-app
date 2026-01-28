from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from typing import Optional

from auth.telegram_auth import validate_telegram_data, get_or_create_user
from config import Config

app = FastAPI(title="LogiQuick Mini App API")

# CORS для Telegram
app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Модель для запроса от Telegram
class TelegramAuthRequest(BaseModel):
    init_data: str


@app.post("/api/auth/telegram")
async def telegram_auth(request: TelegramAuthRequest):
    """
    Аутентификация через Telegram Web App
    """
    # Валидируем данные от Telegram
    telegram_data = validate_telegram_data(request.init_data)

    if not telegram_data:
        raise HTTPException(status_code=401, detail="Invalid Telegram data")

    # Получаем или создаем пользователя
    user = await get_or_create_user(telegram_data)

    # Генерируем JWT токен для дальнейших запросов
    from auth.jwt_handler import create_access_token
    token = create_access_token(user['id'])

    return {
        "success": True,
        "token": token,
        "user": {
            "id": user['id'],
            "telegram_id": user['telegram_id'],
            "username": user['username'],
            "first_name": user['first_name'],
            "last_name": user['last_name'],
            "role": user['role']
        }
    }


@app.get("/api/config/telegram")
async def get_telegram_config():
    """
    Возвращаем конфигурацию для фронтенда
    """
    return {
        "bot_username": Config.BOT_USERNAME,
        "app_url": Config.TELEGRAM_APP_URL,
        "maps_providers": {
            "yandex": bool(Config.YANDEX_MAPS_API_KEY),
            "google": bool(Config.GOOGLE_MAPS_API_KEY),
            "2gis": bool(Config.TWO_GIS_API_KEY)
        }
    }