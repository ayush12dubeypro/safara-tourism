import unittest
from fastapi.testclient import TestClient

from main import app


class TestSafaraReActAgent(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health(self):
        res = self.client.get("/api/agent/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["ok"])
        self.assertEqual(body["framework"], "fastapi")
        self.assertTrue(body["voice_sos_fast_path"])

    def test_urgent_voice_sos_fast_path(self):
        for phrase in ("help", "help help please", "bachao"):
            res = self.client.post("/api/agent/chat", json={"message": phrase, "senior_mode": True})
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertTrue(body["sos_triggered"])
            self.assertEqual(body["engine"], "safety-fast-path")
            self.assertEqual(body["trace"][0]["action"], "safety_fast_path")

    def test_senior_plan_react_trace(self):
        res = self.client.post(
            "/api/agent/chat",
            json={"message": "Plan a relaxed trip to Goa", "senior_mode": True},
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertFalse(body["sos_triggered"])
        self.assertEqual(body["trace"][0]["action"], "senior_plan_guidance")
        self.assertIn("Goa", body["reply"])


if __name__ == "__main__":
    unittest.main()
