from app import create_app


def make_client():
    app = create_app({
        "TESTING": True,
        "SECRET_KEY": "test-only-key",
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
    })

    return app.test_client()


def test_health():
    response = make_client().get("/api/health")

    assert response.status_code == 200

    assert response.get_json() == {
        "status": "ok",
        "service": "cvpl-backend"
    }


def test_unknown_route_returns_json():
    response = make_client().get("/api/missing")

    assert response.status_code == 404

    assert response.get_json() == {
        "error": "Not found"
    }