import asyncio
import io
import uuid
import httpx
from main import app


async def run_tests():
    uid = uuid.uuid4().hex[:6]
    email = f"test_{uid}@analitika.edu"
    username = f"TestOgrenci_{uid}"
    password = "password123"

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Static frontend index.html
        res = await client.get("/")
        assert res.status_code == 200, f"GET / failed: {res.status_code}"
        assert "Analitika" in res.text or '<div id="root">' in res.text

        # 2. Register & Login
        res = await client.post("/auth/register", json={
            "username": username,
            "email": email,
            "password": password,
            "university": "İTÜ",
            "fields_of_interest": "NLP, Veri Bilimi",
        })
        assert res.status_code == 200, f"Register failed: {res.text}"
        user_id = res.json()["id"]

        res = await client.post("/auth/login", data={"username": email, "password": password})
        assert res.status_code == 200, f"Login failed: {res.text}"
        token = res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Auth /me & Profile Update
        res = await client.get("/auth/me", headers=headers)
        assert res.status_code == 200 and res.json()["email"] == email

        res = await client.put("/auth/me", headers=headers, json={"bio": "Veri bilimi araştırmacısı", "github_handle": "testuser"})
        assert res.status_code == 200 and res.json()["bio"] == "Veri bilimi araştırmacısı"

        # 4. Upload CSV & verify real EDA stats
        csv_bytes = b"yas,maas,sehir\n22,45000,Istanbul\n25,,Ankara\n30,65000,Izmir\n28,55000,Istanbul\n"
        res = await client.post(
            "/upload",
            headers=headers,
            files={"file": ("maaslar.csv", io.BytesIO(csv_bytes), "text/csv")},
        )
        assert res.status_code == 200, f"Upload failed: {res.text}"
        upload_data = res.json()
        file_url = upload_data["file_url"]
        assert upload_data["eda_stats"]["row_count"] == 4
        assert upload_data["eda_stats"]["column_count"] == 3

        # 5. Path traversal protection check
        res = await client.get("/preview/..%2Fmain.py")
        assert res.status_code in (400, 404), f"Traversal not blocked: {res.status_code}"

        # 6. CSV Preview & Download
        file_id = file_url.split("uploads/")[1]
        res = await client.get(f"/preview/{file_id}")
        assert res.status_code == 200 and res.json()["headers"] == ["yas", "maas", "sehir"]
        res = await client.get(f"/uploads/{file_id}")
        assert res.status_code == 200

        # 7. Create Project with CSV -> auto EDA
        res = await client.post("/feed", headers=headers, json={
            "title": f"Maaş Analizi {uid}",
            "description": "CSV ile otomatik EDA testi",
            "github_url": "https://github.com/example/repo",
            "category": "Veri Seti",
            "tags": "EDA, Python, CSV",
            "file_url": file_url,
        })
        assert res.status_code == 200, f"Create project failed: {res.text}"
        proj = res.json()
        proj_id = proj["id"]
        assert proj["eda_stats"]["row_count"] == 4

        # 8. Edit Project
        res = await client.put(f"/feed/{proj_id}", headers=headers, json={"title": f"Maaş Analizi Güncel {uid}"})
        assert res.status_code == 200 and "Güncel" in res.json()["title"]

        # 9. Like toggle
        res = await client.post(f"/feed/{proj_id}/like", headers=headers)
        assert res.status_code == 200 and res.json() == {"liked": True, "likes_count": 1}

        # 10. Comments
        res = await client.post(f"/feed/{proj_id}/comments", headers=headers, json={"content": "Harika analiz!"})
        assert res.status_code == 200
        comment_id = res.json()["id"]
        res = await client.get(f"/feed/{proj_id}/comments")
        assert res.status_code == 200 and len(res.json()) == 1
        res = await client.delete(f"/comments/{comment_id}", headers=headers)
        assert res.status_code == 200

        # 11. Datasets
        res = await client.post("/datasets", headers=headers, json={
            "name": f"Maaş Veri Seti {uid}",
            "description": "Test veri seti",
            "category": "Finans",
            "file_url": file_url,
        })
        assert res.status_code == 200 and res.json()["eda_stats"]["row_count"] == 4
        ds_id = res.json()["id"]
        assert (await client.delete(f"/datasets/{ds_id}", headers=headers)).status_code == 200

        # 12. Teams & Chat Groups
        res = await client.post("/teams", headers=headers, json={
            "title": "Test Takımı",
            "competition": "Kaggle",
            "description": "PyTorch bilen arıyoruz",
            "needed_roles": "PyTorch",
        })
        assert res.status_code == 200
        team_id = res.json()["id"]
        assert (await client.delete(f"/teams/{team_id}", headers=headers)).status_code == 200

        groups = (await client.get("/groups")).json()
        assert len(groups) >= 1
        gid = groups[0]["id"]
        res = await client.post(f"/groups/{gid}/messages", headers=headers, json={"content": "Merhaba ekip!"})
        assert res.status_code == 200

        # 13. Events, Trends & User Profile
        assert len((await client.get("/events")).json()) >= 1
        assert len((await client.get("/trends")).json()) >= 1
        prof = (await client.get(f"/users/{user_id}", headers=headers)).json()
        assert prof["projects_count"] >= 1 and prof["total_likes_received"] >= 1

        # 14. Cleanup test project
        assert (await client.delete(f"/feed/{proj_id}", headers=headers)).status_code == 200
        print("ALL 14 E2E TESTS PASSED!")


if __name__ == "__main__":
    asyncio.run(run_tests())
