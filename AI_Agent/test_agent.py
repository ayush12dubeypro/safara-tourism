import unittest
from unittest.mock import AsyncMock, patch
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
        self.assertIn("open-meteo-weather", body["live_tools"])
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

    def test_live_internet_tools_routing(self):
        with patch(
            "main.fetch_json",
            new=AsyncMock(return_value={"current": {"temperature_2m": 29.5, "relative_humidity_2m": 72, "wind_speed_10m": 12.0, "precipitation": 0}}),
        ):
            weather_res = self.client.post("/api/agent/chat", json={"message": "What is the weather in Goa?"})
            self.assertEqual(weather_res.status_code, 200)
            self.assertEqual(weather_res.json()["trace"][0]["action"], "get_live_weather")
            self.assertIn("29.5°C", weather_res.json()["reply"])

        with patch(
            "main.fetch_json",
            new=AsyncMock(return_value={"title": "Jaipur", "extract": "Jaipur is the capital of Rajasthan."}),
        ):
            wiki_res = self.client.post("/api/agent/chat", json={"message": "Tell me about Jaipur"})
            self.assertEqual(wiki_res.status_code, 200)
            self.assertEqual(wiki_res.json()["trace"][0]["action"], "get_destination_wiki")
            self.assertIn("Jaipur", wiki_res.json()["reply"])

    def test_marine_drive_nearby_places_and_stations(self):
        mock_nearby = {
            "ok": True,
            "center": {"name": "Marine Drive, Mumbai"},
            "famousPlaces": [{"name": "Gateway of India", "distanceKm": 2.4, "travelEstimate": "8 min drive/transit"}],
            "nearbyStations": [{"name": "Churchgate", "distanceKm": 0.9}],
        }
        with patch("main.fetch_json", new=AsyncMock(return_value=mock_nearby)):
            res = self.client.post(
                "/api/agent/chat",
                json={"message": "I am near Marine Drive Mumbai, find famous places and stations with distance"},
            )
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertEqual(body["trace"][0]["action"], "find_nearby_places")
            self.assertIn("Gateway of India", body["reply"])
            self.assertIn("Churchgate", body["reply"])
            self.assertIn("0.9 km", body["reply"])

    def test_tourism_only_search_guard_and_partner_compare(self):
        non_tourism = self.client.post(
            "/api/agent/chat",
            json={"message": "Google search Python sorting algorithm"},
        )
        self.assertEqual(non_tourism.status_code, 200)
        self.assertEqual(non_tourism.json()["trace"][0]["action"], "tourism_search")
        self.assertIn("tourism", non_tourism.json()["reply"].lower())

        with patch(
            "main.fetch_json",
            new=AsyncMock(return_value={"ok": True, "comparisons": [{"name": "MakeMyTrip Hotels", "estimatedInr": 2450, "isCheapest": True}]}),
        ):
            cmp_res = self.client.post(
                "/api/agent/chat",
                json={"message": "Compare cheapest hotels in Goa on MakeMyTrip"},
            )
            self.assertEqual(cmp_res.status_code, 200)
            self.assertEqual(cmp_res.json()["trace"][0]["action"], "compare_partners")
            self.assertIn("MakeMyTrip Hotels", cmp_res.json()["reply"])


if __name__ == "__main__":
    unittest.main()
