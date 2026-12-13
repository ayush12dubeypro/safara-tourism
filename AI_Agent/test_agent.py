import unittest
from fastapi.testclient import TestClient

from main import app


class TestSafaraLangGraphReActAgent(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_health(self):
        res = self.client.get("/api/agent/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["ok"])
        self.assertEqual(body["framework"], "fastapi+langgraph")
        self.assertTrue(body["voice_sos_fast_path"])

    def test_urgent_voice_sos_fast_path(self):
        for phrase in ("help", "help help please", "bachao"):
            res = self.client.post("/api/agent/chat", json={"message": phrase, "senior_mode": True})
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertTrue(body["sos_triggered"])
            self.assertEqual(body["engine"], "langgraph-safety-fast-path")
            self.assertEqual(body["trace"][0]["action"], "safety_fast_path")

    def test_reads_and_updates_user_trip_plan(self):
        trip_context = {
            "plan": {
                "destination": "Goa",
                "startDate": "2026-12-14",
                "endDate": "2026-12-16",
                "travellers": 2,
                "mode": "balanced",
            },
            "budget": 40000,
            "days": [{"day": 1, "activities": [{"title": "Morning landmark"}]}],
            "expenses": [{"amount": 1500}],
        }
        read_res = self.client.post(
            "/api/agent/chat",
            json={"message": "What is my current trip plan and budget?", "trip_context": trip_context},
        )
        self.assertEqual(read_res.status_code, 200)
        self.assertEqual(read_res.json()["trace"][0]["action"], "read_my_plan")
        self.assertIn("Goa", read_res.json()["reply"])
        self.assertIn("40,000", read_res.json()["reply"])

        update_res = self.client.post(
            "/api/agent/chat",
            json={"message": "Switch my trip mode to safety", "trip_context": trip_context},
        )
        self.assertEqual(update_res.status_code, 200)
        self.assertEqual(update_res.json()["trace"][0]["action"], "update_trip_mode")
        self.assertEqual(update_res.json()["plan_update"], {"mode": "safety"})


if __name__ == "__main__":
    unittest.main()
