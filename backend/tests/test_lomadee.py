from datetime import datetime, timedelta, timezone

import pytest

import lomadee_client as lc

BRAND_ID = "83245e45-1d3b-41d3-ad55-a718bae7792b"

BRAND = {
    "id": BRAND_ID,
    "name": "Manclub",
    "segment": "roupas",
    "commission": {"value": 7.2, "transfer": "cpa"},
    "network": {"active": True, "isPublic": True},
    "channels": [{"name": "Que Promo", "shortUrls": ["https://lmdee.link/abc"]}],
}


def make_product(**overrides):
    product = {
        "id": "prod-1",
        "organizationId": BRAND_ID,
        "name": "Cueca das Joias MANCLUB",
        "url": "https://manclub.com.br/cueca/p",
        "available": True,
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "images": [{"url": "https://img.example.com/cueca.png"}],
        "options": [{"available": True, "pricing": [{"price": 59, "listPrice": 99}]}],
    }
    product.update(overrides)
    return product


def test_build_raw_listing_maps_fields():
    raw = lc.build_raw_listing(make_product(), BRAND)

    assert raw["title"] == "Cueca das Joias MANCLUB"
    assert raw["price"] == 59.0
    assert raw["list_price"] == 99.0
    assert raw["source"] == "Manclub"
    assert raw["url"] == "https://manclub.com.br/cueca/p"
    assert raw["image_url"] == "https://img.example.com/cueca.png"
    assert raw["id"].startswith(lc.PRODUCT_ID_PREFIX)


def test_listing_id_is_stable_and_short():
    first = lc.build_raw_listing(make_product(), BRAND)["id"]
    second = lc.build_raw_listing(make_product(), BRAND)["id"]

    assert first == second
    assert len(first) == len(lc.PRODUCT_ID_PREFIX) + 12


@pytest.mark.parametrize(
    "overrides",
    [
        {"available": False},
        {"images": []},
        {"url": "http://insecure.example.com/p"},
        {"options": [{"available": True, "pricing": [{"price": 5, "listPrice": 10}]}]},
        {"options": [{"available": True, "pricing": [{"price": 99, "listPrice": 99}]}]},
        {"options": [{"available": True, "pricing": [{"price": 95, "listPrice": 100}]}]},
        {"options": [{"available": True, "pricing": [{"price": 20, "listPrice": 100}]}]},
        {"options": []},
    ],
)
def test_build_raw_listing_rejects_unusable_products(overrides):
    assert lc.build_raw_listing(make_product(**overrides), BRAND) is None


def test_build_raw_listing_rejects_inactive_brand():
    inactive = {**BRAND, "network": {"active": False}}

    assert lc.build_raw_listing(make_product(), inactive) is None


def test_build_raw_listing_rejects_brands_without_an_approved_channel():
    blocked = {
        **BRAND,
        "channels": [
            {"name": "Que Promo", "shortUrls": [], "message": "This channel is not allowed by the organization."}
        ],
    }
    no_channel = {**BRAND, "channels": []}

    assert lc.build_raw_listing(make_product(), blocked) is None
    assert lc.build_raw_listing(make_product(), no_channel) is None


def iso_days_ago(days):
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat().replace("+00:00", "Z")


def test_build_raw_listing_rejects_stale_feed_data():
    """O feed da Lomadee traz o updatedAt de cada produto: preço de meses atrás não é preço atual."""
    assert lc.build_raw_listing(make_product(updatedAt=iso_days_ago(2)), BRAND) is not None
    assert lc.build_raw_listing(make_product(updatedAt=iso_days_ago(13)), BRAND) is not None
    assert lc.build_raw_listing(make_product(updatedAt=iso_days_ago(15)), BRAND) is None
    assert lc.build_raw_listing(make_product(updatedAt=iso_days_ago(285)), BRAND) is None


@pytest.mark.parametrize("updated_at", [None, "", "não é uma data"])
def test_build_raw_listing_rejects_products_without_a_usable_update_date(updated_at):
    assert lc.build_raw_listing(make_product(updatedAt=updated_at), BRAND) is None


def test_build_raw_listing_drops_medicines_and_non_personal_care_in_pharmacies():
    pharmacy = {**BRAND, "name": "Drogasmil", "segment": "Perfimaria e farmácia"}

    medicine = make_product(name="Bisoprolol 5mg Genérico 30 Comprimidos")
    cosmetic = make_product(name="Protetor Solar Corporal FPS 50")
    unknown = make_product(name="Item Qualquer de Prateleira")

    assert lc.build_raw_listing(medicine, pharmacy) is None
    assert lc.build_raw_listing(cosmetic, pharmacy) is not None
    assert lc.build_raw_listing(unknown, pharmacy) is None
    assert lc.build_raw_listing(unknown, BRAND) is not None


def test_select_listings_applies_per_brand_and_total_caps():
    listings = [
        {"id": f"a{i}", "source": "A", "price": 50.0, "list_price": 50.0 + i + 6}
        for i in range(5)
    ] + [
        {"id": f"b{i}", "source": "B", "price": 50.0, "list_price": 50.0 + i + 6}
        for i in range(5)
    ]

    per_brand = lc.select_listings(listings, per_brand_cap=2, total_cap=100)
    assert [x["source"] for x in per_brand].count("A") == 2
    assert [x["source"] for x in per_brand].count("B") == 2

    total = lc.select_listings(listings, per_brand_cap=5, total_cap=3)
    assert len(total) == 3


def test_select_listings_prefers_larger_discounts_within_a_brand():
    listings = [
        {"id": "small", "source": "A", "price": 90.0, "list_price": 100.0},
        {"id": "big", "source": "A", "price": 60.0, "list_price": 100.0},
    ]

    selected = lc.select_listings(listings, per_brand_cap=1, total_cap=10)

    assert [x["id"] for x in selected] == ["big"]


def test_pick_short_url_prefers_named_channel_and_skips_blocked():
    channels = [
        {"name": "Outro", "shortUrls": ["https://lmdee.link/outro"]},
        {"name": "Que Promo", "shortUrls": ["https://lmdee.link/qp"]},
        {"name": "Bloqueado", "shortUrls": [], "message": "sem permissão"},
    ]

    assert lc.pick_short_url(channels) == "https://lmdee.link/qp"
    assert lc.pick_short_url([channels[0]]) == "https://lmdee.link/outro"
    assert lc.pick_short_url([channels[2]]) is None
    assert lc.pick_short_url([]) is None


def test_is_short_link():
    assert lc.is_short_link("https://lmdee.link/abc")
    assert not lc.is_short_link("https://manclub.com.br/cueca/p")
    assert not lc.is_short_link(None)


def test_collect_listings_skips_unknown_brands():
    products = [make_product(), make_product(id="p2", organizationId="unknown-org")]
    brands = {BRAND_ID: BRAND}

    listings = lc.collect_listings(brands, products)

    assert len(listings) == 1
    assert listings[0]["source"] == "Manclub"


def test_get_api_key_reads_environment(monkeypatch):
    monkeypatch.setenv("LOMADEE_API_KEY", "  lmd_test_key  ")
    assert lc.get_api_key() == "lmd_test_key"

    monkeypatch.delenv("LOMADEE_API_KEY")
    assert lc.get_api_key() is None


def test_links_api_key_prefers_the_dedicated_key_and_falls_back(monkeypatch):
    monkeypatch.setenv("LOMADEE_API_KEY", "main")
    monkeypatch.setenv("LOMADEE_LINKS_API_KEY", "links")
    assert lc.get_links_api_key() == "links"

    monkeypatch.delenv("LOMADEE_LINKS_API_KEY")
    assert lc.get_links_api_key() == "main"


def _http_error(status):
    import requests

    response = requests.Response()
    response.status_code = status
    return requests.HTTPError(f"{status} Client Error", response=response)


def _paged_api(monkeypatch, failing_page):
    def fake_request(method, path, api_key, *, params=None, **kwargs):
        if params["page"] == failing_page:
            raise _http_error(400)
        return {"data": [{"id": f"p{params['page']}"}]}

    monkeypatch.setattr(lc, "_request", fake_request)


def test_page_limit_of_the_api_ends_the_catalog_and_keeps_what_was_read(monkeypatch):
    _paged_api(monkeypatch, failing_page=3)

    assert [p["id"] for p in lc.iter_products("chave", max_pages=10)] == ["p1", "p2"]


def test_bad_request_on_the_first_page_is_still_an_error(monkeypatch):
    import requests

    _paged_api(monkeypatch, failing_page=1)

    with pytest.raises(requests.HTTPError):
        list(lc.iter_products("chave", max_pages=10))


def test_collector_leaves_half_of_the_rate_limit_to_the_other_site():
    assert lc.MIN_REQUEST_INTERVAL_SECONDS >= 2.0
