"""Sitemap em um pedido só e nenhuma oferta de lista fixa no coletor."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import main
from database import Base, get_db
from models import ProductModel
from scraper_worker import discover_scrapers


@pytest.fixture
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    factory = sessionmaker(bind=engine)

    def override():
        session = factory()
        try:
            yield session
        finally:
            session.close()

    main.app.dependency_overrides[get_db] = override
    db = factory()
    for product_id, url, available in (
        ("ok1", "https://loja.example/p1", 1),
        ("ok2", "https://loja.example/p2", 1),
        ("busca", "https://www.amazon.com.br/s?k=tv", 1),
        ("fora", "https://loja.example/p3", 0),
        ("amz_iphone15_128", "https://loja.example/p4", 0),
    ):
        db.add(ProductModel(
            id=product_id, title=product_id, price=10.0, url=url, affiliate_url=url, image_url="https://i/x.jpg",
            source="Loja", category="geral", is_available=available, discount_percent=0.0,
        ))
    db.commit()
    db.close()
    yield TestClient(main.app)
    main.app.dependency_overrides.pop(get_db, None)


def test_sitemap_ids_list_exactly_what_the_listing_shows(client):
    sitemap = client.get("/api/sitemap-ids").json()
    listing = client.get("/api/deals?limit=100").json()

    assert sorted(row["id"] for row in sitemap) == sorted(deal["id"] for deal in listing) == ["ok1", "ok2"]
    assert set(sitemap[0]) == {"id", "last_updated"} and sitemap[0]["last_updated"]


def test_product_from_the_old_hardcoded_list_has_no_page(client):
    assert client.get("/api/deals/amz_iphone15_128").status_code == 404
    assert client.get("/api/deals/ok1").status_code == 200
    assert client.get("/api/deals/fora").status_code == 200  # item real que saiu de estoque mantém a página


def test_worker_never_publishes_a_hardcoded_product_list():
    assert "sample_deals.py" not in {scraper["module"] for scraper in discover_scrapers()}
