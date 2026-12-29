"""Wall of Honor reservations: captcha, privacy and double booking (no database)."""
import os
import sys
import unittest
from contextlib import asynccontextmanager
from pathlib import Path
from unittest.mock import AsyncMock, patch

os.environ.setdefault("JWT_SECRET", "local-tests-only-not-a-production-secret-12345")
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from fastapi.testclient import TestClient
from app import app, _create_captcha_token

client = TestClient(app)


def data(**extra):
    return {"spot_id": 1, "donor_name": "Test Name", "email": "test@gmail.com",
            "captcha_answer": "8", "captcha_token": _create_captcha_token(8), **extra}


class WallTest(unittest.TestCase):
    def setUp(self):
        self.conn = AsyncMock()
        self.conn.fetchrow.return_value = {"id": 1, "status": "available", "category": "gold"}
        self.conn.fetchval.return_value = 1

        class Pool:
            @asynccontextmanager
            async def acquire(_):
                yield self.conn
        for p in (patch('app.get_pool', AsyncMock(return_value=Pool())),
                  patch('app.send_email', return_value=(True, None))):
            self.send = p.start()
            self.addCleanup(p.stop)

    def test_reserve(self):
        self.assertEqual(client.post('/wall/reserve', json=data()).status_code, 200)
        self.send.assert_called_once()

    def test_captcha_required(self):
        for bad in ({"captcha_token": None}, {"captcha_answer": None}, {"captcha_answer": "9"}, {"captcha_token": "x"}):
            self.assertEqual(client.post('/wall/reserve', json=data(**bad)).status_code, 400)
        self.conn.fetchval.assert_not_called()
        self.send.assert_not_called()

    def test_invalid_text(self):
        for bad in ({"donor_name": "  "}, {"donor_name": "x" * 201}, {"donor_message": "x" * 501}):
            self.assertEqual(client.post('/wall/reserve', json=data(**bad)).status_code, 422)
        self.send.assert_not_called()

    def test_lost_race_is_a_conflict(self):
        self.conn.fetchval.return_value = None
        self.assertEqual(client.post('/wall/reserve', json=data()).status_code, 409)
        self.send.assert_not_called()


if __name__ == '__main__':
    unittest.main()
