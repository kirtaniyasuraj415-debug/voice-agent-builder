"""Tests for Firestore REST value decoding and document helpers."""

from voice_worker.firestore import _encode_value, decode_fields


def test_decode_fields_all_types():
    decoded = decode_fields(
        {
            "name": {"stringValue": "Ann"},
            "age": {"integerValue": "42"},
            "score": {"doubleValue": 3.5},
            "enabled": {"booleanValue": True},
            "when": {"timestampValue": "2024-01-01T00:00:00Z"},
            "nested": {"mapValue": {"fields": {"k": {"stringValue": "v"}}}},
            "items": {"arrayValue": {"values": [{"stringValue": "a"}]}}},
    )
    assert decoded["name"] == "Ann"
    assert decoded["age"] == 42
    assert decoded["score"] == 3.5
    assert decoded["enabled"] is True
    assert decoded["nested"] == {"k": "v"}
    assert decoded["items"] == ["a"]


def test_decode_fields_handles_none_and_absent():
    assert decode_fields(None) == {}
    assert decode_fields({}) == {}


def test_encode_value_roundtrip():
    encoded = _encode_value({"text": "x", "count": 3, "flag": True, "tags": ["a", "b"]})
    decoded = decode_fields(encoded["mapValue"]["fields"])
    assert decoded == {"text": "x", "count": 3, "flag": True, "tags": ["a", "b"]}
